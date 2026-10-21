package com.readkorea.core.usecase

import com.readkorea.core.model.AppScreen
import org.junit.Assert.assertEquals
import org.junit.Test

class LaunchAppTest {
    @Test
    fun `launch opens Learn rather than onboarding`() {
        assertEquals(AppScreen.LEARN, LaunchApp().invoke())
    }
}
