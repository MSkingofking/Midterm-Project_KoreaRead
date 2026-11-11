package com.readkorea.app.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.readkorea.app.data.*
import com.readkorea.core.model.*
import com.readkorea.core.usecase.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.time.LocalDate
import java.util.UUID

enum class Page { SPLASH, LEARN, STUDY, SUMMARY, MY_SIGNS, DETAIL, SETTINGS, WALLET, HELP,
    LOCAL_QUIZ, LOCAL_INFO, LOCAL_SUMMARY }
enum class SignFilter { ALL, LEARNING, MASTERED }
data class AppUiState(
    val page: Page = Page.SPLASH,
    val loading: Boolean = true,
    val wallet: Wallet = Wallet(),
    val prefs: Preferences = Preferences(),
    val study: StudyState? = null,
    val local: LocalQuizSession? = null,
    val progress: Map<String, Progress> = emptyMap(),
    val search: String = "",
    val filter: SignFilter = SignFilter.ALL,
    val detailSignId: String? = null,
    val unlockDeckId: String? = null,
    val message: String? = null,
)
sealed interface UiEvent {
    data object FinishSplash : UiEvent
    data class Navigate(val page: Page) : UiEvent
    data class StartDeck(val deckId: String) : UiEvent
    data class StartLocal(val regionId: String) : UiEvent
    data class LocalChoose(val signId: String, val revision: Long, val optionIndex: Int) : UiEvent
    data class LocalNext(val signId: String, val revision: Long) : UiEvent
    data class LocalPrevious(val revision: Long) : UiEvent
    data object LocalBackToQuiz : UiEvent
    data object LocalClose : UiEvent
    data object LocalReplay : UiEvent
    data class AskUnlock(val deckId: String) : UiEvent
    data class Unlock(val deckId: String) : UiEvent
    data object DismissUnlock : UiEvent
    data object Refill : UiEvent
    data class Study(val action: StudyAction, val methodSignId: String?,
        val expectedSessionId: String, val expectedRevision: Long) : UiEvent
    data object CloseSession : UiEvent
    data class OpenDetail(val signId: String) : UiEvent
    data class Search(val query: String) : UiEvent
    data class Filter(val filter: SignFilter) : UiEvent
    data class SetPreferences(val preferences: Preferences) : UiEvent
    data object ResetProgress : UiEvent
    data object PreviewVoice : UiEvent
    data object ClearMessage : UiEvent
}

