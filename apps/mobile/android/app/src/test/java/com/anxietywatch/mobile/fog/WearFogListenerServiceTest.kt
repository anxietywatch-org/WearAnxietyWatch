package com.anxietywatch.mobile.fog

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], manifest = Config.NONE, application = android.app.Application::class)
class WearFogListenerServiceTest {
    private val eventId = "123e4567-e89b-12d3-a456-426614174000"

    @Test fun messageKindAndIdRecognizesSupportedEventRoutes() {
        assertEquals(
            WearFogListenerService.SOS_KIND to eventId,
            WearFogListenerService.messageKindAndId("/fog/v1/sos/$eventId"),
        )
        assertEquals(
            WearFogListenerService.SOS_CANCEL_KIND to eventId,
            WearFogListenerService.messageKindAndId("/fog/v1/sos/cancel/$eventId"),
        )
        assertEquals(
            WearFogListenerService.SUSPECTED_KIND to eventId,
            WearFogListenerService.messageKindAndId("/fog/v1/events/suspected/$eventId"),
        )
        assertEquals(
            WearFogListenerService.DECISION_KIND to eventId,
            WearFogListenerService.messageKindAndId("/fog/v1/events/decision/$eventId"),
        )
    }

    @Test fun messageKindAndIdRejectsUnsupportedOrInvalidRoutes() {
        assertNull(WearFogListenerService.messageKindAndId("/fog/v1/events/decision/not-a-uuid"))
        assertNull(WearFogListenerService.messageKindAndId("/fog/v1/capabilities"))
        assertNull(WearFogListenerService.messageKindAndId("/fog/v1/events/unknown/$eventId"))
    }
}
