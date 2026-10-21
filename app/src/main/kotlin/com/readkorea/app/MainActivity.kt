package com.readkorea.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.readkorea.app.bootstrap.AppGraph
import com.readkorea.app.ui.ReadKoreaApp
import com.readkorea.core.usecase.LaunchApp

class MainActivity : ComponentActivity() {
    private val graph = AppGraph(launchApp = LaunchApp())

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            ReadKoreaApp(launchApp = graph.launchApp)
        }
    }
}
