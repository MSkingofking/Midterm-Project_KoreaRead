package com.readkorea.app.data

import android.content.Context
import com.readkorea.core.model.Sign
import org.json.JSONObject

data class DeckContent(val id: String, val enTitle: String, val jaTitle: String, val enDescription: String,
    val jaDescription: String, val price: Int)
data class SignContent(val id: String, val deckId: String, val korean: String, val order: Int,
    val enMeaning: String, val jaMeaning: String, val enTip: String, val jaTip: String,
    val enReading: String, val jaReading: String, val enAlt: String, val jaAlt: String,
    val enAliases: List<String>, val jaAliases: List<String>) {
    fun meaning(ja: Boolean) = if (ja) jaMeaning else enMeaning
    fun tip(ja: Boolean) = if (ja) jaTip else enTip
    fun reading(ja: Boolean) = if (ja) jaReading else enReading
    fun alt(ja: Boolean) = if (ja) jaAlt else enAlt
    fun aliases(ja: Boolean) = if (ja) jaAliases else enAliases
    fun sign() = Sign(id, deckId, korean, order)
}
class Catalog(context: Context) {
    val decks: List<DeckContent>
    val signs: List<SignContent>
    init {
        val json = JSONObject(context.assets.open("catalog.json").bufferedReader().use { it.readText() })
        val ds = json.getJSONArray("decks")
        decks = (0 until ds.length()).map { index -> ds.getJSONObject(index).let {
            DeckContent(it.getString("id"), it.getString("title"), it.getString("jaTitle"),
                it.getString("description"), it.getString("jaDescription"), it.getInt("price"))
        } }
        val ss = json.getJSONArray("signs")
        signs = (0 until ss.length()).map { index -> ss.getJSONObject(index).let {
            fun strings(key: String) = it.getJSONArray(key).let { array -> (0 until array.length()).map(array::getString) }
            SignContent(it.getString("id"), it.getString("deck"), it.getString("korean"), it.getInt("order"),
                it.getString("enMeaning"), it.getString("jaMeaning"), it.getString("enTip"), it.getString("jaTip"),
                it.getString("enReading"), it.getString("jaReading"), it.getString("enAlt"), it.getString("jaAlt"),
                strings("enAliases"), strings("jaAliases"))
        } }
        require(decks.size == 6 && signs.size == 60 && signs.map { it.id }.toSet().size == 60)
        require(decks.all { d -> signs.count { it.deckId == d.id } == 10 })
    }
    fun deck(id: String) = decks.first { it.id == id }
    fun sign(id: String) = signs.first { it.id == id }
}
