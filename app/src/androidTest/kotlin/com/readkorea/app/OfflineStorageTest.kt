package com.readkorea.app

import androidx.room.Room
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.readkorea.app.data.*
import com.readkorea.core.model.*
import com.readkorea.core.usecase.UnlockResult
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.time.LocalDate

@RunWith(AndroidJUnit4::class)
class OfflineStorageTest {
    private fun database() = Room.inMemoryDatabaseBuilder(
        InstrumentationRegistry.getInstrumentation().targetContext, AppDatabase::class.java).build()

    @Test fun walletUnlockIsPersistentAndIdempotent() = runBlocking {
        val db = database()
        try {
            val wallet = RoomWallet(db)
            assertEquals(20, wallet.snapshot().balance)
            assertTrue(wallet.unlock("food", "event-1") is UnlockResult.Success)
            assertEquals(10, wallet.snapshot().balance)
            assertEquals(UnlockResult.AlreadyUnlocked, wallet.unlock("food", "event-2"))
            assertEquals(10, wallet.snapshot().balance)
            assertTrue("food" in RoomWallet(db).snapshot().unlocked)
            wallet.refill("event-3")
            wallet.refill("event-3")
            assertEquals(60, wallet.snapshot().balance)
            assertEquals(UnlockResult.DuplicateEvent, wallet.unlock("health", "event-3"))
            assertFalse("health" in wallet.snapshot().unlocked)
        } finally { db.close() }
    }

    @Test fun studyChoiceAndRevealRestoreTogetherAndResetLeavesWallet() = runBlocking {
        val db = database()
        try {
            val wallet = RoomWallet(db)
            wallet.unlock("food", "unlock-food")
            val store = RoomStudyStore(db)
            val ids = (0..9).map { "s$it" }
            val progress = Progress("s0", Verdict.PRACTICE, LocalDate.of(2026, 10, 22))
            val session = StudySession("session", "transport", ids, 1, 3, setOf("s0"),
                listOf(Choice("s0", Verdict.PRACTICE, null, "choice-1")))
            store.save(StudyState(session, mapOf("s0" to progress)))
            assertEquals(progress, RoomStudyStore(db).loadProgress()["s0"])
            assertEquals(session, RoomStudyStore(db).loadSession())
            store.clearProgress()
            assertTrue(store.loadProgress().isEmpty())
            assertNull(store.loadSession())
            assertEquals(10, wallet.snapshot().balance)
            assertTrue("food" in wallet.snapshot().unlocked)
        } finally { db.close() }
    }
}
