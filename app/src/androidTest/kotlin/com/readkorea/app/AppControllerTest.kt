package com.readkorea.app

import android.app.Application
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.readkorea.app.data.*
import com.readkorea.app.ui.*
import com.readkorea.core.model.*
import com.readkorea.core.usecase.*
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.util.UUID

@RunWith(AndroidJUnit4::class)
class AppControllerTest {
    private class MemoryStudyStore : StudyStore {
        var saved: StudyState? = null
        var fail = false
        override suspend fun loadProgress() = saved?.progress.orEmpty()
        override suspend fun loadSession() = saved?.session
        override suspend fun save(state: StudyState) { if (fail) error("disk full"); saved = state }
        override suspend fun clearProgress() { saved = null }
    }
    private class MemoryWallet : WalletPort {
        var wallet = Wallet()
        override suspend fun snapshot() = wallet
        override suspend fun unlock(deckId: String, eventId: String): UnlockResult = DemoWallet.unlock(deckId, wallet).also {
            if (it is UnlockResult.Success) wallet = it.wallet
        }
        override suspend fun refill(eventId: String): Wallet { wallet = DemoWallet.refill(wallet); return wallet }
    }
    private class MemoryPreferences : PreferencesPort {
        var value = Preferences()
        var onSave: (Preferences) -> Unit = {}
        override suspend fun load() = value
        override suspend fun save(p: Preferences) { onSave(p); value = p }
        override fun isJapanese(choice: String) = choice == "ja"
    }
    private class SpyAudio : AudioPort {
        var resultCalls = 0
        val played = mutableListOf<Pair<String, String>>()
        override fun playPronunciation(signId: String, voice: String) = true.also { played += signId to voice }
        override fun playResult() { resultCalls++ }
        override fun stop() {}
        override fun release() {}
    }
    private class MemoryLocalStore : LocalSessionPort {
        var saved: LocalQuizSession? = null
        override suspend fun load() = saved
        override suspend fun save(session: LocalQuizSession) { saved = session }
        override suspend fun clear() { saved = null }
    }
    private suspend fun controller(store: MemoryStudyStore, prefs: MemoryPreferences, audio: SpyAudio,
        local: MemoryLocalStore = MemoryLocalStore()): AppController {
        val app = InstrumentationRegistry.getInstrumentation().targetContext.applicationContext as Application
        val controller = AppController(app, Catalog(app), store, MemoryWallet(), prefs, audio,
            LocalCatalog(app), local)
        withTimeout(10000) { controller.state.first { !it.loading } }
        controller.send(UiEvent.StartDeck("transport"))
        withTimeout(10000) { controller.state.first { it.page == Page.STUDY } }
        return controller
    }

    @Test fun failedSaveDoesNotPublishChoiceOrProgress() = runBlocking {
        val store = MemoryStudyStore()
        val controller = controller(store, MemoryPreferences(), SpyAudio())
        val before = requireNotNull(controller.state.value.study)
        store.fail = true
        val event = EventEnvelope(UUID.randomUUID().toString(), before.session.id, before.session.revision,
            before.session.currentId, StudyAction.Advance(AdvanceMethod.NEXT_ARROW))
        try { controller.dispatch(event); fail("Expected save failure") } catch (_: IllegalStateException) { }
        assertEquals(before, controller.state.value.study)
        assertTrue(controller.state.value.progress.isEmpty())
        assertEquals(0, store.saved?.session?.index)
    }

    @Test fun resultSoundPrecedesDailyGoalPersistence() = runBlocking {
        val store = MemoryStudyStore()
        val prefs = MemoryPreferences()
        val audio = SpyAudio()
        val controller = controller(store, prefs, audio)
        prefs.onSave = { p -> if (p.dailyCompletions > 0) assertEquals(1, audio.resultCalls) }
        repeat(10) { i ->
            val state = requireNotNull(controller.state.value.study)
            controller.dispatch(EventEnvelope("advance-$i", state.session.id, state.session.revision,
                state.session.currentId, StudyAction.Advance(AdvanceMethod.NEXT_ARROW)))
        }
        assertEquals(Page.SUMMARY, controller.state.value.page)
        assertEquals(1, audio.resultCalls)
        assertEquals(1, prefs.value.dailyCompletions)
    }

    @Test fun localWrongAnswerStillOpensInfoAndPersistsBeforeNext() = runBlocking {
        val local = MemoryLocalStore()
        val audio = SpyAudio()
        val controller = controller(MemoryStudyStore(), MemoryPreferences(), audio, local)
        controller.send(UiEvent.StartLocal("myeongdong"))
        val first = withTimeout(10000) { controller.state.first { it.page == Page.LOCAL_QUIZ } }.local!!
        assertEquals(7, first.signIds.size)
        controller.send(UiEvent.LocalNext(first.currentId, first.revision))
        assertEquals(0, controller.state.value.local!!.index)
        controller.send(UiEvent.LocalChoose(first.currentId, first.revision, 1))
        val info = withTimeout(10000) { controller.state.first { it.page == Page.LOCAL_INFO } }
        assertFalse(info.local!!.answers.getValue(first.currentId).correct)
        assertEquals(info.local, local.saved)
        assertEquals(first.currentId, audio.played.last().first)
        controller.send(UiEvent.LocalNext(first.currentId, info.local.revision))
        val second = withTimeout(10000) { controller.state.first { it.page == Page.LOCAL_QUIZ && it.local?.index == 1 } }
        controller.send(UiEvent.LocalPrevious(second.local!!.revision))
        val previous = withTimeout(10000) { controller.state.first { it.page == Page.LOCAL_QUIZ && it.local?.index == 0 } }
        assertFalse(previous.local!!.answers.getValue(first.currentId).correct)
    }
}
