package com.readkorea.core.usecase

import org.junit.Assert.*
import org.junit.Test

class LocalQuizEngineTest {
    private val ids = listOf("sign_001", "sign_002", "sign_003")

    @Test fun optionOrderMatchesPrototypeAndCorrectnessIsIndependentOfLanguage() {
        assertEquals(listOf(0, 1, 2), LocalQuizEngine.optionSlots("sign_001"))
        assertEquals(listOf(1, 2, 0), LocalQuizEngine.optionSlots("sign_002"))
        assertEquals(listOf(2, 0, 1), LocalQuizEngine.optionSlots("sign_003"))
        val first = LocalQuizEngine.start("myeongdong", ids, null)
        val wrong = LocalQuizEngine.choose(first, "sign_001", 0, 1)
        assertFalse(wrong.answers.getValue("sign_001").correct)
        val second = LocalQuizEngine.next(wrong, "sign_001", wrong.revision)
        val correct = LocalQuizEngine.choose(second, "sign_002", second.revision, 2)
        assertTrue(correct.answers.getValue("sign_002").correct)
    }

    @Test fun unansweredAndStaleEventsCannotAdvanceOrOverwriteAnswer() {
        val first = LocalQuizEngine.start("myeongdong", ids, null)
        assertEquals(first, LocalQuizEngine.next(first, "sign_001", first.revision))
        assertEquals(first, LocalQuizEngine.choose(first, "sign_002", first.revision, 0))
        val answered = LocalQuizEngine.choose(first, "sign_001", first.revision, 1)
        assertEquals(answered, LocalQuizEngine.choose(answered, "sign_001", first.revision, 0))
        assertEquals(answered, LocalQuizEngine.next(answered, "sign_001", first.revision))
        assertEquals(answered, LocalQuizEngine.next(answered, "sign_002", answered.revision))
        assertEquals(1, LocalQuizEngine.next(answered, "sign_001", answered.revision).index)
    }

    @Test fun previousKeepsAnswerAndCompletionRestartsOnlyAfterFinish() {
        var session = LocalQuizEngine.start("hongdae", ids, null)
        assertEquals(session, LocalQuizEngine.previous(session, session.revision))
        ids.forEachIndexed { index, id ->
            session = LocalQuizEngine.choose(session, id, session.revision, 0)
            session = LocalQuizEngine.next(session, id, session.revision)
            if (index < ids.lastIndex) assertFalse(session.completed)
        }
        assertTrue(session.completed)
        assertEquals(3, session.answers.size)
        assertEquals(0, LocalQuizEngine.start("hongdae", ids, session).answers.size)
        val paused = LocalQuizEngine.start("hongdae", ids, null)
        assertEquals(paused, LocalQuizEngine.start("hongdae", ids, paused))
        assertEquals(0, LocalQuizEngine.start("insadong", ids, paused).index)
    }

    @Test fun previousAnsweredQuestionCanShowInformationWithoutChangingScore() {
        var session = LocalQuizEngine.start("myeongdong", ids, null)
        session = LocalQuizEngine.choose(session, ids[0], session.revision, 1)
        session = LocalQuizEngine.next(session, ids[0], session.revision)
        session = LocalQuizEngine.previous(session, session.revision)
        assertEquals(0, session.index)
        assertFalse(session.answers.getValue(ids[0]).correct)
        assertEquals(session, LocalQuizEngine.choose(session, ids[0], session.revision, 0))
    }
}
