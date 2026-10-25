package com.readkorea.app.data

import androidx.room.withTransaction
import com.readkorea.core.model.*
import java.time.LocalDate

class RoomStudyStore(private val db: AppDatabase) : StudyStore {
    private val dao = db.dao()
    override suspend fun loadProgress() = dao.progress().associate { it.signId to Progress(it.signId, Verdict.valueOf(it.verdict), LocalDate.parse(it.nextReview)) }
    override suspend fun loadSession(): StudySession? {
        val row = dao.session() ?: return null
        val choices = dao.choices(row.id).map {
            Choice(it.signId, Verdict.valueOf(it.verdict),
                it.beforeVerdict?.let { verdict -> Progress(it.signId, Verdict.valueOf(verdict), LocalDate.parse(requireNotNull(it.beforeReview))) }, it.eventId)
        }
        return StudySession(row.id, row.deckId, dao.items(row.id).map { it.signId }, row.position, row.revision,
            dao.reveals(row.id).map { it.signId }.toSet(), choices)
    }
    override suspend fun save(state: StudyState) = db.withTransaction {
        dao.clearProgress(); dao.clearSession(); dao.clearItems(); dao.clearChoices(); dao.clearReveals()
        dao.putProgress(state.progress.values.map { ProgressRow(it.signId, it.verdict.name, it.nextReview.toString()) })
        val s = state.session
        dao.putSession(SessionRow(s.id, s.deckId, s.index, s.revision))
        dao.putItems(s.signIds.mapIndexed { i, id -> SessionItemRow(s.id, i, id) })
        dao.putChoices(s.choices.mapIndexed { i, c -> ChoiceRow(s.id, i, c.signId, c.verdict.name,
            c.before?.verdict?.name, c.before?.nextReview?.toString(), c.eventId) })
        dao.putReveals(s.revealedIds.map { RevealRow(s.id, it) })
        dao.putContentMeta(ContentMetaRow("catalog_version", "1"))
    }
    override suspend fun clearProgress() = db.withTransaction { dao.clearLearning() }
}
