package com.anxietywatch.wear.datalayer

import android.content.Context
import com.anxietywatch.wear.AnxietyWatchApplication
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.Wearable
import com.google.android.gms.wearable.WearableListenerService
import org.json.JSONObject
import java.util.UUID

/**
 * Recibe las confirmaciones de entrega del teléfono (nodo fog) por identificador:
 *
 *  - `/fog/v1/ack/telemetry/{batchId}`
 *  - `/fog/v1/ack/sos/{eventId}`
 *  - `/fog/v1/ack/sos-cancel/{eventId}`
 *  - `/fog/v1/ack/events/suspected/{eventId}`
 *  - `/fog/v1/ack/events/decision/{eventId}`
 *
 * y marca los lotes/eventos como CONFIRMED en la base local. Los rechazos
 * permanentes de telemetría usan una ruta separada y no son reintentables.
 */
class WatchDataListenerService : WearableListenerService() {

    override fun onMessageReceived(messageEvent: MessageEvent) {
        val path = messageEvent.path ?: return
        val runtime = (applicationContext as? AnxietyWatchApplication)?.runtime ?: return
        if (path == BackendEndpointContract.PAIRING_REQUEST_ENDPOINT) {
            handlePairingRequest(messageEvent, runtime)
            return
        }
        if (terminalNackKind(path) == NackKind.TELEMETRY) {
            val batchId = terminalNackBatchId(path, messageEvent.data) ?: return
            runtime.handleTerminalNack(batchId)
            return
        }
        when (ackKind(path)) {
            AckKind.TELEMETRY -> {
                runtime.handleAck(batchId = ackEventId(path, BackendEndpointContract.ACK_TELEMETRY_PREFIX))
            }
            AckKind.SOS -> {
                runtime.handleAck(eventId = ackEventId(path, BackendEndpointContract.ACK_SOS_PREFIX))
            }
            AckKind.SOS_CANCEL -> {
                runtime.handleAck(sosCancelEventId = ackEventId(path, BackendEndpointContract.ACK_SOS_CANCEL_PREFIX))
            }
            AckKind.SUSPECTED -> {
                runtime.handleAck(suspectedEventId = ackEventId(path, BackendEndpointContract.ACK_SUSPECTED_PREFIX))
            }
            AckKind.DECISION -> {
                runtime.handleAck(decisionEventId = ackEventId(path, BackendEndpointContract.ACK_DECISION_PREFIX))
            }
            null -> Unit
        }
    }

    private fun handlePairingRequest(messageEvent: MessageEvent, runtime: com.anxietywatch.wear.runtime.WearRuntime) {
        val nonce = runCatching {
            val payload = JSONObject(String(messageEvent.data, Charsets.UTF_8))
            require(payload.optInt("schemaVersion", -1) == BackendEndpointContract.PAIRING_SCHEMA_VERSION)
            payload.optString("pairingNonce").takeIf { isValidUuid(it) }
        }.getOrNull() ?: return

        Wearable.getNodeClient(this).connectedNodes.addOnSuccessListener { nodes ->
            if (nodes.none { it.id == messageEvent.sourceNodeId }) return@addOnSuccessListener
            val response = BackendEndpointContract
                .pairingIdentityEnvelope(nonce, runtime.wearableInstallationId())
                .toString()
                .toByteArray(Charsets.UTF_8)
            Wearable.getMessageClient(this).sendMessage(
                messageEvent.sourceNodeId,
                BackendEndpointContract.PAIRING_IDENTITY_ENDPOINT,
                response,
            )
        }
    }

    companion object {
        const val TAG = "WatchDataListener"

        internal enum class AckKind { TELEMETRY, SOS, SOS_CANCEL, SUSPECTED, DECISION }
        internal enum class NackKind { TELEMETRY }

        internal fun ackKind(path: String): AckKind? = when {
            path.startsWith(BackendEndpointContract.ACK_TELEMETRY_PREFIX) -> AckKind.TELEMETRY
            path.startsWith(BackendEndpointContract.ACK_SOS_PREFIX) -> AckKind.SOS
            path.startsWith(BackendEndpointContract.ACK_SOS_CANCEL_PREFIX) -> AckKind.SOS_CANCEL
            path.startsWith(BackendEndpointContract.ACK_SUSPECTED_PREFIX) -> AckKind.SUSPECTED
            path.startsWith(BackendEndpointContract.ACK_DECISION_PREFIX) -> AckKind.DECISION
            else -> null
        }

        internal fun ackEventId(path: String, prefix: String): String = path.removePrefix(prefix)

        internal fun terminalNackKind(path: String): NackKind? = when {
            path.startsWith(BackendEndpointContract.NACK_TELEMETRY_PREFIX) -> NackKind.TELEMETRY
            else -> null
        }

        internal fun terminalNackBatchId(path: String, payload: ByteArray): String? {
            val pathId = path.removePrefix(BackendEndpointContract.NACK_TELEMETRY_PREFIX)
            if (!isValidUuid(pathId)) return null
            return runCatching {
                val json = JSONObject(String(payload, Charsets.UTF_8))
                require(json.optInt("schemaVersion", -1) == 1)
                require(json.optString("id") == pathId)
                require(json.optString("reason") == "rejected_permanent")
                pathId
            }.getOrNull()
        }

        private fun isValidUuid(value: String): Boolean =
            runCatching { UUID.fromString(value) }.getOrNull()?.let { it != UUID(0L, 0L) } == true
    }
}
