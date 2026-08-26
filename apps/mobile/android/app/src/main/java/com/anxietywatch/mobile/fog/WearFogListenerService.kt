package com.anxietywatch.mobile.fog

import android.content.Context
import android.util.Log
import com.google.android.gms.tasks.Tasks
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataItem
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

/**
 * Punto de entrada del reloj hacia el nodo fog del teléfono.
 *
 * Recibe los sobres que el reloj envía por Wear Data Layer rutas `/fog/v1/` por
 * identificador:
 *  - DataItems en `/fog/v1/telemetry/{batchId}` (telemetría en lote)
 *  - mensajes en `/fog/v1/sos/{eventId}`, `/fog/v1/sos/cancel/{eventId}`
 *  - mensajes en `/fog/v1/events/suspected/{eventId}` y `/fog/v1/capabilities`
 *
 * Cada sobre se entrega a JavaScript para enriquecerlo y enviarlo al API (nodo fog,
 * protocolo `fog_phone_v1`). El reloj reintenta mientras no reciba el ACK por
 * identificador (`/fog/v1/ack/...`), así que entregar un sobre más de una vez es
 * seguro (idempotencia).
 *
 * Seguridad: solo se encolan sobres cuyo nodo origen (`sourceNodeId` en mensajes,
 * `uri.host` en DataItems) esté en la lista de nodos conectados del Wear Data Layer.
 * Los id de nodo los asigna Google Play Services y ninguna app de terceros puede
 * fabricarlos, así que esto bloquea inyección de sobres falsos desde fuera del par
 * reloj↔teléfono. Los identificadores de lote/evento deben ser UUIDs (contrato del
 * API de producción).
 */
