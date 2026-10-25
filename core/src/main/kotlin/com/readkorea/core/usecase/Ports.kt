package com.readkorea.core.usecase

interface WalletPort {
    suspend fun snapshot(): Wallet
    suspend fun unlock(deckId: String, eventId: String): UnlockResult
    suspend fun refill(eventId: String): Wallet
}

interface AudioPort {
    fun playPronunciation(signId: String, voice: String): Boolean
    fun playResult()
    fun stop()
    fun release()
}
