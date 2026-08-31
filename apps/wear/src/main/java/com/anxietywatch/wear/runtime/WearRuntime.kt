package com.anxietywatch.wear.runtime

import android.content.Context
import android.os.BatteryManager
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.health.services.client.HealthServices
import com.anxietywatch.wear.datalayer.OutboxSyncer
import com.anxietywatch.wear.datalayer.PhoneConnectionObserver
import com.anxietywatch.wear.datalayer.WatchDataListenerService
import com.anxietywatch.wear.domain.BaselineSnapshot
import com.anxietywatch.wear.domain.CapabilityStatus
import com.anxietywatch.wear.domain.MonitoringState
import com.anxietywatch.wear.domain.PendingEvent
import com.anxietywatch.wear.domain.RulesConfig
import com.anxietywatch.wear.domain.SensorKind
import com.anxietywatch.wear.domain.SensorReading
import com.anxietywatch.wear.domain.UserResponse
import com.anxietywatch.wear.intervention.AlertNotifier
import com.anxietywatch.wear.intervention.HapticBreathingEngine
import com.anxietywatch.wear.monitoring.FeatureExtractor
import com.anxietywatch.wear.monitoring.MonitoringStateMachine
import com.anxietywatch.wear.monitoring.PreliminaryDetector
import com.anxietywatch.wear.monitoring.SampleBuffer
import com.anxietywatch.wear.observability.DebugTrace
import com.anxietywatch.wear.sensor.AndroidMotionSensorProvider
import com.anxietywatch.wear.sensor.FakeSensorProvider
import com.anxietywatch.wear.sensor.HealthServicesSensorProvider
import com.anxietywatch.wear.sensor.PermissionPolicy
import com.anxietywatch.wear.sensor.RegisterPassiveMonitoringWorker
import com.anxietywatch.wear.sensor.SamsungSensorProvider
import com.anxietywatch.wear.sensor.SensorProvider
import com.anxietywatch.wear.sensor.SensorRegistrationState
import com.anxietywatch.wear.sensor.SensorWatchdog
import com.anxietywatch.wear.storage.WearDatabase
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.merge
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

class WearRuntime(context: Context) {
    private val appContext = context.applicationContext
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val database = WearDatabase(appContext)
    private val sampleBuffer = SampleBuffer()
    private val featureExtractor = FeatureExtractor()
    private val rulesConfig = RulesConfig()
    private val detector = PreliminaryDetector(rulesConfig)
    private val stateMachine = MonitoringStateMachine()
    private val healthServicesProvider = HealthServicesSensorProvider(appContext)
    private val motionProvider = AndroidMotionSensorProvider(appContext)
    private val samsungProvider = SamsungSensorProvider(appContext)
    private val connectionObserver = PhoneConnectionObserver(appContext)
    private val outbox = OutboxSyncer(appContext, database, connectionObserver, scope)
    private val notifier = AlertNotifier(appContext)
    val haptics = HapticBreathingEngine(appContext)

    private val mutableState = MutableStateFlow(WearUiState())
    val state: StateFlow<WearUiState> = mutableState.asStateFlow()

    private var baseline: BaselineSnapshot = database.loadBaseline()
    private var monitoringJob: Job? = null
    private var statusJob: Job? = null
    private var activeEvent: PendingEvent? = null
    private var activeEventKind: String? = null
    private val processing = AtomicBoolean(false)
    private val monitoringGate = Mutex()
    private val sensorWatchdog = SensorWatchdog(
        scope = scope,
        isAuthorized = { database.shouldAutoMonitor() },
        lastSampleAt = { mutableState.value.lastSensorSampleAtMillis },
        onStateChanged = { state ->
            DebugTrace.sensor("WATCHDOG_STATE", "state=$state")
            mutableState.value = mutableState.value.copy(sensorRegistrationState = state)
        },
        recover = { recoverSensors() },
    )

    init {
        refreshStaticState()
        outbox.start()
        DebugTrace.sensor("AUTO_MONITOR_CHECK", "result=${database.shouldAutoMonitor()}")
        if (!database.trustedMobileNodeId().isNullOrBlank()) {
            database.saveMonitoringEnabled(true)
            mutableState.value = mutableState.value.copy(monitoringEnabled = true)
        } else if (database.isMonitoringEnabled()) {
            database.saveMonitoringEnabled(false)
            mutableState.value = mutableState.value.copy(monitoringEnabled = false)
        }
        if (database.shouldAutoMonitor() && PermissionPolicy.hasForegroundHeartRate(appContext)) {
            enqueuePassiveRegistration()
        }
        if (database.shouldAutoMonitor()) sensorWatchdog.start()
    }

