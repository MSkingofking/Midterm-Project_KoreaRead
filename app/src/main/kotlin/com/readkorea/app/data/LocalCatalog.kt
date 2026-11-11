package com.readkorea.app.data

import android.content.Context
import com.readkorea.core.usecase.LocalQuizEngine
import org.json.JSONObject

data class LocalSignContent(
    val id: String,
    val regionId: String,
    val korean: String,
    val roman: String,
    val enAnswer: String,
    val enWrong: List<String>,
    val enSummary: String,
    val jaAnswer: String,
    val jaWrong: List<String>,
    val jaSummary: String,
    val mapSearchUrl: String,
) {
    fun answer(ja: Boolean) = if (ja) jaAnswer else enAnswer
    fun summary(ja: Boolean) = if (ja) jaSummary else enSummary
    fun options(ja: Boolean): List<String> {
        val values = listOf(answer(ja)) + if (ja) jaWrong else enWrong
        return LocalQuizEngine.optionSlots(id).map(values::get)
    }
}

data class LocalRegion(val id: String, val korean: String, val english: String,
    val japanese: String, val enDescription: String, val jaDescription: String)

class LocalCatalog(context: Context) {
    val regions = listOf(
        LocalRegion("myeongdong", "명동", "Myeongdong", "明洞", "Shopping & food", "買い物とグルメ"),
        LocalRegion("hongdae", "홍대", "Hongdae", "弘大", "Youth & culture", "若者文化とグルメ"),
        LocalRegion("insadong", "인사동", "Insadong", "仁寺洞", "Arts & tradition", "伝統文化"),
        LocalRegion("seongsu", "성수", "Seongsu", "聖水", "Cafés & makers", "カフェと個性的なお店"),
    )
    val signs: List<LocalSignContent>
    private val byId: Map<String, LocalSignContent>

    init {
        val json = JSONObject(context.assets.open("local/catalog.json").bufferedReader().use { it.readText() })
        require(json.getInt("version") == 1)
        val items = json.getJSONArray("signs")
        signs = (0 until items.length()).map { index ->
            val item = items.getJSONObject(index)
            fun list(key: String): List<String> = item.getJSONArray(key).let { values ->
                (0 until values.length()).map(values::getString)
            }
            require(!item.getBoolean("addressVerified"))
            LocalSignContent(item.getString("id"), item.getString("regionId"), item.getString("korean"),
                item.getString("roman"), item.getString("enAnswer"), list("enWrong"),
                item.getString("enSummary"), item.getString("jaAnswer"), list("jaWrong"),
                item.getString("jaSummary"), item.getString("mapSearchUrl"))
        }
        require(signs.size == 25 && signs.map { it.id }.toSet().size == 25)
        require(regions.map { region -> signs.count { it.regionId == region.id } } == listOf(7, 6, 7, 5))
        require(signs.all { it.korean.isNotBlank() && it.roman.isNotBlank() && it.enAnswer.isNotBlank() &&
            it.jaAnswer.isNotBlank() && it.enSummary.isNotBlank() && it.jaSummary.isNotBlank() &&
            it.enWrong.size == 2 && it.jaWrong.size == 2 &&
            it.mapSearchUrl.startsWith("https://www.google.com/maps/search/?api=1&query=") })
        byId = signs.associateBy { it.id }
    }

    fun region(id: String) = regions.first { it.id == id }
    fun inRegion(id: String) = signs.filter { it.regionId == id }
    fun sign(id: String) = requireNotNull(byId[id]) { "Unknown Local sign: $id" }
}
