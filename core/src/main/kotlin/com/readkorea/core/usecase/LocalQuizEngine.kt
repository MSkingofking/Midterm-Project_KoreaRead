package com.readkorea.core.usecase

data class LocalAnswer(val displayedOption: Int, val correct: Boolean)

data class LocalQuizSession(
    val regionId: String,
    val signIds: List<String>,
    val index: Int = 0,
    val answers: Map<String, LocalAnswer> = emptyMap(),
    val completed: Boolean = false,
    val revision: Long = 0,
) {
    init {
        require(signIds.isNotEmpty() && signIds.distinct().size == signIds.size)
        require(index in signIds.indices)
        require(answers.keys.all { it in signIds })
    }
    val currentId: String get() = signIds[index]
    val correctCount: Int get() = answers.values.count { it.correct }
}

interface LocalSessionPort {
    suspend fun load(): LocalQuizSession?
    suspend fun save(session: LocalQuizSession)
    suspend fun clear()
}

/** Pure rules; UI sends an expected revision and sign ID so a stale tap cannot affect another card. */
object LocalQuizEngine {
    fun optionSlots(signId: String): List<Int> {
        val offset = ((signId.substringAfterLast('_').toIntOrNull() ?: 1) - 1).mod(3)
        return List(3) { (it + offset) % 3 }
    }

    fun start(regionId: String, signIds: List<String>, previous: LocalQuizSession?): LocalQuizSession {
        require(regionId.isNotBlank() && signIds.isNotEmpty())
        return previous?.takeIf { it.regionId == regionId && it.signIds == signIds && !it.completed }
            ?: LocalQuizSession(regionId, signIds)
    }

    fun choose(session: LocalQuizSession, expectedId: String, expectedRevision: Long,
        displayedOption: Int): LocalQuizSession {
        if (session.completed || session.currentId != expectedId || session.revision != expectedRevision ||
            displayedOption !in 0..2 || expectedId in session.answers) return session
        val correct = optionSlots(expectedId)[displayedOption] == 0
        return session.copy(answers = session.answers + (expectedId to LocalAnswer(displayedOption, correct)),
            revision = session.revision + 1)
    }

    fun next(session: LocalQuizSession, expectedId: String, expectedRevision: Long): LocalQuizSession {
        if (session.completed || session.currentId != expectedId || session.revision != expectedRevision ||
            expectedId !in session.answers) return session
        return if (session.index == session.signIds.lastIndex)
            session.copy(completed = true, revision = session.revision + 1)
        else session.copy(index = session.index + 1, revision = session.revision + 1)
    }

    fun previous(session: LocalQuizSession, expectedRevision: Long): LocalQuizSession {
        if (session.completed || session.revision != expectedRevision || session.index == 0) return session
        return session.copy(index = session.index - 1, revision = session.revision + 1)
    }
}
