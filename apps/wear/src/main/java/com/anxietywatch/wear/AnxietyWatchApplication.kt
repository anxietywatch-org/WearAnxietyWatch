package com.anxietywatch.wear

import android.app.Application
import com.anxietywatch.wear.runtime.WearRuntime

class AnxietyWatchApplication : Application() {
    lateinit var runtime: WearRuntime
        private set

    override fun onCreate() {
        super.onCreate()
        if (android.app.Application.getProcessName().endsWith(":debug_single_batch")) return
        runtime = WearRuntime(this)
    }
}
