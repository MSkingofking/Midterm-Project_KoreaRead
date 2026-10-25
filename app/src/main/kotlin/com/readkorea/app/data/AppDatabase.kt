package com.readkorea.app.data

import androidx.room.*
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Entity(tableName = "progress") data class ProgressRow(@PrimaryKey val signId: String, val verdict: String, val nextReview: String)
@Entity(tableName = "sessions") data class SessionRow(@PrimaryKey val id: String, val deckId: String, val position: Int, val revision: Long)
@Entity(tableName = "session_items", primaryKeys = ["sessionId", "ordinal"]) data class SessionItemRow(val sessionId: String, val ordinal: Int, val signId: String)
@Entity(tableName = "choices", indices = [Index(value = ["eventId"], unique = true)], primaryKeys = ["sessionId", "ordinal"])
data class ChoiceRow(val sessionId: String, val ordinal: Int, val signId: String, val verdict: String, val beforeVerdict: String?, val beforeReview: String?, val eventId: String)
@Entity(tableName = "reveals", primaryKeys = ["sessionId", "signId"]) data class RevealRow(val sessionId: String, val signId: String)
@Entity(tableName = "wallet_ledger") data class WalletRow(@PrimaryKey val entryId: String, val delta: Int, val reason: String, val createdAt: Long)
@Entity(tableName = "entitlements") data class EntitlementRow(@PrimaryKey val deckId: String, val unlockedAt: Long)
@Entity(tableName = "content_meta") data class ContentMetaRow(@PrimaryKey val key: String, val value: String)

@Dao interface AppDao {
    @Query("SELECT * FROM progress") suspend fun progress(): List<ProgressRow>
    @Query("SELECT * FROM sessions LIMIT 1") suspend fun session(): SessionRow?
    @Query("SELECT * FROM session_items WHERE sessionId = :id ORDER BY ordinal") suspend fun items(id: String): List<SessionItemRow>
    @Query("SELECT * FROM choices WHERE sessionId = :id ORDER BY ordinal") suspend fun choices(id: String): List<ChoiceRow>
    @Query("SELECT * FROM reveals WHERE sessionId = :id") suspend fun reveals(id: String): List<RevealRow>
    @Query("SELECT * FROM wallet_ledger") suspend fun ledger(): List<WalletRow>
    @Query("SELECT * FROM entitlements") suspend fun entitlements(): List<EntitlementRow>
    @Query("SELECT value FROM content_meta WHERE `key` = 'catalog_version' LIMIT 1") suspend fun catalogVersion(): String?
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun putProgress(rows: List<ProgressRow>)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun putSession(row: SessionRow)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun putItems(rows: List<SessionItemRow>)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun putChoices(rows: List<ChoiceRow>)
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun putReveals(rows: List<RevealRow>)
    @Insert(onConflict = OnConflictStrategy.IGNORE) suspend fun putLedger(row: WalletRow): Long
    @Insert(onConflict = OnConflictStrategy.IGNORE) suspend fun putEntitlement(row: EntitlementRow): Long
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun putContentMeta(row: ContentMetaRow)
    @Query("DELETE FROM progress") suspend fun clearProgress()
    @Query("DELETE FROM sessions") suspend fun clearSession()
    @Query("DELETE FROM session_items") suspend fun clearItems()
    @Query("DELETE FROM choices") suspend fun clearChoices()
    @Query("DELETE FROM reveals") suspend fun clearReveals()
    @Transaction suspend fun clearLearning() { clearProgress(); clearSession(); clearItems(); clearChoices(); clearReveals() }
}

@Database(entities = [ProgressRow::class, SessionRow::class, SessionItemRow::class, ChoiceRow::class,
    RevealRow::class, WalletRow::class, EntitlementRow::class, ContentMetaRow::class], version = 2, exportSchema = true)
abstract class AppDatabase : RoomDatabase() {
    abstract fun dao(): AppDao
    companion object {
        val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL("CREATE TABLE IF NOT EXISTS `content_meta` (`key` TEXT NOT NULL, `value` TEXT NOT NULL, PRIMARY KEY(`key`))")
                db.execSQL("INSERT OR REPLACE INTO `content_meta` (`key`, `value`) VALUES ('catalog_version', '1')")
            }
        }
    }
}