class WearFogListenerService : WearableListenerService() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onDataChanged(dataEvents: DataEventBuffer) {
        for (event in dataEvents) {
            if (event.type != DataEvent.TYPE_CHANGED) {
                Log.d(TAG, "DATA REJECTED reason=unsupported_event_type")
                continue
            }
            val item: DataItem = event.dataItem
            val sourceNodeId = item.uri.host
            val path = item.uri.path
            Log.d(TAG, "DATA sourceNodeId=$sourceNodeId uriHost=$sourceNodeId path=$path")
            if (path == null) {
                Log.d(TAG, "DATA REJECTED reason=missing_path")
                continue
            }
            val route = dataRoute(path)
            if (route == null) {
                Log.d(TAG, "DATA REJECTED reason=unknown_path path=$path")
                continue
            }
            val payloadBytes = DataMapItem.fromDataItem(item).dataMap.getByteArray(PAYLOAD_KEY)
                ?: (item.data.takeIf { it != null && it.isNotEmpty() })
            if (payloadBytes == null) {
                Log.d(TAG, "DATA REJECTED reason=missing_payload path=$path")
                continue
            }
            scope.launch {
                if (!isTrustedSource(sourceNodeId, "DATA", path)) return@launch
                FogBridge.enqueueInbound(
                    this@WearFogListenerService,
                    route.kind,
                    route.entityId,
                    String(payloadBytes, Charsets.UTF_8),
                )
                FogSyncScheduler.schedule(this@WearFogListenerService)
                FogBridge.logSchedulerRequested(route.kind, route.entityId)
            }
        }
    }

    override fun onMessageReceived(messageEvent: MessageEvent) {
        val path = messageEvent.path
        val raw = String(messageEvent.data, Charsets.UTF_8)
        Log.d(TAG, "MESSAGE sourceNodeId=${messageEvent.sourceNodeId} path=$path")
        scope.launch {
            val route = messageRoute(path)
            if (route == null) {
                Log.d(TAG, "MESSAGE REJECTED reason=unknown_path path=$path")
                return@launch
            }
            if (!isTrustedSource(messageEvent.sourceNodeId, "MESSAGE", path)) return@launch
            FogBridge.enqueueInbound(this@WearFogListenerService, route.kind, route.entityId, raw)
            FogSyncScheduler.schedule(this@WearFogListenerService)
            FogBridge.logSchedulerRequested(route.kind, route.entityId)
        }
    }

    /**
     * Verifica que el sobre provenga de un nodo Wear conectado. Se ejecuta en
     * [Dispatchers.IO] (Tasks.await bloquea y los callbacks del listener corren
     * en el hilo principal).
     */
    private suspend fun isTrustedSource(sourceNodeId: String?, transport: String, path: String): Boolean {
        if (!isValidSourceNodeId(sourceNodeId)) {
            Log.d(TAG, "$transport REJECTED sourceNodeId=$sourceNodeId path=$path reason=invalid_source_node")
            return false
        }
        return runCatching {
            val connectedNodes = Tasks.await(Wearable.getNodeClient(this).connectedNodes)
            val accepted = connectedNodes.any { it.id == sourceNodeId }
            Log.d(
                TAG,
                "$transport ${if (accepted) "ACCEPTED" else "REJECTED"} sourceNodeId=$sourceNodeId " +
                    "path=$path connectedNodes=${connectedNodes.size}" +
                    if (accepted) "" else " reason=source_not_connected",
            )
            accepted
        }.getOrElse {
            Log.d(TAG, "$transport REJECTED sourceNodeId=$sourceNodeId path=$path reason=nodes_unavailable")
            false
        }
    }

    /**
     * Extrae el identificador que sigue al prefijo, o null si la ruta no
     * matchea el prefijo o el identificador queda vacío. Capabilities se trata
     * como una ruta explícita y no se encola como telemetría.
     */
    companion object {
        data class InboundRoute(val kind: String, val entityId: String)

        const val TAG = "WearFogListener"
        const val FOG_PHONE_PROTOCOL = "fog_phone_v1"
        const val BATCH_PREFIX = "/fog/v1/telemetry/"
        const val SOS_PREFIX = "/fog/v1/sos/"
        const val SOS_CANCEL_PREFIX = "/fog/v1/sos/cancel/"
        const val SUSPECTED_PREFIX = "/fog/v1/events/suspected/"
        const val DECISION_PREFIX = "/fog/v1/events/decision/"
        const val CAPABILITIES_ENDPOINT = "/fog/v1/capabilities"
        const val ACK_TELEMETRY_PREFIX = "/fog/v1/ack/telemetry/"
        const val ACK_SOS_PREFIX = "/fog/v1/ack/sos/"
        const val ACK_SOS_CANCEL_PREFIX = "/fog/v1/ack/sos-cancel/"
        const val ACK_SUSPECTED_PREFIX = "/fog/v1/ack/events/suspected/"
        const val ACK_DECISION_PREFIX = "/fog/v1/ack/events/decision/"
        const val CapabilitiesKey = "capabilities"

        const val TELEMETRY_KIND = "telemetry"
        const val SOS_KIND = "sos"
        const val SOS_CANCEL_KIND = "sos-cancel"
        const val SUSPECTED_KIND = "suspected"
        const val DECISION_KIND = "decision"
        const val CAPABILITIES_KIND = "capabilities"
        const val PAYLOAD_KEY = "payload"

        private val UUID_PATTERN =
            Regex("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")

        internal fun isValidSourceNodeId(sourceNodeId: String?): Boolean = !sourceNodeId.isNullOrBlank()

        private fun String.destructure(prefix: String): String? {
            if (!startsWith(prefix)) return null
            val id = substring(prefix.length).removePrefix("/")
            return id.takeIf { it.isNotEmpty() }
        }

        private fun String.isUuid(): Boolean = UUID_PATTERN.matches(this)

        internal fun dataRoute(path: String): InboundRoute? = when {
            path == CAPABILITIES_ENDPOINT -> InboundRoute(CAPABILITIES_KIND, CapabilitiesKey)
            path.startsWith(BATCH_PREFIX) -> path.destructure(BATCH_PREFIX)
                ?.takeIf { it.isUuid() }
                ?.let { InboundRoute(TELEMETRY_KIND, it) }
            else -> null
        }

        internal fun messageRoute(path: String): InboundRoute? = when {
            path == CAPABILITIES_ENDPOINT -> InboundRoute(CAPABILITIES_KIND, CapabilitiesKey)
            path.startsWith(SOS_CANCEL_PREFIX) -> path.destructure(SOS_CANCEL_PREFIX)
                ?.takeIf { it.isUuid() }
                ?.let { InboundRoute(SOS_CANCEL_KIND, it) }
            path.startsWith(SOS_PREFIX) -> path.destructure(SOS_PREFIX)
                ?.takeIf { it.isUuid() }
                ?.let { InboundRoute(SOS_KIND, it) }
            path.startsWith(SUSPECTED_PREFIX) -> path.destructure(SUSPECTED_PREFIX)
                ?.takeIf { it.isUuid() }
                ?.let { InboundRoute(SUSPECTED_KIND, it) }
            path.startsWith(DECISION_PREFIX) -> path.destructure(DECISION_PREFIX)
                ?.takeIf { it.isUuid() }
                ?.let { InboundRoute(DECISION_KIND, it) }
            else -> null
        }

        fun isListenerRunning(context: Context): Boolean =
            FogBridge.isAppHosted(context)
    }
}
