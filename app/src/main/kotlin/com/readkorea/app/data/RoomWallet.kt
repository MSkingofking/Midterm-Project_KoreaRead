package com.readkorea.app.data

import androidx.room.withTransaction
import com.readkorea.core.usecase.*

class RoomWallet(private val db: AppDatabase) : WalletPort {
    private val dao = db.dao()
    override suspend fun snapshot(): Wallet = db.withTransaction {
        if (dao.ledger().isEmpty()) dao.putLedger(WalletRow("initial", 20, "initial demo credits", System.currentTimeMillis()))
        Wallet(dao.ledger().sumOf { it.delta }, dao.entitlements().map { it.deckId }.toSet())
    }
    override suspend fun unlock(deckId: String, eventId: String): UnlockResult = db.withTransaction {
        if (dao.ledger().any { it.entryId == eventId }) return@withTransaction UnlockResult.DuplicateEvent
        val current = snapshot()
        val result = DemoWallet.unlock(deckId, current)
        if (result is UnlockResult.Success) {
            val inserted = dao.putLedger(WalletRow(eventId, -DemoWallet.PRICE, "unlock:$deckId", System.currentTimeMillis()))
            check(inserted != -1L)
            dao.putEntitlement(EntitlementRow(deckId, System.currentTimeMillis()))
        }
        result
    }
    override suspend fun refill(eventId: String): Wallet = db.withTransaction {
        dao.putLedger(WalletRow(eventId, 50, "demo refill", System.currentTimeMillis()))
        snapshot()
    }
}