    fun wearableInstallationId(): String = database.getOrCreateWearableInstallationId()

    fun beginMobilePairing(nonce: String, sourceNodeId: String, nowMillis: Long = System.currentTimeMillis()): Boolean {
        val trusted = database.trustedMobileNodeId()
        if (!WatchDataListenerService.canBeginPairing(trusted, sourceNodeId)) return false
        database.savePendingMobilePairing(nonce, sourceNodeId, nowMillis + PAIRING_TIMEOUT_MILLIS)
        return true
    }

    fun confirmMobilePairing(nonce: String, sourceNodeId: String, nowMillis: Long = System.currentTimeMillis()): Boolean {
        val pending = database.pendingMobilePairing() ?: return false
        if (!WatchDataListenerService.acceptsPairingConfirm(
                pendingNonce = pending.nonce,
                pendingSourceNodeId = pending.sourceNodeId,
                expiresAtMillis = pending.expiresAtMillis,
                sourceNodeId = sourceNodeId,
                nonce = nonce,
                nowMillis = nowMillis,
            )
        ) return false
        database.saveTrustedMobileNodeId(sourceNodeId, nowMillis)
        database.clearPendingMobilePairing()
        activateAutomaticMonitoring()
        return true
    }

    fun isTrustedMobileSource(sourceNodeId: String): Boolean =
        WatchDataListenerService.isTrustedMobileSource(database.trustedMobileNodeId(), sourceNodeId)

    fun clearMobileTransportTrust() {
        stopMonitoringExplicitly()
        database.clearPairingAuthorization()
    }

    fun activateAutomaticMonitoring() {
        DebugTrace.sensor("AUTO_MONITOR_CHECK", "result=${database.shouldAutoMonitor()}|source=activate")
        if (database.trustedMobileNodeId().isNullOrBlank()) return
        database.saveMonitoringEnabled(true)
        DebugTrace.sensor("AUTO_MONITOR_RESULT", "enabled=true|source=activate")
        mutableState.value = mutableState.value.copy(monitoringEnabled = true)
        sensorWatchdog.start()
        if (PermissionPolicy.hasForegroundHeartRate(appContext)) {
            enqueuePassiveRegistration()
            startForegroundMonitoring()
        }
    }

    fun startForegroundMonitoring() {
        DebugTrace.sensor("AUTO_MONITOR_CHECK", "result=${database.shouldAutoMonitor()}|source=start")
        if (!database.shouldAutoMonitor()) {
            database.saveMonitoringEnabled(false)
            mutableState.value = mutableState.value.copy(
                screen = WearScreen.HOME,
                monitoringEnabled = false,
                message = "Monitoreo detenido",
            )
            return
        }
        if (!PermissionPolicy.hasForegroundHeartRate(appContext)) {
            mutableState.value = mutableState.value.copy(
                screen = WearScreen.PERMISSIONS,
                heartRateStatus = CapabilityStatus.PERMISSION_REQUIRED,
                message = "Autoriza los sensores para iniciar.",
            )
            return
        }
        if (monitoringJob?.isActive == true) return
        DebugTrace.sensor("MONITOR_START")
        mutableState.value = mutableState.value.copy(sensorRegistrationState = SensorRegistrationState.REGISTERING)
        monitoringJob = scope.launch {
            val simulated = mutableState.value.simulatedData
            val heartProvider: SensorProvider = if (simulated) {
                FakeSensorProvider(mutableState.value.anomalySimulation)
            } else if (samsungProvider.isSdkBundled) {
                samsungProvider
            } else {
                healthServicesProvider
            }
            updateCapabilities(heartProvider)
            mutableState.value = mutableState.value.copy(
                screen = WearScreen.MONITORING,
                sensorRegistrationState = SensorRegistrationState.ACTIVE,
                message = if (simulated) "Datos simulados activos" else "Monitoreo activo",
            )
            merge(heartProvider.readings(), if (simulated) kotlinx.coroutines.flow.emptyFlow() else motionProvider.readings())
                .catch { error ->
                    mutableState.value = mutableState.value.copy(
                        message = error.message ?: "Una fuente de sensores no está disponible.",
                    )
                }
                .collect { reading -> processReading(reading) }
        }
        startStatusLoop()
    }