class AppController(
    application: Application,
    val catalog: Catalog,
    private val studyStore: StudyStore,
    private val walletStore: WalletPort,
    private val preferencesStore: PreferencesPort,
    private val audio: AudioPort,
    val localCatalog: LocalCatalog,
    private val localStore: LocalSessionPort,
    private val engine: StudyEngine = StudyEngine(StudyClock { LocalDate.now() }, IdSource { UUID.randomUUID().toString() }),
) : AndroidViewModel(application), EventSink {
    private val mutex = Mutex()
    private val mutable = MutableStateFlow(AppUiState())
    val state: StateFlow<AppUiState> = mutable
    init {
        viewModelScope.launch {
            mutex.withLock {
                val p = preferencesStore.load()
                val progress = if (p.keepProgress) studyStore.loadProgress() else emptyMap()
                val session = if (p.keepProgress) studyStore.loadSession() else null
                val local = if (p.keepProgress) localStore.load()?.takeIf { saved ->
                    localCatalog.regions.any { it.id == saved.regionId } &&
                        saved.signIds == localCatalog.inRegion(saved.regionId).map { it.id }
                } else null
                mutable.value = mutable.value.copy(loading = false, prefs = p,
                    wallet = walletStore.snapshot(), progress = progress,
                    study = session?.let { StudyState(it, progress) }, local = local)
            }
        }
    }
    fun isJapanese(choice: String): Boolean = preferencesStore.isJapanese(choice)
    val japanese: Boolean get() = isJapanese(mutable.value.prefs.language)
    fun playSignAudio(id: String) {
        if (!audio.playPronunciation(id, mutable.value.prefs.voice)) mutable.value = mutable.value.copy(
            message = if (japanese) "音声を再生できません" else "Audio is unavailable")
    }
    fun stopAudio() { audio.stop() }

    fun send(event: UiEvent) { viewModelScope.launch { mutex.withLock {
        try { handle(event) }
        catch (cancelled: CancellationException) { throw cancelled }
        catch (_: Exception) { mutable.value = mutable.value.copy(
            message = if (japanese) "保存できませんでした。もう一度お試しください。" else "Could not save. Please try again.") }
    } } }

    private suspend fun handle(event: UiEvent) {
        val current = mutable.value
        when (event) {
            UiEvent.FinishSplash -> mutable.value = current.copy(page = Page.LEARN)
            is UiEvent.Navigate -> { audio.stop(); mutable.value = current.copy(page = event.page, message = null) }
            is UiEvent.AskUnlock -> mutable.value = current.copy(unlockDeckId = event.deckId)
            UiEvent.DismissUnlock -> mutable.value = current.copy(unlockDeckId = null)
            is UiEvent.Unlock -> {
                when (walletStore.unlock(event.deckId, UUID.randomUUID().toString())) {
                    is UnlockResult.Success, UnlockResult.AlreadyUnlocked -> mutable.value = current.copy(wallet = walletStore.snapshot(), unlockDeckId = null)
                    UnlockResult.Insufficient -> mutable.value = current.copy(unlockDeckId = null, message = if (japanese) "クレジットが足りません" else "Not enough demo credits")
                    UnlockResult.InvalidDeck, UnlockResult.DuplicateEvent -> mutable.value = current.copy(unlockDeckId = null,
                        message = if (japanese) "このテーマは解放できません" else "This theme cannot be unlocked")
                }
            }
            UiEvent.Refill -> mutable.value = current.copy(wallet = walletStore.refill(UUID.randomUUID().toString()))
            is UiEvent.StartDeck -> {
                if (!DemoWallet.canAccess(event.deckId, current.wallet)) {
                    mutable.value = current.copy(unlockDeckId = event.deckId)
                    return
                }
                val session = engine.start(event.deckId, catalog.signs.map(SignContent::sign), current.progress, current.study?.session)
                val study = StudyState(session, current.progress)
                if (current.prefs.keepProgress) studyStore.save(study)
                val prefs = current.prefs.copy(lastDeck = event.deckId)
                preferencesStore.save(prefs)
                mutable.value = current.copy(page = Page.STUDY, study = study, prefs = prefs)
            }
            is UiEvent.StartLocal -> {
                val ids = localCatalog.inRegion(event.regionId).map { it.id }
                val session = LocalQuizEngine.start(event.regionId, ids, current.local)
                if (current.prefs.keepProgress) localStore.save(session)
                mutable.value = current.copy(page = Page.LOCAL_QUIZ, local = session)
            }
            is UiEvent.LocalChoose -> {
                if (current.page != Page.LOCAL_QUIZ) return
                val session = current.local ?: return
                if (session.currentId != event.signId || session.revision != event.revision) return
                val next = LocalQuizEngine.choose(session, event.signId, event.revision, event.optionIndex)
                if (next == session && event.signId !in session.answers) return
                if (next != session && current.prefs.keepProgress) localStore.save(next)
                mutable.value = current.copy(page = Page.LOCAL_INFO, local = next)
                if (current.prefs.autoPlay) playSignAudio(event.signId)
            }
            is UiEvent.LocalNext -> {
                if (current.page != Page.LOCAL_INFO && current.page != Page.LOCAL_QUIZ) return
                val session = current.local ?: return
                val next = LocalQuizEngine.next(session, event.signId, event.revision)
                if (next == session) return
                if (current.prefs.keepProgress) localStore.save(next)
                audio.stop()
                mutable.value = current.copy(page = if (next.completed) Page.LOCAL_SUMMARY else Page.LOCAL_QUIZ, local = next)
                if (next.completed) audio.playResult()
            }
            is UiEvent.LocalPrevious -> {
                if (current.page != Page.LOCAL_QUIZ) return
                val session = current.local ?: return
                val next = LocalQuizEngine.previous(session, event.revision)
                if (next != session) {
                    if (current.prefs.keepProgress) localStore.save(next)
                    audio.stop()
                    mutable.value = current.copy(local = next)
                }
            }
            UiEvent.LocalBackToQuiz -> if (current.page == Page.LOCAL_INFO) {
                audio.stop(); mutable.value = current.copy(page = Page.LOCAL_QUIZ)
            }
            UiEvent.LocalClose -> { audio.stop(); mutable.value = current.copy(page = Page.LEARN) }
            UiEvent.LocalReplay -> {
                val old = current.local ?: return
                val next = LocalQuizEngine.start(old.regionId, old.signIds, null)
                if (current.prefs.keepProgress) localStore.save(next)
                audio.stop(); mutable.value = current.copy(page = Page.LOCAL_QUIZ, local = next)
            }
            is UiEvent.Study -> {
                val s = current.study ?: return
                val envelope = EventEnvelope(UUID.randomUUID().toString(), event.expectedSessionId, event.expectedRevision,
                    event.methodSignId, event.action)
                dispatchLocked(envelope)
            }
            UiEvent.CloseSession -> { audio.stop(); mutable.value = current.copy(page = Page.LEARN) }
            is UiEvent.OpenDetail -> if (DemoWallet.canAccess(catalog.sign(event.signId).deckId, current.wallet)) {
                mutable.value = current.copy(page = Page.DETAIL, detailSignId = event.signId)
            }
            is UiEvent.Search -> mutable.value = current.copy(search = event.query)
            is UiEvent.Filter -> mutable.value = current.copy(filter = event.filter)
            is UiEvent.SetPreferences -> {
                val turningOff = current.prefs.keepProgress && !event.preferences.keepProgress
                val nextPreferences = if (turningOff) event.preferences.copy(lastCompletedDay = 0, dailyCompletions = 0) else event.preferences
                if (turningOff) { studyStore.clearProgress(); localStore.clear() }
                if (!current.prefs.keepProgress && nextPreferences.keepProgress) current.study?.let { studyStore.save(it) }
                if (!current.prefs.keepProgress && nextPreferences.keepProgress) current.local?.let { localStore.save(it) }
                preferencesStore.save(nextPreferences)
                mutable.value = current.copy(prefs = nextPreferences,
                    progress = if (turningOff) emptyMap() else current.progress,
                    study = if (turningOff) null else current.study,
                    local = if (turningOff) null else current.local)
            }
            UiEvent.ResetProgress -> {
                studyStore.clearProgress()
                localStore.clear()
                val resetPrefs = current.prefs.copy(lastCompletedDay = 0, dailyCompletions = 0)
                preferencesStore.save(resetPrefs)
                mutable.value = current.copy(progress = emptyMap(), study = null, local = null, prefs = resetPrefs, page = Page.SETTINGS,
                    message = if (japanese) "学習記録を消去しました" else "Learning progress reset")
            }
            UiEvent.PreviewVoice -> playSignAudio("subway")
            UiEvent.ClearMessage -> mutable.value = current.copy(message = null)
        }
    }

    override suspend fun dispatch(event: EventEnvelope): DispatchOutcome = mutex.withLock { dispatchLocked(event) }
    private suspend fun dispatchLocked(event: EventEnvelope): DispatchOutcome {
        val current = mutable.value
        val state = current.study ?: throw IllegalStateException("No active study session")
        val outcome = engine.reduce(state, event)
        if (!outcome.changed) return outcome
        if (current.prefs.keepProgress) studyStore.save(outcome.state)
        val nextPage = if (outcome.completedNow) Page.SUMMARY else if (current.page == Page.SUMMARY) Page.STUDY else current.page
        val today = LocalDate.now().toEpochDay()
        val prefs = when {
            outcome.completedNow -> current.prefs.copy(lastCompletedDay = today,
                dailyCompletions = if (current.prefs.lastCompletedDay == today) current.prefs.dailyCompletions + 1 else 1)
            event.action == StudyAction.UndoLast && current.prefs.lastCompletedDay == today ->
                current.prefs.copy(dailyCompletions = (current.prefs.dailyCompletions - 1).coerceAtLeast(0))
            else -> current.prefs
        }
        mutable.value = current.copy(study = outcome.state, progress = outcome.state.progress, prefs = prefs, page = nextPage)
        if (event.action == StudyAction.Reveal && current.prefs.autoPlay) playSignAudio(requireNotNull(state.session.currentId))
        if (event.action == StudyAction.CloseAnswer || event.action is StudyAction.Advance || event.action == StudyAction.Previous) audio.stop()
        if (outcome.completedNow) audio.playResult()
        if (prefs != current.prefs && prefs.keepProgress) preferencesStore.save(prefs)
        return outcome
    }
    override fun onCleared() { audio.release() }
}
