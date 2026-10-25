package com.readkorea.app

import android.database.sqlite.SQLiteDatabase
import androidx.room.Room
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.readkorea.app.data.AppDatabase
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.json.JSONArray
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class DatabaseMigrationTest {
    @Test fun versionOneToTwoPreservesLearningAndEntitlements() = runBlocking {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val name = "migration-test.db"
        context.deleteDatabase(name)
        val schema = JSONObject(InstrumentationRegistry.getInstrumentation().context.assets.open("com.readkorea.app.data.AppDatabase/1.json")
            .bufferedReader().use { it.readText() }).getJSONObject("database")
        val old = SQLiteDatabase.openOrCreateDatabase(context.getDatabasePath(name), null)
        try {
            val entities = schema.getJSONArray("entities")
            for (i in 0 until entities.length()) {
                val entity = entities.getJSONObject(i)
                val table = entity.getString("tableName")
                old.execSQL(entity.getString("createSql").replace("\${TABLE_NAME}", table))
                val indexes = entity.optJSONArray("indices") ?: JSONArray()
                for (j in 0 until indexes.length()) old.execSQL(indexes.getJSONObject(j).getString("createSql").replace("\${TABLE_NAME}", table))
            }
            old.execSQL("INSERT INTO progress (signId, verdict, nextReview) VALUES ('subway', 'KNOWN', '2026-10-28')")
            old.execSQL("INSERT INTO wallet_ledger (entryId, delta, reason, createdAt) VALUES ('initial', 20, 'initial', 1)")
            old.execSQL("INSERT INTO entitlements (deckId, unlockedAt) VALUES ('food', 1)")
            old.version = 1
        } finally { old.close() }
        val db = Room.databaseBuilder(context, AppDatabase::class.java, name)
            .addMigrations(AppDatabase.MIGRATION_1_2).build()
        try {
            assertEquals("KNOWN", db.dao().progress().single().verdict)
            assertEquals(20, db.dao().ledger().single().delta)
            assertEquals("food", db.dao().entitlements().single().deckId)
            assertEquals("1", db.dao().catalogVersion())
        } finally { db.close(); context.deleteDatabase(name) }
    }
}
