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
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipe
import androidx.compose.ui.geometry.Offset
import org.junit.Rule
import org.junit.Test
import org.junit.Assert.assertSame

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
    fun switchingToJapaneseKeepsTheSameSettingsActivity() {
        compose.waitUntil(10000) { compose.onAllNodesWithTag("tab_settings").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithTag("tab_settings").performClick()
        val activity = compose.activity
        compose.onNodeWithText("English").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("Settings").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("日本語").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("表示言語").fetchSemanticsNodes().isNotEmpty() }
        assertSame(activity, compose.activity)
        compose.onNodeWithText("English").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("Language").fetchSemanticsNodes().isNotEmpty() }
        assertSame(activity, compose.activity)
    }

    @Test
    fun localSignChoiceOpensInformationAndNextPhoto() {
        compose.waitUntil(10000) { compose.onAllNodesWithTag("local_region_myeongdong").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithTag("local_region_myeongdong").performScrollTo().performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithTag("local_option_1").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithTag("local_option_1").performScrollTo().performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithTag("local_play_audio").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("THE SIGN READS").assertIsDisplayed()
        compose.onNodeWithText("Search on Google Maps ↗").assertExists()
        compose.onNodeWithTag("local_play_audio").performClick()
        compose.onNodeWithTag("local_next").assertIsDisplayed().performClick()
        compose.waitUntil(10000) {
            compose.onAllNodesWithTag("local_option_0").fetchSemanticsNodes().isNotEmpty() ||
                compose.onAllNodesWithTag("local_replay").fetchSemanticsNodes().isNotEmpty()
        }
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
        compose.onNodeWithContentDescription("Next card").performTouchInput {
            swipe(Offset(center.x, center.y), Offset(center.x - 180f, center.y), durationMillis = 300)
        }
        compose.onNodeWithText("1/10").assertIsDisplayed()
        compose.onNodeWithTag("card_swipe_area").performTouchInput {
            swipe(Offset(center.x, center.y), Offset(center.x - 300f, center.y), durationMillis = 300)
        }
        compose.waitUntil(10000) { compose.onAllNodesWithText("2/10").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithContentDescription("Previous card").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("1/10").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("1/10").assertIsDisplayed()
        repeat(10) {
            compose.waitUntil(10000) { compose.onAllNodesWithText("Tap to reveal the answer").fetchSemanticsNodes().isNotEmpty() }
            compose.onNodeWithText("Tap to reveal the answer").performClick()
            compose.waitUntil(10000) { compose.onAllNodesWithText("Next →").fetchSemanticsNodes().isNotEmpty() }
            compose.onNodeWithText("Next →").performClick()
        }
        compose.waitUntil(10000) { compose.onAllNodesWithText("10 signs complete").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("Undo last choice").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("10/10").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithContentDescription("Next card").performClick()
        compose.waitUntil(10000) { compose.onAllNodesWithText("10 signs complete").fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText("Back to Learn").performClick()
        compose.onNodeWithText("Themes").assertIsDisplayed()
    }
}