    fun stopForegroundMonitoring() {
        val autoMonitor = database.shouldAutoMonitor()
        DebugTrace.sensor("AUTO_MONITOR_CHECK", "result=$autoMonitor|source=stop")
        if (autoMonitor) return
        DebugTrace.sensor("MONITOR_STOP", "source=activity")
        scope.launch {
            monitoringJob?.cancelAndJoin()
            monitoringJob = null
            mutableState.value = mutableState.value.copy(sensorRegistrationState = SensorRegistrationState.STOPPED)
            haptics.cancel()
        }
    }

    fun startMonitoringExplicitly() {
        activateAutomaticMonitoring()
    }

    fun stopMonitoringExplicitly() {
        DebugTrace.sensor("MONITOR_STOP", "source=explicit")
        database.saveMonitoringEnabled(false)
        sensorWatchdog.stop()
        mutableState.value = mutableState.value.copy(
            screen = WearScreen.HOME,
            monitoringEnabled = false,
            sensorRegistrationState = SensorRegistrationState.STOPPED,
            message = "Monitoreo detenido",
        )
        scope.launch {
            WorkManager.getInstance(appContext).cancelUniqueWork(RegisterPassiveMonitoringWorker.UNIQUE_WORK_NAME)
            withContext(Dispatchers.IO) {
                runCatching {
                    DebugTrace.sensor("PASSIVE_UNREGISTER", "source=explicit")
                    HealthServices.getClient(appContext).passiveMonitoringClient
                        .clearPassiveListenerServiceAsync()
                        .get(20, TimeUnit.SECONDS)
                }
            }
            monitoringGate.withLock { }
            monitoringJob?.cancelAndJoin()
            monitoringJob = null
            haptics.cancel()
        }
    }

    fun onPermissionsResult() {
        DebugTrace.sensor("AUTO_MONITOR_CHECK", "result=${database.shouldAutoMonitor()}|source=permissions")
        if (PermissionPolicy.hasForegroundHeartRate(appContext)) {
            if (database.shouldAutoMonitor()) enqueuePassiveRegistration()
            mutableState.value = mutableState.value.copy(
                heartRateStatus = CapabilityStatus.AVAILABLE,
                message = if (PermissionPolicy.hasBackgroundHeartRate(appContext)) {
                    "Monitoreo pasivo autorizado"
                } else {
                    "Monitoreo disponible mientras usas la app"
                },
            )
            if (database.shouldAutoMonitor()) startForegroundMonitoring()
        } else {
            mutableState.value = mutableState.value.copy(
                screen = WearScreen.PERMISSIONS,
                heartRateStatus = CapabilityStatus.PERMISSION_REQUIRED,
                message = "Sin permiso, el reloj no leerá frecuencia cardíaca.",
            )
        }
    }

    fun acceptPassiveReading(reading: SensorReading) {
        scope.launch { processReading(reading) }
    }

    fun setPhysicalActivity(active: Boolean) {
        mutableState.value = mutableState.value.copy(physicalActivity = active)
    }

    /**
     * Confirma la entrega de un lote de telemetría y/o un evento (SOS, sospechado o decisión)
     * que el teléfono notificó por ACK por identificador (`/fog/v1/ack/...`).
     */
    fun handleAck(
        batchId: String? = null,
        eventId: String? = null,
        sosCancelEventId: String? = null,
        suspectedEventId: String? = null,
        decisionEventId: String? = null,
    ) {
        outbox.handleAck(batchId, eventId, sosCancelEventId, suspectedEventId, decisionEventId)
    }

    fun handleTerminalNack(batchId: String) {
        outbox.handleTerminalNack(batchId)
    }

    fun navigate(screen: WearScreen) {
        mutableState.value = mutableState.value.copy(screen = screen)
    }

