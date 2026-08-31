package com.anxietywatch.wear.datalayer

import android.util.Log
import com.anxietywatch.wear.AnxietyWatchApplication
import com.anxietywatch.wear.observability.DebugTrace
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
        if (path == BackendEndpointContract.PAIRING_CONFIRM_ENDPOINT) {
            handlePairingConfirm(messageEvent, runtime)
            return
        }
        if (path == BackendEndpointContract.PAIRING_UNPAIR_ENDPOINT) {
            handlePairingUnpair(messageEvent, runtime)
            return
        }
        if (terminalNackKind(path) == NackKind.TELEMETRY) {
            if (!isTrustedMobileSource(runtime, messageEvent.sourceNodeId, "telemetry_nack")) return
            val batchId = terminalNackBatchId(path, messageEvent.data) ?: return
            DebugTrace.telemetry("TERMINAL_NACK_RECEIVED", batchId)
            runtime.handleTerminalNack(batchId)
            return
        }
        val ackKind = ackKind(path)
        if (ackKind != null && !isTrustedMobileSource(runtime, messageEvent.sourceNodeId, "ack")) return
        when (ackKind) {
            AckKind.TELEMETRY -> {
                val batchId = ackEventId(path, BackendEndpointContract.ACK_TELEMETRY_PREFIX)
                DebugTrace.telemetry("ACK_RECEIVED", batchId)
                runtime.handleAck(batchId = batchId)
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
            if (!runtime.beginMobilePairing(nonce, messageEvent.sourceNodeId)) {
                Log.w(TAG, "pairing request rejected: cross-node repair requires explicit flow")
                return@addOnSuccessListener
            }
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

    private fun handlePairingConfirm(messageEvent: MessageEvent, runtime: com.anxietywatch.wear.runtime.WearRuntime) {
        val nonce = runCatching {
            val payload = JSONObject(String(messageEvent.data, Charsets.UTF_8))
            require(payload.optInt("schemaVersion", -1) == BackendEndpointContract.PAIRING_SCHEMA_VERSION)
            payload.optString("pairingNonce").takeIf { isValidUuid(it) }
        }.getOrNull() ?: return
        if (!runtime.confirmMobilePairing(nonce, messageEvent.sourceNodeId)) {
            Log.w(TAG, "pairing confirm rejected")
        }
    }

    private fun handlePairingUnpair(messageEvent: MessageEvent, runtime: com.anxietywatch.wear.runtime.WearRuntime) {
        if (!isTrustedMobileSource(runtime, messageEvent.sourceNodeId, "unpair")) return
        val valid = runCatching {
            val payload = JSONObject(String(messageEvent.data, Charsets.UTF_8))
            acceptsRemoteUnpair(
                trustedNodeId = messageEvent.sourceNodeId,
                sourceNodeId = messageEvent.sourceNodeId,
                schemaVersion = payload.optInt("schemaVersion", -1),
            )
        }.getOrDefault(false)
        if (!valid) return
        runtime.clearMobileTransportTrust()
    }

    private fun isTrustedMobileSource(
        runtime: com.anxietywatch.wear.runtime.WearRuntime,
        sourceNodeId: String,
        kind: String,
    ): Boolean {
        val trusted = runtime.isTrustedMobileSource(sourceNodeId)
        if (!trusted) Log.w(TAG, "untrusted source rejected for $kind")
        return trusted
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

        internal fun isTrustedMobileSource(trustedNodeId: String?, sourceNodeId: String): Boolean =
            !trustedNodeId.isNullOrBlank() && trustedNodeId == sourceNodeId

        internal fun acceptsPairingConfirm(
            pendingNonce: String?,
            pendingSourceNodeId: String?,
            expiresAtMillis: Long?,
            sourceNodeId: String,
            nonce: String,
            nowMillis: Long,
        ): Boolean =
            isValidUuid(nonce) &&
                pendingNonce == nonce &&
                pendingSourceNodeId == sourceNodeId &&
                expiresAtMillis != null &&
                nowMillis <= expiresAtMillis

        internal fun canBeginPairing(trustedNodeId: String?, sourceNodeId: String): Boolean =
            sourceNodeId.isNotBlank() && (trustedNodeId == null || trustedNodeId == sourceNodeId)

        internal fun acceptsRemoteUnpair(trustedNodeId: String?, sourceNodeId: String, schemaVersion: Int): Boolean =
            schemaVersion == BackendEndpointContract.PAIRING_SCHEMA_VERSION &&
                isTrustedMobileSource(trustedNodeId, sourceNodeId)

        private fun isValidUuid(value: String): Boolean =
            runCatching { UUID.fromString(value) }.getOrNull()?.let { it != UUID(0L, 0L) } == true
    }
}
