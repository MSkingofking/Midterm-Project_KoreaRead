package com.readkorea.app.data

import android.content.Context
import android.content.res.Resources
import android.os.Build
import android.app.LocaleManager
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.first

private val Context.dataStore by preferencesDataStore("read_korea_settings")

data class Preferences(val voice: String = "female", val autoPlay: Boolean = true,
    val readingAid: Boolean = true, val haptics: Boolean = true, val keepProgress: Boolean = true,
    val lastDeck: String = "transport", val language: String = "system", val lastCompletedDay: Long = 0,
    val dailyCompletions: Int = 0)

interface PreferencesPort {
    suspend fun load(): Preferences
    suspend fun save(p: Preferences)
    fun isJapanese(choice: String): Boolean
}

class AppPreferences(private val context: Context) : PreferencesPort {
    private val voice = stringPreferencesKey("voice")
    private val auto = booleanPreferencesKey("auto")
    private val reading = booleanPreferencesKey("reading")
    private val haptic = booleanPreferencesKey("haptic")
    private val keep = booleanPreferencesKey("keep")
    private val last = stringPreferencesKey("last_deck")
    private val storedLanguage = stringPreferencesKey("locale_pre33")
    private val completedDay = longPreferencesKey("last_completed_day")
    private val completions = intPreferencesKey("daily_completions")

    override suspend fun load(): Preferences {
        val data = context.dataStore.data.first()
        val language = data[storedLanguage] ?: if (Build.VERSION.SDK_INT >= 33) {
            val tags = context.getSystemService(LocaleManager::class.java).applicationLocales.toLanguageTags()
            if (tags.isEmpty()) "system" else tags.substringBefore('-')
        } else "system"
        return Preferences(data[voice] ?: "female", data[auto] ?: true, data[reading] ?: true,
            data[haptic] ?: true, data[keep] ?: true, data[last] ?: "transport", language,
            data[completedDay] ?: 0, data[completions] ?: 0)
    }
    override fun isJapanese(choice: String): Boolean = when (choice) {
        "ja" -> true
        "en" -> false
        else -> Resources.getSystem().configuration.locales[0].language == "ja"
    }
    override suspend fun save(p: Preferences) {
        context.dataStore.edit {
            it[voice] = p.voice; it[auto] = p.autoPlay; it[reading] = p.readingAid
            it[haptic] = p.haptics; it[keep] = p.keepProgress; it[last] = p.lastDeck
            it[storedLanguage] = p.language
            it[completedDay] = if (p.keepProgress) p.lastCompletedDay else 0
            it[completions] = if (p.keepProgress) p.dailyCompletions else 0
        }
    }
}
