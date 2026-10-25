package com.readkorea.core.model

import java.time.LocalDate

data class Sign(val id: String, val deckId: String, val korean: String, val order: Int)
data class Progress(val signId: String, val verdict: Verdict, val nextReview: LocalDate)
enum class Verdict { PRACTICE, KNOWN }
enum class AdvanceMethod { SWIPE_LEFT, CARD_TAP, NEXT_ARROW, ANSWER_NEXT }
data class Choice(val signId: String, val verdict: Verdict, val before: Progress?, val eventId: String)
data class StudySession(
    val id: String,
    val deckId: String,
    val signIds: List<String>,
    val index: Int = 0,
    val revision: Long = 0,
    val revealedIds: Set<String> = emptySet(),
    val choices: List<Choice> = emptyList(),
) {
    init { require(signIds.size == 10); require(index in 0..10); require(choices.size == index) }
    val completed: Boolean get() = index == 10
    val currentId: String? get() = signIds.getOrNull(index)
}

sealed interface StudyAction {
    data object Reveal : StudyAction
    data object CloseAnswer : StudyAction
    data class Advance(val method: AdvanceMethod) : StudyAction
    data object Previous : StudyAction
    data object UndoLast : StudyAction
}
data class EventEnvelope(val eventId: String, val sessionId: String, val expectedRevision: Long, val signId: String?, val action: StudyAction)
data class StudyState(val session: StudySession, val progress: Map<String, Progress>, val answerOpen: Boolean = false)
data class DispatchOutcome(val state: StudyState, val changed: Boolean, val completedNow: Boolean = false)

fun interface StudyClock { fun today(): LocalDate }
fun interface IdSource { fun nextId(): String }
interface StudyStore {
    suspend fun loadProgress(): Map<String, Progress>
    suspend fun loadSession(): StudySession?
    suspend fun save(state: StudyState)
    suspend fun clearProgress()
}
interface EventSink { suspend fun dispatch(event: EventEnvelope): DispatchOutcome }
