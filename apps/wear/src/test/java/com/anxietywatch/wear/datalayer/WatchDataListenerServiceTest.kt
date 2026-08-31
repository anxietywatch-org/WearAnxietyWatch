package com.anxietywatch.wear.datalayer

import com.anxietywatch.wear.domain.BaselineSnapshot
import com.anxietywatch.wear.domain.DerivedFeatures
import com.anxietywatch.wear.domain.MonitoringState
import com.anxietywatch.wear.domain.PendingEvent
import com.anxietywatch.wear.domain.UserResponse
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class WatchDataListenerServiceTest {

    @Test
    fun `pairing identity envelope preserves nonce and installation id`() {
        val response = BackendEndpointContract.pairingIdentityEnvelope(
            "123e4567-e89b-12d3-a456-426614174000",
            "123e4567-e89b-12d3-a456-426614174001",
        )

        assertEquals(1, response.getInt("schemaVersion"))
        assertEquals("123e4567-e89b-12d3-a456-426614174000", response.getString("pairingNonce"))
        assertEquals("123e4567-e89b-12d3-a456-426614174001", response.getString("wearableDeviceId"))
        assertTrue(response.has("wearableDeviceId"))
    }

    @Test
    fun `acker telemetry path carries batch id`() {
        assertEquals("/fog/v1/ack/telemetry/batch-123", BackendEndpointContract.ACK_TELEMETRY_PREFIX + "batch-123")
    }

    @Test
    fun `acker sos path carries event id`() {
        assertEquals("/fog/v1/ack/sos/event-456", BackendEndpointContract.ACK_SOS_PREFIX + "event-456")
    }

    @Test
    fun `acker sos cancel path carries event id`() {
        assertEquals("/fog/v1/ack/sos-cancel/event-789", BackendEndpointContract.ACK_SOS_CANCEL_PREFIX + "event-789")
    }

    @Test
    fun `acker suspected path carries event id`() {
        assertEquals("/fog/v1/ack/events/suspected/event-abc", BackendEndpointContract.ACK_SUSPECTED_PREFIX + "event-abc")
    }

    @Test
    fun `acker decision path carries event id`() {
        assertEquals("/fog/v1/ack/events/decision/event-def", BackendEndpointContract.ACK_DECISION_PREFIX + "event-def")
    }

    @Test
    fun `terminal telemetry nack path and payload are recognized`() {
        val batchId = "123e4567-e89b-12d3-a456-426614174000"
        val path = BackendEndpointContract.NACK_TELEMETRY_PREFIX + batchId
        val payload = """{"schemaVersion":1,"id":"$batchId","reason":"rejected_permanent"}"""

        assertEquals("TELEMETRY", WatchDataListenerService.terminalNackKind(path)?.name)
        assertEquals(batchId, WatchDataListenerService.terminalNackBatchId(path, payload.toByteArray()))
    }

    @Test
    fun `terminal telemetry nack rejects malformed schema id and unknown paths`() {
        val batchId = "123e4567-e89b-12d3-a456-426614174000"
        val path = BackendEndpointContract.NACK_TELEMETRY_PREFIX + batchId

        assertEquals(null, WatchDataListenerService.terminalNackBatchId(path, "{}".toByteArray()))
        assertEquals(null, WatchDataListenerService.terminalNackBatchId(path, """{"schemaVersion":2,"id":"$batchId","reason":"rejected_permanent"}""".toByteArray()))
        assertEquals(null, WatchDataListenerService.terminalNackBatchId(path, """{"schemaVersion":1,"id":"other","reason":"rejected_permanent"}""".toByteArray()))
        assertEquals(null, WatchDataListenerService.terminalNackKind("/fog/v1/nack/telemetry"))
    }

    @Test
    fun `trusted mobile source requires persisted matching node`() {
        assertTrue(WatchDataListenerService.isTrustedMobileSource("NODE_A", "NODE_A"))
        assertFalse(WatchDataListenerService.isTrustedMobileSource("NODE_A", "NODE_B"))
        assertFalse(WatchDataListenerService.isTrustedMobileSource(null, "NODE_A"))
        assertFalse(WatchDataListenerService.isTrustedMobileSource("", "NODE_A"))
    }

    @Test
    fun `pairing request does not replace existing trust from another node`() {
        assertTrue(WatchDataListenerService.canBeginPairing(null, "NODE_A"))
        assertTrue(WatchDataListenerService.canBeginPairing("NODE_A", "NODE_A"))
        assertFalse(WatchDataListenerService.canBeginPairing("NODE_A", "NODE_B"))
    }

    @Test
    fun `remote unpair accepts only trusted source and valid schema`() {
        assertTrue(WatchDataListenerService.acceptsRemoteUnpair("NODE_A", "NODE_A", 1))
        assertFalse(WatchDataListenerService.acceptsRemoteUnpair("NODE_A", "NODE_B", 1))
        assertFalse(WatchDataListenerService.acceptsRemoteUnpair(null, "NODE_A", 1))
        assertFalse(WatchDataListenerService.acceptsRemoteUnpair("NODE_A", "NODE_A", 2))
    }

    @Test
    fun `pairing confirm accepts only pending nonce source and fresh expiry`() {
        val nonce = "123e4567-e89b-12d3-a456-426614174000"
        assertTrue(WatchDataListenerService.acceptsPairingConfirm(nonce, "NODE_A", 2_000L, "NODE_A", nonce, 1_500L))
        assertFalse(WatchDataListenerService.acceptsPairingConfirm(nonce, "NODE_A", 2_000L, "NODE_A", "123e4567-e89b-12d3-a456-426614174001", 1_500L))
        assertFalse(WatchDataListenerService.acceptsPairingConfirm(nonce, "NODE_A", 2_000L, "NODE_B", nonce, 1_500L))
        assertFalse(WatchDataListenerService.acceptsPairingConfirm(nonce, "NODE_A", 2_000L, "NODE_A", nonce, 2_001L))
        assertFalse(WatchDataListenerService.acceptsPairingConfirm(null, "NODE_A", 2_000L, "NODE_A", nonce, 1_500L))
    }

    @Test
    fun `wrong node with correct terminal nack data is not trusted`() {
        val batchId = "123e4567-e89b-12d3-a456-426614174000"
        val path = BackendEndpointContract.NACK_TELEMETRY_PREFIX + batchId
        val payload = """{"schemaVersion":1,"id":"$batchId","reason":"rejected_permanent"}"""

        assertEquals(batchId, WatchDataListenerService.terminalNackBatchId(path, payload.toByteArray()))
        assertFalse(WatchDataListenerService.isTrustedMobileSource("NODE_A", "NODE_B"))
    }

    @Test
    fun `listener recognizes exact suspected ack path`() {
        assertEquals(
            "SUSPECTED",
            WatchDataListenerService.ackKind("/fog/v1/ack/events/suspected/event-abc")?.name,
        )
    }

    @Test
    fun `all positive ack kinds require trusted source before acceptance`() {
        val paths = listOf(
            BackendEndpointContract.ACK_TELEMETRY_PREFIX + "batch-1",
            BackendEndpointContract.ACK_SOS_PREFIX + "event-1",
            BackendEndpointContract.ACK_SOS_CANCEL_PREFIX + "event-1",
            BackendEndpointContract.ACK_SUSPECTED_PREFIX + "event-1",
            BackendEndpointContract.ACK_DECISION_PREFIX + "event-1",
        )

        assertEquals(5, paths.mapNotNull(WatchDataListenerService::ackKind).size)
        paths.forEach {
            assertTrue(WatchDataListenerService.isTrustedMobileSource("NODE_A", "NODE_A"))
            assertFalse(WatchDataListenerService.isTrustedMobileSource("NODE_A", "NODE_B"))
        }
    }

    @Test
    fun `listener recognizes exact decision ack path`() {
        assertEquals(
            "DECISION",
            WatchDataListenerService.ackKind("/fog/v1/ack/events/decision/event-def")?.name,
        )
    }

    @Test
    fun `listener extracts event ids and rejects legacy ack paths`() {
        assertEquals(
            "event-abc",
            WatchDataListenerService.ackEventId(
                "/fog/v1/ack/events/suspected/event-abc",
                BackendEndpointContract.ACK_SUSPECTED_PREFIX,
            ),
        )
        assertEquals(
            "event-def",
            WatchDataListenerService.ackEventId(
                "/fog/v1/ack/events/decision/event-def",
                BackendEndpointContract.ACK_DECISION_PREFIX,
            ),
        )
        assertEquals(null, WatchDataListenerService.ackKind("/fog/v1/ack/suspected/event-abc"))
        assertEquals(null, WatchDataListenerService.ackKind("/fog/v1/ack/decision/event-def"))
    }

    @Test
    fun `telemetry route is the fog endpoint plus batch id`() {
        assertEquals("/fog/v1/telemetry/batch-123", BackendEndpointContract.telemetryPath("batch-123"))
        assertEquals("/fog/v1/telemetry", BackendEndpointContract.TELEMETRY_ENDPOINT)
    }

    @Test
    fun `sos routes tensor onto fog v1 paths`() {
        assertEquals("/fog/v1/sos/event-1", BackendEndpointContract.sosPath("event-1"))
        assertEquals("/fog/v1/sos/cancel/event-1", BackendEndpointContract.sosCancelPath("event-1"))
        assertEquals("/fog/v1/events/suspected/event-1", BackendEndpointContract.suspectedPath("event-1"))
        assertEquals("/fog/v1/events/decision/event-1", BackendEndpointContract.decisionPath("event-1"))
    }

    @Test
    fun `watch announces fog_watch_v1`() {
        assertEquals("fog_watch_v1", BackendEndpointContract.FOG_PROTOCOL)
    }

    @Test
    fun `sos cancel envelope is flagged cancelled`() {
        val event = PendingEvent(
            startedAtEpochMillis = 1_000_000L,
            state = MonitoringState.RESOLVED,
            triggerScore = 0.8,
            rulesVersion = "rules-v2",
            userResponse = UserResponse.SOS_CANCELLED,
        )
        val raw = BackendEndpointContract.sosCancelEnvelope(event).toString()
        assertTrue(raw.contains("\"targetEndpoint\":\"/fog/v1/sos/cancel\""))
        assertTrue(raw.contains("\"cancelled\":true"))
        assertTrue(raw.contains("\"source\":\"WATCH\""))
    }

    @Test
    fun `sos envelope targets fog v1 sos with watch source`() {
        val event = PendingEvent(
            startedAtEpochMillis = 2_000_000L,
            state = MonitoringState.SOS_ACTIVE,
            triggerScore = 0.9,
            rulesVersion = "rules-v2",
        )
        val raw = BackendEndpointContract.sosEnvelope(event).toString()
        assertTrue(raw.contains("\"targetEndpoint\":\"/fog/v1/sos\""))
        assertTrue(raw.contains("\"source\":\"WATCH\""))
        assertTrue(raw.contains("\"eventId\":\""))
    }

    @Test
    fun `suspected envelope carries detection snapshot without sos fields`() {
        val event = PendingEvent(
            startedAtEpochMillis = 3_000_000L,
            state = MonitoringState.USER_VALIDATION,
            triggerScore = 0.88,
            rulesVersion = "rules-v2",
            features = DerivedFeatures(
                heartRateMean = 96.0,
                heartRateMax = 108.0,
                heartRateSlopeBpmPerMinute = 1.2,
                heartRateDeltaFromBaseline = 12.0,
                rmssdMillis = 21.0,
                sdnnMillis = 30.0,
                movementMagnitudeMean = 0.05,
                movementVariance = 0.0004,
                validSampleRatio = 0.95,
                lastSampleAgeSeconds = 5L,
                sampleCount = 60,
            ),
            baseline = BaselineSnapshot(
                sampleCount = 240L,
                meanHeartRate = 82.0,
                heartRateM2 = 310.0,
                updatedAtEpochMillis = 2_900_000L,
            ),
        )
        val raw = BackendEndpointContract.suspectedEventEnvelope(event).toString()
        assertTrue(raw.contains("\"schemaVersion\":\"wear-suspected-event-v1\""))
        assertTrue(raw.contains("\"targetEndpoint\":\"/fog/v1/events/suspected\""))
        assertTrue(raw.contains("\"state\":\"USER_VALIDATION\""))
        assertTrue(raw.contains("\"score\":0.88"))
        val json = org.json.JSONObject(raw)
        assertEquals(96.0, json.getJSONObject("features").getDouble("heartRateMean"), 0.001)
        assertEquals(240, json.getJSONObject("baseline").getInt("sampleCount"))
        assertFalse(raw.contains("\"sosStatus\""))
    }

    @Test
    fun `decision envelope carries primary response`() {
        val event = PendingEvent(
            startedAtEpochMillis = 3_000_000L,
            state = MonitoringState.RESOLVED,
            triggerScore = 0.88,
            rulesVersion = "rules-v2",
            userResponse = UserResponse.SUPPORT_REQUESTED,
            endedAtEpochMillis = 3_200_000L,
        )
        val raw = BackendEndpointContract.eventDecisionEnvelope(event).toString()
        assertTrue(raw.contains("\"schemaVersion\":\"wear-event-decision-v1\""))
        assertTrue(raw.contains("\"targetEndpoint\":\"/fog/v1/events/decision\""))
        assertTrue(raw.contains("\"response\":\"SUPPORT_REQUESTED\""))
        assertTrue(raw.contains("\"detectedAt\":\"1970-01-01T00:50:00Z\""))
        assertFalse(raw.contains("\"features\""))
    }

    @Test
    fun `capabilities envelope announces fog protocol`() {
        val raw = BackendEndpointContract.capabilitiesEnvelope("Watch6", "5.0").toString()
        assertTrue(raw.contains("\"fogProtocol\":\"fog_watch_v1\""))
        assertTrue(raw.contains("\"targetEndpoint\":\"/fog/v1/capabilities\""))
    }
}