    fun useSimulatedData(enabled: Boolean) {
        if (enabled != mutableState.value.simulatedData) {
            resetBaselineForProviderChange()
        }
        database.saveSetting(SETTING_FAKE, enabled.toString())
        mutableState.value = mutableState.value.copy(
            simulatedData = enabled,
            anomalySimulation = false,
            message = if (enabled) "Simulador listo" else "Sensores reales seleccionados",
        )
        restartMonitoring()
    }

    fun simulateAnomaly() {
        if (baseline.sampleCount < rulesConfig.calibrationSamples) {
            mutableState.value = mutableState.value.copy(
                simulatedData = true,
                anomalySimulation = false,
                message = "Calibra primero con datos normales (${baseline.sampleCount}/${rulesConfig.calibrationSamples}).",
                screen = WearScreen.MONITORING,
            )
        } else {
            mutableState.value = mutableState.value.copy(
                simulatedData = true,
                anomalySimulation = true,
                message = "Simulando cambios fisiológicos",
                screen = WearScreen.MONITORING,
            )
        }
        database.saveSetting(SETTING_FAKE, "true")
        restartMonitoring()
    }

    fun respond(response: UserResponse) {
        notifier.clearPossibleEvent()
        persistPrimaryDecisionIfNeeded(response)
        val next = stateMachine.onUserResponse(response)
        updateActiveEvent(next, response)
        val screen = when (next) {
            MonitoringState.INTERVENTION -> WearScreen.BREATHING
            MonitoringState.SECOND_VALIDATION -> WearScreen.VALIDATION
            MonitoringState.COOLDOWN -> WearScreen.FINISHED
            MonitoringState.RESOLVED -> WearScreen.FINISHED
            MonitoringState.SOS_PENDING -> WearScreen.SOS_COUNTDOWN
            else -> mutableState.value.screen
        }
        mutableState.value = mutableState.value.copy(
            monitoringState = next,
            screen = screen,
            message = when (response) {
                UserResponse.ACTIVITY_CONFIRMED -> "Actividad registrada; no se interpreta como evento."
                UserResponse.USER_OK -> "Respuesta guardada."
                UserResponse.SUPPORT_REQUESTED -> "Iniciemos una técnica de apoyo."
                UserResponse.NO_RESPONSE -> "Segunda comprobación."
                UserResponse.BREATHING_HELPED -> "Sesión finalizada."
                UserResponse.SOS_REQUESTED -> "Confirma o cancela el SOS."
                UserResponse.SOS_CANCELLED -> "SOS cancelado."
            },
        )
        if (next == MonitoringState.COOLDOWN || next == MonitoringState.RESOLVED) scheduleCooldown()
    }

    fun startManualSos() {
        val now = System.currentTimeMillis()
        activeEvent = PendingEvent(
            startedAtEpochMillis = now,
            state = MonitoringState.SOS_PENDING,
            triggerScore = mutableState.value.detectionScore,
            rulesVersion = rulesConfig.version,
            sosStatus = "pending_confirmation",
        ).also(database::upsertSosEvent)
        activeEventKind = WearDatabase.EVENT_KIND_SOS
        stateMachine.onUserResponse(UserResponse.SOS_REQUESTED)
        mutableState.value = mutableState.value.copy(
            screen = WearScreen.SOS_COUNTDOWN,
            monitoringState = MonitoringState.SOS_PENDING,
            sosMessage = "SOS pendiente de confirmación",
        )
        haptics.alert()
    }

    fun confirmSos() {
        val next = stateMachine.confirmSos()
        val event = activeEvent ?: PendingEvent(
            startedAtEpochMillis = System.currentTimeMillis(),
            state = next,
            triggerScore = mutableState.value.detectionScore,
            rulesVersion = rulesConfig.version,
        )
        activeEvent = event.copy(state = next, sosStatus = "queued_on_watch").also(database::upsertSosEvent)
        activeEventKind = WearDatabase.EVENT_KIND_SOS
        mutableState.value = mutableState.value.copy(
            screen = WearScreen.SOS_ACTIVE,
            monitoringState = next,
            sosMessage = "Solicitud guardada en el reloj",
        )
        haptics.confirmation()
        scope.launch {
            outbox.dispatchEventNow(activeEvent ?: return@launch)
            val status = if (connectionObserver.isConnected()) {
                "Enviado al teléfono"
            } else {
                "Pendiente: teléfono no conectado"
            }
            mutableState.value = mutableState.value.copy(sosMessage = status)
        }
    }

