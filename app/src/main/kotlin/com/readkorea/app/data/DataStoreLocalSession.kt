package com.readkorea.app.data

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.readkorea.core.usecase.LocalAnswer
import com.readkorea.core.usecase.LocalQuizSession
import com.readkorea.core.usecase.LocalSessionPort
import kotlinx.coroutines.flow.first
import org.json.JSONArray
import org.json.JSONObject

private val Context.localDataStore by preferencesDataStore("read_korea_local")

class DataStoreLocalSession(private val context: Context) : LocalSessionPort {
    private val key = stringPreferencesKey("session_v1")

    override suspend fun load(): LocalQuizSession? {
        val stored = context.localDataStore.data.first()[key] ?: return null
        return runCatching {
            val json = JSONObject(stored)
            val ids = json.getJSONArray("signIds").let { array -> (0 until array.length()).map(array::getString) }
            val answers = json.getJSONObject("answers").let { objectValue ->
                objectValue.keys().asSequence().associateWith { id ->
                    objectValue.getJSONObject(id).let { LocalAnswer(it.getInt("displayedOption"), it.getBoolean("correct")) }
                }
            }
            LocalQuizSession(json.getString("regionId"), ids, json.getInt("index"), answers,
                json.getBoolean("completed"), json.getLong("revision"))
        }.getOrNull()
    }

    override suspend fun save(session: LocalQuizSession) {
        val answers = JSONObject()
        session.answers.forEach { (id, answer) -> answers.put(id,
            JSONObject().put("displayedOption", answer.displayedOption).put("correct", answer.correct)) }
        val json = JSONObject().put("regionId", session.regionId).put("signIds", JSONArray(session.signIds))
            .put("index", session.index).put("answers", answers).put("completed", session.completed)
            .put("revision", session.revision)
        context.localDataStore.edit { it[key] = json.toString() }
    }

    override suspend fun clear() { context.localDataStore.edit { it.remove(key) } }
}
