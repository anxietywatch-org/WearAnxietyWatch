package com.anxietywatch.wear.sensor

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

internal class SensorWatchdog(
    private val scope: CoroutineScope,
    private val isAuthorized: () -> Boolean,
    private val lastSampleAt: () -> Long?,
    private val onStateChanged: (SensorRegistrationState) -> Unit,
    private val recover: suspend () -> Unit,
    private val clock: () -> Long = System::currentTimeMillis,
    private val staleThresholdMillis: Long = SENSOR_STALE_THRESHOLD_MILLIS,
    private val checkIntervalMillis: Long = SENSOR_WATCHDOG_INTERVAL_MILLIS,
) {
    private var job: Job? = null
    private var registrationStartedAt: Long? = null
    private var recovering = false

    fun start() {
        if (job?.isActive == true) return
        registrationStartedAt = clock()
        job = scope.launch {
            while (isActive) {
                checkNow()
                delay(checkIntervalMillis)
            }
        }
    }

    fun stop() {
        job?.cancel()
        job = null
        registrationStartedAt = null
        recovering = false
    }

    internal suspend fun checkNow(now: Long = clock()) {
        if (!isAuthorized() || recovering) return
        val reference = listOfNotNull(lastSampleAt(), registrationStartedAt).maxOrNull() ?: return
        if (now - reference < staleThresholdMillis) return
        recovering = true
        onStateChanged(SensorRegistrationState.STALE)
        try {
            recover()
        } finally {
            recovering = false
            if (isAuthorized()) {
                registrationStartedAt = now
                onStateChanged(SensorRegistrationState.REGISTERING)
            } else {
                onStateChanged(SensorRegistrationState.STOPPED)
            }
        }
    }

    companion object {
        const val SENSOR_STALE_THRESHOLD_MILLIS = 120_000L
        const val SENSOR_WATCHDOG_INTERVAL_MILLIS = 30_000L
    }
}

enum class SensorRegistrationState {
    STOPPED,
    REGISTERING,
    ACTIVE,
    STALE,
    RECOVERING,
}
