package com.readkorea.core.usecase

import com.readkorea.core.model.Verdict
import org.junit.Assert.assertEquals
import org.junit.Test

class SearchSignsTest {
    private val records = listOf(
        SearchRecord("subway", "transport", "지하철", "Subway", listOf("Metro"), null),
        SearchRecord("cafe", "food", "카페", "カフェ", listOf("ｶﾌｪ"), Verdict.PRACTICE),
        SearchRecord("hospital", "health", "병원", "病院", emptyList(), Verdict.KNOWN),
    )
    @Test fun `locked content never enters search or filter results`() {
        assertEquals(listOf("subway"), SearchSigns.find(records, Wallet(), "", SearchFilter.ALL))
        assertEquals(emptyList<String>(), SearchSigns.find(records, Wallet(), "病院", SearchFilter.ALL))
        assertEquals(listOf("subway", "cafe"), SearchSigns.find(records, Wallet(unlocked = setOf("food")), "", SearchFilter.ALL))
        assertEquals(listOf("cafe"), SearchSigns.find(records, Wallet(unlocked = setOf("food")), "", SearchFilter.LEARNING))
    }
    @Test fun `english case and japanese character width are normalized`() {
        val wallet = Wallet(unlocked = setOf("food"))
        assertEquals(listOf("subway"), SearchSigns.find(records, wallet, "METRO", SearchFilter.ALL))
        assertEquals(listOf("cafe"), SearchSigns.find(records, wallet, "カフェ", SearchFilter.ALL))
        assertEquals(listOf("cafe"), SearchSigns.find(records, wallet, "ｶﾌｪ", SearchFilter.ALL))
    }
}
