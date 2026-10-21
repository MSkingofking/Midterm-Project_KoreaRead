package com.readkorea.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import com.readkorea.app.R
import com.readkorea.core.model.AppScreen
import com.readkorea.core.usecase.LaunchApp

@Composable
fun ReadKoreaApp(launchApp: LaunchApp) {
    val initialScreen = remember(launchApp) { launchApp() }
    MaterialTheme {
        Surface(modifier = Modifier.fillMaxSize()) {
            when (initialScreen) {
                AppScreen.LEARN -> LearnFoundationScreen()
            }
        }
    }
}

@Composable
private fun LearnFoundationScreen() {
    val context = LocalContext.current
    Column(
        modifier = Modifier.fillMaxSize().testTag("learn_screen"),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(text = context.getString(R.string.learn_title), style = MaterialTheme.typography.headlineLarge)
        Text(text = context.getString(R.string.phase_one_message))
    }
}
