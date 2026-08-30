package com.anxietywatch.wear.monitoring

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import com.anxietywatch.wear.sensor.RegisterPassiveMonitoringWorker
import com.anxietywatch.wear.storage.WearDatabase

class StartupReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        val database = WearDatabase(context)
        val authorized = try {
            database.shouldAutoMonitor()
        } finally {
            database.close()
        }
        if (!authorized) return
        WorkManager.getInstance(context).enqueueUniqueWork(
            RegisterPassiveMonitoringWorker.UNIQUE_WORK_NAME,
            ExistingWorkPolicy.REPLACE,
            OneTimeWorkRequestBuilder<RegisterPassiveMonitoringWorker>().build(),
        )
    }
}