    fun cancelSos() {
        activeEvent = activeEvent?.copy(
            state = MonitoringState.RESOLVED,
            userResponse = UserResponse.SOS_CANCELLED,
            sosStatus = "cancelled",
            endedAtEpochMillis = System.currentTimeMillis(),
        ).also {
            it?.let { event ->
                database.upsertSosCancelEvent(event)
                outbox.requestSync()
            }
        }
        activeEventKind = null
        stateMachine.onUserResponse(UserResponse.SOS_CANCELLED)
        mutableState.value = mutableState.value.copy(
            screen = WearScreen.FINISHED,
            monitoringState = MonitoringState.RESOLVED,
            sosMessage = "SOS cancelado",
            message = "La cancelación quedó registrada.",
        )
        scheduleCooldown()
    }

    fun finishEvent() {
        activeEvent = activeEvent?.copy(
            state = MonitoringState.RESOLVED,
            endedAtEpochMillis = System.currentTimeMillis(),
        ).also { it?.let(::persistActiveEvent) }
        stateMachine.finishResolution()
        mutableState.value = mutableState.value.copy(
            screen = WearScreen.MONITORING,
            monitoringState = MonitoringState.COOLDOWN,
            anomalySimulation = false,
            message = "Monitoreo en periodo de descanso",
        )
        scheduleCooldown()
    }

    private suspend fun processReading(reading: SensorReading) {
        if (!processing.compareAndSet(false, true)) return
        try {
            if (database.shouldAutoMonitor() && reading.isSensorSample()) {
                val timestamp = reading.capturedAtEpochMillis
                mutableState.value = mutableState.value.copy(
                    lastSensorSampleAtMillis = timestamp,
                    lastHeartRateSampleAtMillis = if (reading is SensorReading.HeartRate) timestamp else mutableState.value.lastHeartRateSampleAtMillis,
                    sensorRegistrationState = SensorRegistrationState.ACTIVE,
                )
            }
            val persisted = monitoringGate.withLock {
                if (!database.shouldAutoMonitor()) {
                    false
                } else {
                    withContext(Dispatchers.IO) { database.insertReading(reading) }
                    true
                }
            }
            if (!persisted) return
            sampleBuffer.add(reading)
            when (reading) {
                is SensorReading.HeartRate -> processHeartRate(reading)
                is SensorReading.Availability -> {
                    if (reading.kind == SensorKind.HEART_RATE) {
                        mutableState.value = mutableState.value.copy(
                            heartRateStatus = reading.status,
                            message = reading.reason,
                        )
                    } else if (reading.kind == SensorKind.IBI) {
                        mutableState.value = mutableState.value.copy(
                            ibiStatus = reading.status,
                            ibiDetail = reading.reason,
                        )
                    }
                }
                else -> Unit
            }
            mutableState.value = mutableState.value.copy(pendingSamples = database.pendingCount())
        } finally {
            processing.set(false)
        }
    }

    private suspend fun processHeartRate(reading: SensorReading.HeartRate) {
        val currentState = stateMachine.state
        if (
            currentState == MonitoringState.NORMAL &&
            baseline.sampleCount < rulesConfig.calibrationSamples &&
            !mutableState.value.physicalActivity &&
            reading.signalQuality >= 0.5 &&
            !mutableState.value.anomalySimulation
        ) {
            baseline = baseline.add(reading.bpm, reading.capturedAtEpochMillis)
            if (baseline.sampleCount % 10L == 0L) {
                withContext(Dispatchers.IO) { database.saveBaseline(baseline) }
            }
        }
        val features = featureExtractor.extract(
            readings = sampleBuffer.window(reading.capturedAtEpochMillis, 60_000),
            baseline = baseline,
            nowEpochMillis = reading.capturedAtEpochMillis,
        )
        val detection = detector.evaluate(
            features = features,
            baseline = baseline,
            physicalActivity = mutableState.value.physicalActivity,
        )
        val nextState = stateMachine.onDetection(detection.decision)
        mutableState.value = mutableState.value.copy(
            heartRateBpm = reading.bpm.toInt(),
            baselineBpm = baseline.meanHeartRate.takeIf { baseline.sampleCount > 0 }?.toInt(),
            calibrationProgress = (baseline.sampleCount.toFloat() / rulesConfig.calibrationSamples).coerceIn(0f, 1f),
            heartRateStatus = CapabilityStatus.AVAILABLE,
            monitoringState = nextState,
            detectionScore = detection.score,
            detectionReasons = detection.reasons,
            message = if (baseline.sampleCount < rulesConfig.calibrationSamples) {
                "Calibrando ${baseline.sampleCount}/${rulesConfig.calibrationSamples}"
            } else if (nextState == MonitoringState.OBSERVING) {
                "Observando cambios"
            } else {
                mutableState.value.message
            },
        )
        if (nextState == MonitoringState.USER_VALIDATION && activeEvent == null) {
            activeEvent = PendingEvent(
                startedAtEpochMillis = reading.capturedAtEpochMillis,
                state = nextState,
                triggerScore = detection.score,
                rulesVersion = detection.rulesVersion,
                features = features,
                baseline = baseline,
            ).also { database.insertSuspectedEventOnce(it) }
            activeEventKind = WearDatabase.EVENT_KIND_SUSPECTED
            outbox.requestSync()
            mutableState.value = mutableState.value.copy(
                screen = WearScreen.VALIDATION,
                message = "Detectamos cambios fisiológicos inusuales.",
            )
            haptics.alert()
            notifier.showPossibleEvent()
        }
    }

