package com.readkorea.core.usecase

import com.readkorea.core.model.*
import org.junit.Assert.*
import org.junit.Test
import java.time.LocalDate

class StudyEngineTest {
    private val today = LocalDate.of(2026, 10, 21)
    private val engine = StudyEngine(StudyClock { today }, IdSource { "session-1" })
    private val signs = (0..9).map { Sign("s$it", "transport", "표지$it", it) }
    private fun event(s: StudyState, action: StudyAction, id: String = "e${s.session.revision}") =
        EventEnvelope(id, s.session.id, s.session.revision, s.session.currentId, action)

    @Test fun `due then new then future and completed decks replay`() {
        val progress = mapOf(
            "s2" to Progress("s2", Verdict.PRACTICE, today.minusDays(2)),
            "s3" to Progress("s3", Verdict.KNOWN, today.plusDays(7)),
            "s1" to Progress("s1", Verdict.PRACTICE, today),
        )
        assertEquals(listOf("s2", "s1", "s0"), engine.start("transport", signs, progress, null).signIds.take(3))
        assertEquals("s3", engine.start("transport", signs, progress, null).signIds.last())
        val allKnown = signs.associate { it.id to Progress(it.id, Verdict.KNOWN, today.plusDays(7)) }
        assertEquals(10, engine.start("transport", signs, allKnown, null).signIds.size)
    }

    @Test fun `reveal and close prohibit known even after going back`() {
        var state = StudyState(engine.start("transport", signs, emptyMap(), null), emptyMap())
        state = engine.reduce(state, event(state, StudyAction.Reveal)).state
        state = engine.reduce(state, event(state, StudyAction.CloseAnswer)).state
        state = engine.reduce(state, event(state, StudyAction.Advance(AdvanceMethod.NEXT_ARROW))).state
        assertEquals(Verdict.PRACTICE, state.progress["s0"]?.verdict)
        state = engine.reduce(state, event(state, StudyAction.Previous)).state
        assertNull(state.progress["s0"])
        state = engine.reduce(state, event(state, StudyAction.Advance(AdvanceMethod.NEXT_ARROW))).state
        assertEquals(Verdict.PRACTICE, state.progress["s0"]?.verdict)
        assertEquals(today.plusDays(1), state.progress["s0"]?.nextReview)
    }

    @Test fun `first previous is inert and duplicate or stale events are ignored`() {
        var state = StudyState(engine.start("transport", signs, emptyMap(), null), emptyMap())
        assertFalse(engine.reduce(state, event(state, StudyAction.Previous)).changed)
        val advance = event(state, StudyAction.Advance(AdvanceMethod.NEXT_ARROW), "advance")
        state = engine.reduce(state, advance).state
        assertFalse(engine.reduce(state, advance).changed)
        assertEquals(1, state.session.index)
        assertEquals(Verdict.KNOWN, state.progress["s0"]?.verdict)
        assertEquals(today.plusDays(7), state.progress["s0"]?.nextReview)
    }

    @Test fun `tenth choice completes exactly once and undo restores previous progress`() {
        val prior = Progress("s9", Verdict.KNOWN, today.plusDays(2))
        var state = StudyState(engine.start("transport", signs, emptyMap(), null), mapOf("s9" to prior))
        repeat(9) { state = engine.reduce(state, event(state, StudyAction.Advance(AdvanceMethod.CARD_TAP))).state }
        val result = engine.reduce(state, event(state, StudyAction.Advance(AdvanceMethod.CARD_TAP)))
        assertTrue(result.completedNow)
        state = result.state
        assertEquals(10, state.session.index)
        assertFalse(engine.reduce(state, EventEnvelope("extra", state.session.id, state.session.revision, null, StudyAction.Advance(AdvanceMethod.CARD_TAP))).changed)
        state = engine.reduce(state, event(state, StudyAction.UndoLast)).state
        assertEquals(9, state.session.index)
        assertEquals(prior, state.progress["s9"])
    }

    @Test fun `local calendar days survive leap day and month end`() {
        val leapEngine = StudyEngine(StudyClock { LocalDate.of(2028, 2, 28) }, IdSource { "leap" })
        var state = StudyState(leapEngine.start("transport", signs, emptyMap(), null), emptyMap())
        state = leapEngine.reduce(state, event(state, StudyAction.Advance(AdvanceMethod.CARD_TAP))).state
        assertEquals(LocalDate.of(2028, 2, 29), state.progress["s0"]?.nextReview)
        state = leapEngine.reduce(state, event(state, StudyAction.Advance(AdvanceMethod.NEXT_ARROW))).state
        assertEquals(LocalDate.of(2028, 3, 6), state.progress["s1"]?.nextReview)
    }

    @Test fun `stale session card or revision cannot advance another card`() {
        var state = StudyState(engine.start("transport", signs, emptyMap(), null), emptyMap())
        val stale = event(state, StudyAction.Advance(AdvanceMethod.NEXT_ARROW), "once")
        state = engine.reduce(state, stale).state
        assertFalse(engine.reduce(state, stale).changed)
        assertFalse(engine.reduce(state, EventEnvelope("wrong", "another", state.session.revision, "s1", StudyAction.Reveal)).changed)
        assertFalse(engine.reduce(state, EventEnvelope("wrong-card", state.session.id, state.session.revision, "s0", StudyAction.Reveal)).changed)
        assertEquals(1, state.session.choices.size)
    }

    @Test fun `resumes incomplete session but restarting complete deck creates fresh session`() {
        var state = StudyState(engine.start("transport", signs, emptyMap(), null), emptyMap())
        state = engine.reduce(state, event(state, StudyAction.Reveal)).state
        val resumed = engine.start("transport", signs, state.progress, state.session)
        assertEquals(state.session, resumed)
        repeat(10) {
            state = engine.reduce(state, event(state, StudyAction.Advance(AdvanceMethod.CARD_TAP))).state
        }
        assertTrue(state.session.completed)
        assertEquals(0, engine.start("transport", signs, state.progress, state.session).index)
    }

    @Test fun `seeded mixed actions preserve session invariants`() {
        val random = java.util.Random(42)
        repeat(50) {
            var state = StudyState(engine.start("transport", signs, emptyMap(), null), emptyMap())
            repeat(100) {
                val action = when (random.nextInt(5)) {
                    0 -> StudyAction.Reveal
                    1 -> StudyAction.CloseAnswer
                    2 -> StudyAction.Previous
                    3 -> StudyAction.Advance(AdvanceMethod.NEXT_ARROW)
                    else -> StudyAction.Advance(AdvanceMethod.SWIPE_LEFT)
                }
                state = engine.reduce(state, event(state, action, "seed42-${state.session.revision}-$it")).state
                assertEquals(state.session.index, state.session.choices.size)
                assertTrue(state.session.index in 0..10)
                assertEquals(state.session.choices.size, state.session.choices.map { it.eventId }.toSet().size)
                assertTrue(state.session.choices.all { c -> c.signId !in state.session.revealedIds || c.verdict == Verdict.PRACTICE })
            }
        }
    }
}
