package com.readkorea.app.ui

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.readkorea.core.model.Verdict
import com.readkorea.core.usecase.DemoWallet
import java.time.LocalDate

@Composable internal fun LearnScreen(controller: AppController, state: AppUiState, ja: Boolean, send: (UiEvent) -> Unit) {
    val catalog = controller.catalog
    val largeText = LocalDensity.current.fontScale >= 1.5f
    val recent = catalog.deck(state.prefs.lastDeck)
    val available = catalog.signs.filter { DemoWallet.canAccess(it.deckId, state.wallet) }
    val new = available.count { state.progress[it.id] == null }
    val learning = available.count { state.progress[it.id]?.verdict == Verdict.PRACTICE }
    val mastered = available.count { state.progress[it.id]?.verdict == Verdict.KNOWN }
    val due = available.count { it.deckId == recent.id && state.progress[it.id]?.nextReview?.let { d -> !d.isAfter(LocalDate.now()) } == true }
    val resume = state.study?.session?.let { it.deckId == recent.id && !it.completed && it.index > 0 } == true
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp)) {
        Spacer(Modifier.height(16.dp))
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            AssetImage("logo.png", Modifier.width(150.dp).height(68.dp), ContentScale.Fit, "Read Korea")
            Spacer(Modifier.weight(1f))
            OutlinedButton(onClick = { send(UiEvent.Navigate(Page.WALLET)) }) { Text("◉ ${state.wallet.balance}") }
        }
        Spacer(Modifier.height(10.dp))
        Text(tx(ja, "A little more Korea, understood.", "韓国の街が、少しずつ読めるように。"),
            style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = Navy)
        Text(tx(ja, "Learn the Korean you see around you.", "街で見かける韓国語を学びましょう。"), color = Muted)
        Spacer(Modifier.height(18.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(tx(ja, "TODAY", "今日"), color = Blue, fontWeight = FontWeight.Bold, fontSize = 12.sp)
            Spacer(Modifier.width(8.dp))
            Text("${if (state.prefs.lastCompletedDay == LocalDate.now().toEpochDay() && state.prefs.dailyCompletions > 0) 1 else 0}/1", color = Red, fontWeight = FontWeight.Bold)
        }
        Spacer(Modifier.height(10.dp))
        Box(Modifier.fillMaxWidth().height(225.dp).clip(RoundedCornerShape(20.dp))) {
            AssetImage("decks/${recent.id}.png", Modifier.fillMaxSize(), ContentScale.Crop, recent.enTitle)
            Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = .36f)))
            Column(Modifier.align(Alignment.BottomStart).padding(18.dp)) {
                Text(tx(ja, "UP NEXT", "次に学ぶ"), color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                Text(if (ja) recent.jaTitle else recent.enTitle, color = Color.White, fontSize = 25.sp, fontWeight = FontWeight.Bold)
                Text(tx(ja, "$due reviews · 10 signs", "復習 $due 件 · 10 枚"), color = Color.White)
            }
            Button(onClick = { send(UiEvent.StartDeck(recent.id)) }, modifier = Modifier.align(Alignment.BottomEnd).padding(16.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Blue)) { Text(if (resume) tx(ja, "Resume ▶", "続きから ▶") else tx(ja, "Start ▶", "始める ▶")) }
        }
        Spacer(Modifier.height(22.dp))
        Text(tx(ja, "Your progress", "学習の進み具合"), style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(10.dp))
        LinearProgressIndicator(progress = { if (available.isEmpty()) 0f else mastered.toFloat() / available.size },
            modifier = Modifier.fillMaxWidth().height(9.dp).clip(RoundedCornerShape(9.dp)), color = Blue, trackColor = Color(0xFFE2E9F7))
        Spacer(Modifier.height(12.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Stat(new, tx(ja, "New", "未学習"), Red)
            Stat(learning, tx(ja, "Learning", "学習中"), Blue)
            Stat(mastered, tx(ja, "Mastered", "習得"), Navy)
        }
        Spacer(Modifier.height(24.dp))
        Text(tx(ja, "Themes", "テーマ"), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(10.dp))
        catalog.decks.forEach { deck ->
            val unlocked = DemoWallet.canAccess(deck.id, state.wallet)
            val done = catalog.signs.count { it.deckId == deck.id && state.progress[it.id] != null }
            Surface(Modifier.fillMaxWidth().padding(bottom = 12.dp).clickable {
                send(if (unlocked) UiEvent.StartDeck(deck.id) else UiEvent.AskUnlock(deck.id))
            }, shape = RoundedCornerShape(18.dp), color = Color.White, shadowElevation = 2.dp) {
                Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    AssetImage("decks/${deck.id}.png", Modifier.size(if (largeText) 60.dp else 80.dp).clip(RoundedCornerShape(13.dp)), ContentScale.Crop,
                        if (ja) deck.jaTitle else deck.enTitle)
                    Spacer(Modifier.width(if (largeText) 8.dp else 13.dp))
                    Column(Modifier.weight(1f)) {
                        Text(if (ja) deck.jaTitle else deck.enTitle, fontWeight = FontWeight.Bold,
                            fontSize = if (largeText) 14.sp else 16.sp, color = Navy)
                        Text(if (ja) deck.jaDescription else deck.enDescription, fontSize = 12.sp, color = Muted)
                        Text(if (unlocked) "$done/10" else tx(ja, "10 demo credits", "デモ 10 クレジット"), fontSize = 12.sp, color = Blue)
                    }
                    Text(if (unlocked) "→" else "🔒", color = if (unlocked) Blue else Muted)
                }
            }
        }
        Spacer(Modifier.height(18.dp))
    }
}
