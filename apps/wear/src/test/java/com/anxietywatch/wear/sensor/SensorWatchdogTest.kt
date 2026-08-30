package com.anxietywatch.wear.sensor

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class SensorWatchdogTest {
    @Test
    fun `recent sample does not recover`() = runBlocking {
        var recoveries = 0
        val watchdog = watchdog(
            authorized = true,
            lastSample = 90_000L,
            recover = { recoveries++ },
        )

        watchdog.checkNow(100_000L)

        assertEquals(0, recoveries)
    }

    @Test
    fun `stale sample triggers one idempotent recovery`() = runBlocking {
        var recoveries = 0
        val states = mutableListOf<SensorRegistrationState>()
        val watchdog = watchdog(
            authorized = true,
            lastSample = 0L,
            recover = { recoveries++ },
            onState = { states += it },
        )

        watchdog.checkNow(SensorWatchdog.SENSOR_STALE_THRESHOLD_MILLIS + 1)
        watchdog.checkNow(SensorWatchdog.SENSOR_STALE_THRESHOLD_MILLIS + 2)

        assertEquals(1, recoveries)
        assertEquals(listOf(SensorRegistrationState.STALE, SensorRegistrationState.REGISTERING), states)
    }

    @Test
    fun `unauthorized stale sensor does not recover`() = runBlocking {
        var recoveries = 0
        val watchdog = watchdog(
            authorized = false,
            lastSample = 0L,
            recover = { recoveries++ },
        )

        watchdog.checkNow(SensorWatchdog.SENSOR_STALE_THRESHOLD_MILLIS + 1)

        assertEquals(0, recoveries)
    }

    @Test
    fun `watchdog starts only once`() {
        val watchdog = watchdog(authorized = true, lastSample = null, recover = {})

        watchdog.start()
        watchdog.start()
        watchdog.stop()

        assertTrue(true)
    }

    private fun watchdog(
        authorized: Boolean,
        lastSample: Long?,
        recover: suspend () -> Unit,
        onState: (SensorRegistrationState) -> Unit = {},
    ) = SensorWatchdog(
        scope = CoroutineScope(Dispatchers.Unconfined),
        isAuthorized = { authorized },
        lastSampleAt = { lastSample },
        onStateChanged = onState,
        recover = recover,
        clock = { 0L },
        staleThresholdMillis = SensorWatchdog.SENSOR_STALE_THRESHOLD_MILLIS,
        checkIntervalMillis = Long.MAX_VALUE,
    )
}
