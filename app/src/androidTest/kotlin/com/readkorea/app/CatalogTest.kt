package com.readkorea.app

import android.graphics.BitmapFactory
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.readkorea.app.data.Catalog
import com.readkorea.app.data.LocalCatalog
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class CatalogTest {
    @Test fun homeLogoHasTransparentBackground() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val logo = context.assets.open("home-logo.png").use { BitmapFactory.decodeStream(it) }
        assertNotNull(logo)
        assertEquals(0, (logo.getPixel(0, 0) ushr 24) and 0xff)
        assertTrue(((logo.getPixel(logo.width / 2, logo.height / 2) ushr 24) and 0xff) > 200)
        logo.recycle()
    }

    @Test fun allOfflineSignsHaveBothLanguagesAndBothVoices() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val catalog = Catalog(context)
        assertEquals(6, catalog.decks.size)
        assertEquals(60, catalog.signs.size)
        assertEquals(10, catalog.signs.count { it.deckId == "transport" })
        catalog.signs.forEach { sign ->
            assertTrue(sign.enMeaning.isNotBlank())
            assertTrue(sign.jaMeaning.isNotBlank())
            assertTrue(sign.enTip.isNotBlank())
            assertTrue(sign.jaTip.isNotBlank())
            assertTrue(sign.enAlt.isNotBlank())
            assertTrue(sign.jaAlt.isNotBlank())
            listOf("signs/${sign.id}.png", "audio/female/${sign.id}.mp3", "audio/male/${sign.id}.mp3")
                .forEach { path -> context.assets.open(path).use { assertTrue(it.read() != -1) } }
        }
        assertTrue(catalog.sign("closed").jaMeaning.contains("休業"))
        assertTrue(catalog.sign("takeout").jaTip.contains("持ち帰り"))
        assertTrue(catalog.sign("clinic").jaMeaning.contains("診療所"))
        assertTrue(catalog.sign("transfer").jaTip.contains("乗り換え"))
    }

    @Test fun localQuizzesHaveRealPhotosBothLanguagesAndTypecastVoices() {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val catalog = LocalCatalog(context)
        assertEquals(25, catalog.signs.size)
        assertEquals(listOf(7, 6, 7, 5), catalog.regions.map { catalog.inRegion(it.id).size })
        catalog.signs.forEach { sign ->
            assertTrue(sign.enAnswer.isNotBlank() && sign.jaAnswer.isNotBlank())
            assertTrue(sign.enSummary.isNotBlank() && sign.jaSummary.isNotBlank())
            assertEquals(3, sign.options(false).size)
            assertEquals(3, sign.options(true).size)
            assertTrue(sign.options(false).contains(sign.enAnswer))
            assertTrue(sign.options(true).contains(sign.jaAnswer))
            assertTrue(sign.mapSearchUrl.startsWith("https://www.google.com/maps/search/?api=1&query="))
            assertFalse(sign.mapSearchUrl.contains("naver", ignoreCase = true))
            listOf("local/${sign.id}.png", "audio/local/male/${sign.id}.mp3",
                "audio/local/female/${sign.id}.mp3").forEach { file ->
                context.assets.open(file).use { assertTrue(it.read() != -1) }
            }
        }
    }
}
