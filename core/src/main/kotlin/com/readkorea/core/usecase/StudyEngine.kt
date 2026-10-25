package com.readkorea.core.usecase

import com.readkorea.core.model.*
import java.time.LocalDate

class StudyEngine(private val clock: StudyClock, private val ids: IdSource) {
    fun start(deckId: String, catalog: List<Sign>, progress: Map<String, Progress>, previous: StudySession?): StudySession {
        if (previous != null && previous.deckId == deckId && !previous.completed && previous.signIds.size == 10) return previous
        val today = clock.today()
        val ordered = catalog.filter { it.deckId == deckId }.sortedWith(
            compareBy<Sign> { sign ->
                val p = progress[sign.id]
                when { p == null -> 1; !p.nextReview.isAfter(today) -> 0; else -> 2 }
            }.thenBy { sign -> progress[sign.id]?.nextReview ?: LocalDate.MAX }.thenBy { it.order }
        )
        require(ordered.size == 10) { "A deck must contain exactly 10 signs" }
        return StudySession(ids.nextId(), deckId, ordered.map(Sign::id))
    }

    fun reduce(state: StudyState, event: EventEnvelope): DispatchOutcome {
        val s = state.session
        if (event.sessionId != s.id || event.expectedRevision != s.revision ||
            (event.signId != null && event.signId != s.currentId) ||
            s.choices.any { it.eventId == event.eventId }
        ) return DispatchOutcome(state, false)
        val current = s.currentId
        val next: StudyState = when (val action = event.action) {
            StudyAction.Reveal -> if (current == null || state.answerOpen) return DispatchOutcome(state, false)
                else state.copy(session = s.copy(revealedIds = s.revealedIds + current, revision = s.revision + 1), answerOpen = true)
            StudyAction.CloseAnswer -> if (!state.answerOpen) return DispatchOutcome(state, false)
                else state.copy(session = s.copy(revision = s.revision + 1), answerOpen = false)
            is StudyAction.Advance -> {
                if (current == null) return DispatchOutcome(state, false)
                val verdict = if (action.method == AdvanceMethod.NEXT_ARROW && current !in s.revealedIds && !state.answerOpen) Verdict.KNOWN else Verdict.PRACTICE
                val previous = state.progress[current]
                val due = clock.today().plusDays(if (verdict == Verdict.KNOWN) 7 else 1)
                state.copy(
                    session = s.copy(index = s.index + 1, revision = s.revision + 1,
                        choices = s.choices + Choice(current, verdict, previous, event.eventId)),
                    progress = state.progress + (current to Progress(current, verdict, due)),
                    answerOpen = false,
                )
            }
            StudyAction.Previous, StudyAction.UndoLast -> {
                if (s.index == 0 || (action == StudyAction.UndoLast && !s.completed)) return DispatchOutcome(state, false)
                val last = s.choices.last()
                val restored = state.progress.toMutableMap().apply { if (last.before == null) remove(last.signId) else put(last.signId, last.before) }
                state.copy(session = s.copy(index = s.index - 1, revision = s.revision + 1, choices = s.choices.dropLast(1)),
                    progress = restored, answerOpen = false)
            }
        }
        return DispatchOutcome(next, true, !s.completed && next.session.completed)
    }
}
