package com.readkorea.app

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import org.junit.Rule
import org.junit.Test

class LaunchSmokeTest {
    @get:Rule
    val compose = createAndroidComposeRule<MainActivity>()

    @Test
    fun launchShowsLearnScreen() {
        compose.onNodeWithTag("learn_screen").assertIsDisplayed()
        compose.onNodeWithText(compose.activity.getString(R.string.learn_title)).assertIsDisplayed()
    }
}
