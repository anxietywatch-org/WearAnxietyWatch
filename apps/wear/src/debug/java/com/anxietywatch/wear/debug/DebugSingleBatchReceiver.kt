package com.anxietywatch.wear.debug

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import com.anxietywatch.wear.datalayer.BackendEndpointContract
import com.anxietywatch.wear.datalayer.awaitResult
import com.anxietywatch.wear.storage.WearDatabase
import com.google.android.gms.wearable.PutDataMapRequest
import com.google.android.gms.wearable.Wearable
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class DebugSingleBatchReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != DebugSingleBatchPolicy.ACTION) return

        val result = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val batchId = intent.getStringExtra(DebugSingleBatchPolicy.EXTRA_BATCH_ID)
                val database = WearDatabase(context.applicationContext)
                val batch = DebugSingleBatchPolicy.select(batchId, batchId?.let(database::batchById))
                if (batch == null) {
                    Log.w(TAG, "single-batch rejected: unknown, invalid, or non-retryable batch")
                    return@launch
                }

                val node = Wearable.getNodeClient(context).connectedNodes.awaitResult().firstOrNull()
                if (node == null) {
                    Log.w(TAG, "single-batch rejected: no connected phone node")
                    return@launch
                }

                val request = PutDataMapRequest.create(
                    BackendEndpointContract.telemetryPath(batch.batchId),
                ).apply {
                    dataMap.putByteArray("payload", batch.payload.toByteArray(Charsets.UTF_8))
                }
                Wearable.getDataClient(context)
                    .putDataItem(request.asPutDataRequest().setUrgent())
                    .awaitResult()
                Log.i(TAG, "single-batch send success; state and attempts unchanged")
            } catch (error: Exception) {
                Log.e(TAG, "single-batch send failed: ${error::class.java.simpleName}")
            } finally {
                result.finish()
            }
        }
    }

    companion object {
        private const val TAG = "DebugSingleBatch"
    }
}