    private fun persistActiveEvent(event: PendingEvent) {
        when (activeEventKind) {
            WearDatabase.EVENT_KIND_SUSPECTED -> {
                // DO NOT update suspected event: transport snapshot is immutable after creation.
                // Only transport metadata (sync_state, attempts, next_attempt_at) changes via ACK path.
            }
            else -> database.upsertSosEvent(event)
        }
    }

    private fun persistPrimaryDecisionIfNeeded(response: UserResponse) {
        if (response != UserResponse.ACTIVITY_CONFIRMED &&
            response != UserResponse.USER_OK &&
            response != UserResponse.SUPPORT_REQUESTED
        ) {
            return
        }
        val event = activeEvent ?: return
        val decision = event.copy(
            userResponse = response,
            endedAtEpochMillis = System.currentTimeMillis(),
        )
        database.upsertDecisionEvent(decision)
        // Do NOT request sync here. Decision will be sent only after suspected event ACK.
        // Sync will be triggered when suspected event receives cloud ACK.
    }

    private fun updateActiveEvent(state: MonitoringState, response: UserResponse) {
        activeEvent = activeEvent?.copy(
            state = state,
            userResponse = response,
            endedAtEpochMillis = if (state == MonitoringState.COOLDOWN || state == MonitoringState.RESOLVED) {
                System.currentTimeMillis()
            } else {
                null
            },
        ).also {
            it?.let { event ->
                when {
                    response == UserResponse.SOS_CANCELLED -> database.upsertSosCancelEvent(event)
                    activeEventKind == WearDatabase.EVENT_KIND_SUSPECTED -> {
                        // DO NOT upsertSuspectedEvent: suspected transport snapshot must remain
                        // the immutable detector snapshot at T (USER_VALIDATION, original score,
                        // rulesVersion, features, baseline). Only the decision row is updated.
                    }
                    else -> database.upsertSosEvent(event)
                }
                if (response == UserResponse.SOS_CANCELLED) outbox.requestSync()
            }
        }
    }

    private fun restartMonitoring() {
        scope.launch {
            monitoringJob?.cancelAndJoin()
            monitoringJob = null
            startForegroundMonitoring()
        }
    }

    private fun resetBaselineForProviderChange() {
        baseline = BaselineSnapshot.empty()
        sampleBuffer.clear()
        stateMachine.reset()
        activeEvent = null
        activeEventKind = null
        database.clearBaseline()
        mutableState.value = mutableState.value.copy(
            monitoringState = MonitoringState.NORMAL,
            heartRateBpm = null,
            baselineBpm = null,
            calibrationProgress = 0f,
            detectionScore = 0.0,
            detectionReasons = emptyList(),
            message = "Iniciando una nueva calibración",
        )
    }

    private fun scheduleCooldown() {
        scope.launch {
            delay(rulesConfig.cooldownMillis)
            stateMachine.cooldownExpired()
            activeEvent = null
            activeEventKind = null
            mutableState.value = mutableState.value.copy(
                monitoringState = MonitoringState.NORMAL,
                anomalySimulation = false,
                message = "Estado normal",
            )
        }
    }

