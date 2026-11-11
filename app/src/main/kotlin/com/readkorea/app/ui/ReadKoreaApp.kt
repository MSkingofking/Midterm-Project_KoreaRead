package com.readkorea.app.ui

import android.graphics.BitmapFactory
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.readkorea.core.usecase.DemoWallet
import kotlinx.coroutines.delay

internal val Navy = Color(0xFF17223B)
internal val Blue = Color(0xFF245EEA)
internal val Red = Color(0xFFD4233F)
internal val Pale = Color(0xFFF5F7FC)
internal val Muted = Color(0xFF718096)
internal fun tx(ja: Boolean, en: String, jp: String) = if (ja) jp else en

@Composable fun ReadKoreaApp(controller: AppController) {
    val state by controller.state.collectAsState()
    val ja = controller.isJapanese(state.prefs.language)
    val send = controller::send
    MaterialTheme(colorScheme = lightColorScheme(primary = Blue, secondary = Red,
        background = Pale, surface = Color.White, onSurface = Navy)) {
        Surface(Modifier.fillMaxSize(), color = Pale) {
            when {
                state.loading || state.page == Page.SPLASH -> Splash(controller, state.loading)
                state.page == Page.LEARN -> MainScaffold(ja, Page.LEARN, send) { LearnScreen(controller, state, ja, send) }
                state.page == Page.MY_SIGNS -> MainScaffold(ja, Page.MY_SIGNS, send) { MySignsScreen(controller, state, ja, send) }
                state.page == Page.SETTINGS -> MainScaffold(ja, Page.SETTINGS, send) { SettingsScreen(state, ja, send) }
                state.page == Page.STUDY -> StudyScreen(controller, state, ja, send)
                state.page == Page.SUMMARY -> SummaryScreen(state, ja, send)
                state.page == Page.DETAIL -> DetailScreen(controller, state, ja, send)
                state.page == Page.WALLET -> WalletScreen(state, ja, send)
                state.page == Page.HELP -> HelpScreen(ja, send)
                state.page == Page.LOCAL_QUIZ -> LocalQuizScreen(controller, state, ja, send)
                state.page == Page.LOCAL_INFO -> LocalInfoScreen(controller, state, ja, send)
                state.page == Page.LOCAL_SUMMARY -> LocalSummaryScreen(controller, state, ja, send)
            }
        }
        state.unlockDeckId?.let { id ->
            val deck = controller.catalog.deck(id)
            AlertDialog(onDismissRequest = { send(UiEvent.DismissUnlock) },
                title = { Text(tx(ja, "Unlock ${deck.enTitle}?", "${deck.jaTitle}を解放しますか？")) },
                text = { Text(tx(ja, "Use 10 demo credits. No real payment is made.", "デモクレジットを10使用します。実際の支払いはありません。")) },
                confirmButton = { TextButton(onClick = { send(UiEvent.Unlock(id)) }) { Text(tx(ja, "Unlock", "解放")) } },
                dismissButton = { TextButton(onClick = { send(UiEvent.DismissUnlock) }) { Text(tx(ja, "Cancel", "キャンセル")) } })
        }
        state.message?.let { message -> AlertDialog(onDismissRequest = { send(UiEvent.ClearMessage) },
            text = { Text(message) }, confirmButton = { TextButton(onClick = { send(UiEvent.ClearMessage) }) { Text("OK") } }) }
    }
}

@Composable private fun Splash(controller: AppController, loading: Boolean) {
    LaunchedEffect(loading) { if (!loading) { delay(1050); controller.send(UiEvent.FinishSplash) } }
    Box(Modifier.fillMaxSize().background(Color.White), contentAlignment = Alignment.Center) {
        AssetImage("logo.png", Modifier.fillMaxWidth(.72f).height(300.dp), ContentScale.Fit, "Read Korea")
    }
}

@Composable internal fun MainScaffold(ja: Boolean, selected: Page, send: (UiEvent) -> Unit, content: @Composable () -> Unit) {
    val largeText = LocalDensity.current.fontScale >= 1.5f
    val navHeight = if (largeText) 90.dp else 72.dp
    Scaffold(containerColor = Pale, bottomBar = {
        Surface(shadowElevation = 12.dp, shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp), color = Color.White) {
            Row(Modifier.fillMaxWidth().navigationBarsPadding().height(navHeight), verticalAlignment = Alignment.CenterVertically) {
                listOf(Triple(Page.LEARN, "Learn", "学ぶ"), Triple(Page.MY_SIGNS, "My Signs", "マイ標識"),
                    Triple(Page.SETTINGS, "Settings", "設定")).forEach { (page, en, jp) ->
                    val active = selected == page
                    Column(Modifier.weight(1f).fillMaxHeight().clickable { send(UiEvent.Navigate(page)) }.testTag("tab_${page.name.lowercase()}"),
                        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                        Text(when (page) { Page.LEARN -> "⌂"; Page.MY_SIGNS -> "▣"; else -> "⚙" },
                            fontSize = 23.sp, color = if (active) Blue else Muted)
                        Text(tx(ja, en, jp), fontSize = if (largeText) 10.sp else 12.sp,
                            fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                            color = if (active) Blue else Muted)
                    }
                }
            }
        }
    }) { padding -> Box(Modifier.fillMaxSize().padding(padding)) { content() } }
}

@Composable internal fun AssetImage(path: String, modifier: Modifier, scale: ContentScale, description: String) {
    val context = LocalContext.current
    val bitmap = remember(path) {
        runCatching { context.assets.open(path).use { stream ->
            BitmapFactory.decodeStream(stream, null, BitmapFactory.Options().apply { inSampleSize = 2 })?.asImageBitmap()
        } }.getOrNull()
    }
    if (bitmap != null) Image(bitmap, description, modifier, contentScale = scale)
    else Box(modifier.background(Color(0xFFE5EAF4)), contentAlignment = Alignment.Center) { Text(description, color = Muted) }
}

@Composable internal fun Stat(number: Int, label: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(number.toString(), fontSize = 26.sp, fontWeight = FontWeight.Bold, color = color)
        Text(label, fontSize = 12.sp, color = Muted)
    }
}
