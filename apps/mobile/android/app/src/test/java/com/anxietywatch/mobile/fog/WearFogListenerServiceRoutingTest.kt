package com.anxietywatch.mobile.fog

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class WearFogListenerServiceRoutingTest {
    private val eventId = "550e8400-e29b-41d4-a716-446655440000"

    @Test fun validTelemetryDataRouteIsAccepted() {
        val route = WearFogListenerService.dataRoute("/fog/v1/telemetry/$eventId")

        assertEquals("telemetry", route?.kind)
        assertEquals(eventId, route?.entityId)
    }

    @Test fun suspectedMessageRouteIsAccepted() {
        val route = WearFogListenerService.messageRoute("/fog/v1/events/suspected/$eventId")

        assertEquals("suspected", route?.kind)
        assertEquals(eventId, route?.entityId)
    }

    @Test fun decisionMessageRouteIsAccepted() {
        val route = WearFogListenerService.messageRoute("/fog/v1/events/decision/$eventId")

        assertEquals("decision", route?.kind)
        assertEquals(eventId, route?.entityId)
    }

    @Test fun capabilitiesDataRouteIsAcceptedForMinimumReception() {
        val route = WearFogListenerService.dataRoute("/fog/v1/capabilities")

        assertEquals("capabilities", route?.kind)
        assertEquals("capabilities", route?.entityId)
    }

    @Test fun blankSourceNodeIsRejected() {
        assertFalse(WearFogListenerService.isValidSourceNodeId(null))
        assertFalse(WearFogListenerService.isValidSourceNodeId(" "))
        assertTrue(WearFogListenerService.isValidSourceNodeId("watch-node-1"))
    }

    @Test fun invalidUuidIsRejected() {
        assertNull(WearFogListenerService.messageRoute("/fog/v1/events/decision/not-an-uuid"))
        assertNull(WearFogListenerService.dataRoute("/fog/v1/telemetry/not-an-uuid"))
    }

    @Test fun unknownPathIsRejected() {
        assertNull(WearFogListenerService.messageRoute("/fog/v1/events/unknown/$eventId"))
        assertNull(WearFogListenerService.dataRoute("/fog/v1/unknown/$eventId"))
    }
}