    private fun enqueuePassiveRegistration() {
        if (!database.shouldAutoMonitor()) return
        WorkManager.getInstance(appContext).enqueueUniqueWork(
            RegisterPassiveMonitoringWorker.UNIQUE_WORK_NAME,
            ExistingWorkPolicy.REPLACE,
            OneTimeWorkRequestBuilder<RegisterPassiveMonitoringWorker>().build(),
        )
    }

    private suspend fun recoverSensors() {
        if (!database.shouldAutoMonitor()) return
        DebugTrace.sensor("WATCHDOG_RECOVERY", "phase=start")
        mutableState.value = mutableState.value.copy(sensorRegistrationState = SensorRegistrationState.RECOVERING)
        withContext(Dispatchers.IO) {
                runCatching {
                    DebugTrace.sensor("PASSIVE_UNREGISTER", "source=recovery")
                    HealthServices.getClient(appContext).passiveMonitoringClient
                    .clearPassiveListenerServiceAsync()
                    .get(20, TimeUnit.SECONDS)
            }
        }
        if (!database.shouldAutoMonitor()) return
        enqueuePassiveRegistration()
        if (monitoringJob?.isActive != true && PermissionPolicy.hasForegroundHeartRate(appContext)) {
            startForegroundMonitoring()
        }
        DebugTrace.sensor("WATCHDOG_RECOVERY", "phase=end")
    }

    private fun startStatusLoop() {
        if (statusJob?.isActive == true) return
        statusJob = scope.launch {
            while (true) {
                val connected = connectionObserver.isConnected()
                val batteryManager = appContext.getSystemService(BatteryManager::class.java)
                val battery = batteryManager.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
                    .coerceIn(0, 100)
                if (connected) outbox.requestSync()
                mutableState.value = mutableState.value.copy(
                    phoneConnected = connected,
                    batteryPercent = battery,
                    pendingSamples = database.pendingCount(),
                )
                delay(30_000)
            }
        }
    }

    private fun refreshStaticState() {
        val simulated = database.setting(SETTING_FAKE)?.toBooleanStrictOrNull() ?: false
        val batteryManager = appContext.getSystemService(BatteryManager::class.java)
        mutableState.value = mutableState.value.copy(
            monitoringEnabled = database.isMonitoringEnabled(),
            simulatedData = simulated,
            baselineBpm = baseline.meanHeartRate.takeIf { baseline.sampleCount > 0 }?.toInt(),
            calibrationProgress = (baseline.sampleCount.toFloat() / rulesConfig.calibrationSamples).coerceIn(0f, 1f),
            batteryPercent = batteryManager.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
                .coerceIn(0, 100),
            pendingSamples = database.pendingCount(),
        )
    }

    private suspend fun updateCapabilities(provider: SensorProvider) {
        val primary = provider.capabilities()
        val motion = motionProvider.capabilities()
        val samsung = samsungProvider.capabilities()
        val ibiCapability = samsung.sensors[SensorKind.IBI]
        val edaCapability = samsung.sensors[SensorKind.EDA]
        mutableState.value = mutableState.value.copy(
            heartRateStatus = primary.status(SensorKind.HEART_RATE),
            accelerometerStatus = if (mutableState.value.simulatedData) {
                CapabilityStatus.AVAILABLE
            } else {
                motion.status(SensorKind.ACCELEROMETER)
            },
            ibiStatus = if (mutableState.value.simulatedData) {
                CapabilityStatus.AVAILABLE
            } else {
                samsung.status(SensorKind.IBI)
            },
            ibiDetail = if (mutableState.value.simulatedData) {
                "IBI generado únicamente para pruebas"
            } else {
                ibiCapability?.detail.orEmpty()
            },
            edaDetail = edaCapability?.detail
                ?: "Disponible solo en Galaxy Watch8 o posterior",
        )
    }

    companion object {
        private const val SETTING_FAKE = "use_fake_sensor"
        private const val PAIRING_TIMEOUT_MILLIS = 5 * 60 * 1000L
    }
}

private fun SensorReading.isSensorSample(): Boolean =
    this is SensorReading.HeartRate || this is SensorReading.Steps
