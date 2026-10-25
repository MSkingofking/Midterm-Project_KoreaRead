package com.readkorea.core.usecase

data class Wallet(val balance: Int = 20, val unlocked: Set<String> = emptySet())
sealed interface UnlockResult {
    data class Success(val wallet: Wallet) : UnlockResult
    data object Insufficient : UnlockResult
    data object AlreadyUnlocked : UnlockResult
    data object InvalidDeck : UnlockResult
    data object DuplicateEvent : UnlockResult
}
object DemoWallet {
    const val PRICE = 10
    private val paidDeckIds = setOf("food", "shopping", "facilities", "health", "notices")
    fun canAccess(deckId: String, wallet: Wallet) = deckId == "transport" || (deckId in paidDeckIds && deckId in wallet.unlocked)
    fun unlock(deckId: String, wallet: Wallet): UnlockResult = when {
        deckId != "transport" && deckId !in paidDeckIds -> UnlockResult.InvalidDeck
        canAccess(deckId, wallet) -> UnlockResult.AlreadyUnlocked
        wallet.balance < PRICE -> UnlockResult.Insufficient
        else -> UnlockResult.Success(wallet.copy(balance = wallet.balance - PRICE, unlocked = wallet.unlocked + deckId))
    }
    fun refill(wallet: Wallet) = wallet.copy(balance = wallet.balance + 50)
}
