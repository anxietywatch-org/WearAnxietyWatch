package com.anxietywatch.wear.debug

import com.anxietywatch.wear.storage.StoredBatch
import com.anxietywatch.wear.storage.SyncState
import java.util.UUID

internal object DebugSingleBatchPolicy {
    const val ACTION = "com.anxietywatch.DEBUG_SYNC_ONE_TELEMETRY"
    const val EXTRA_BATCH_ID = "batchId"

    fun select(requestedBatchId: String?, batch: StoredBatch?): StoredBatch? {
        val id = requestedBatchId ?: return null
        if (!isUuid(id) || batch?.batchId != id) return null
        return batch.takeIf { it.state == SyncState.SENT || it.state == SyncState.FAILED }
    }

    private fun isUuid(value: String): Boolean =
        runCatching { UUID.fromString(value).toString() == value.lowercase() }.getOrDefault(false)
}
