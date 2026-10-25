package com.readkorea.core.usecase

import org.junit.Assert.*
import org.junit.Test

class DemoWalletTest {
    @Test fun `transport free and paid decks cost ten once`() {
        val initial = Wallet()
        assertTrue(DemoWallet.canAccess("transport", initial))
        assertFalse(DemoWallet.canAccess("food", initial))
        val unlocked = (DemoWallet.unlock("food", initial) as UnlockResult.Success).wallet
        assertEquals(10, unlocked.balance)
        assertTrue(DemoWallet.canAccess("food", unlocked))
        assertEquals(UnlockResult.AlreadyUnlocked, DemoWallet.unlock("food", unlocked))
        assertEquals(60, DemoWallet.refill(unlocked).balance)
    }

    @Test fun `insufficient balance does not grant access`() {
        assertEquals(UnlockResult.Insufficient, DemoWallet.unlock("health", Wallet(0)))
        assertEquals(UnlockResult.InvalidDeck, DemoWallet.unlock("unknown", Wallet()))
        assertFalse(DemoWallet.canAccess("unknown", Wallet(unlocked = setOf("unknown"))))
    }
}
