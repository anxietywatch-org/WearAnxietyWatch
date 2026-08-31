package com.anxietywatch.wear.debug

import com.anxietywatch.wear.storage.StoredBatch
import com.anxietywatch.wear.storage.SyncState
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DebugSingleBatchPolicyTest {
    private val id = "123e4567-e89b-12d3-a456-426614174000"
    private val sent = StoredBatch(id, 1L, 2L, SyncState.SENT, "payload", 3, 4L, false)

    @Test
    fun `valid batch selects only matching sent batch`() {
        assertEquals(sent, DebugSingleBatchPolicy.select(id, sent))
    }

    @Test
    fun `unknown or invalid batch does not send`() {
        assertNull(DebugSingleBatchPolicy.select(id, null))
        assertNull(DebugSingleBatchPolicy.select("not-a-uuid", sent))
        assertNull(DebugSingleBatchPolicy.select(null, sent))
    }

    @Test
    fun `permanent and confirmed batches do not send`() {
        assertNull(DebugSingleBatchPolicy.select(id, sent.copy(state = SyncState.REJECTED_PERMANENT)))
        assertNull(DebugSingleBatchPolicy.select(id, sent.copy(state = SyncState.CONFIRMED)))
    }

    @Test
    fun `failed batch selects without changing its identity`() {
        val failed = sent.copy(state = SyncState.FAILED)
        assertEquals(id, DebugSingleBatchPolicy.select(id, failed)?.batchId)
    }
}
