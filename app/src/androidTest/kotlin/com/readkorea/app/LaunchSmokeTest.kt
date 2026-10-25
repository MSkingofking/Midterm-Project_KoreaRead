package com.readkorea.app

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import org.junit.Rule
import org.junit.Test

class LaunchSmokeTest {
    @get:Rule
    val compose = createAndroidComposeRule<MainActivity>()

    @Test
    fun launchShowsLearnScreen() {
        compose.waitUntil(10000) { compose.onAllNodesWithTag("tab_learn").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithTag("tab_learn").assertIsDisplayed()
        compose.onNodeWithTag("tab_my_signs").assertIsDisplayed()
        compose.onNodeWithTag("tab_settings").assertIsDisplayed()
        compose.onNodeWithText("Themes").assertIsDisplayed()
    }

    @Test
    fun freeDeckOpensAndAnswerCanBeRevealed() {
        compose.waitUntil(10000) {
            compose.onAllNodesWithText("Start ▶").fetchSemanticsNodes().isNotEmpty() ||
                compose.onAllNodesWithText("Resume ▶").fetchSemanticsNodes().isNotEmpty()
        }
        if (compose.onAllNodesWithText("Resume ▶").fetchSemanticsNodes().isNotEmpty())
            compose.onNodeWithText("Resume ▶").performClick()
        else compose.onNodeWithText("Start ▶").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("Tap to reveal the answer").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("Tap to reveal the answer").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("Next →").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("Next →").assertIsDisplayed()
    }

    @Test
    fun tenRevealedCardsCompleteAndUndoReturnsToLastCard() {
        compose.waitUntil(10000) { compose.onAllNodesWithTag("tab_settings").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithTag("tab_settings").performClick()
        compose.onNodeWithText("Reset learning progress").performScrollTo().performClick()
        compose.onNodeWithText("Reset").performClick()
        compose.onNodeWithTag("tab_learn").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("Start ▶").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("Start ▶").performClick()
        repeat(10) {
            compose.waitUntil(10000) { compose.onAllNodesWithText("Tap to reveal the answer").fetchSemanticsNodes().isNotEmpty() }
            compose.onNodeWithText("Tap to reveal the answer").performClick()
            compose.waitUntil(10000) { compose.onAllNodesWithText("Next →").fetchSemanticsNodes().isNotEmpty() }
            compose.onNodeWithText("Next →").performClick()
        }
        compose.waitUntil(10000) { compose.onAllNodesWithText("10 signs complete").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("Undo last choice").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("10 of 10").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithContentDescription("Next card").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("10 signs complete").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("Back to Learn").performClick()
        compose.onNodeWithText("Themes").assertIsDisplayed()
    }
}
