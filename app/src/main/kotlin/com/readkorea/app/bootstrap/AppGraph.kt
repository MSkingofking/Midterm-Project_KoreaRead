package com.readkorea.app.bootstrap

import com.readkorea.core.usecase.LaunchApp

/** Composition root; later adapters are constructor-injected here, never looked up by UI. */
class AppGraph(val launchApp: LaunchApp)
