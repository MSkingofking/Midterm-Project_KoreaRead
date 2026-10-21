package com.readkorea.core.usecase

import com.readkorea.core.model.AppScreen

/** The normal launch route never forces the unreachable prototype onboarding screens. */
class LaunchApp {
    operator fun invoke(): AppScreen = AppScreen.LEARN
}
