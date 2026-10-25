package com.readkorea.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.readkorea.core.model.Verdict
import com.readkorea.core.usecase.DemoWallet
import com.readkorea.core.usecase.SearchRecord
import com.readkorea.core.usecase.SearchFilter
import com.readkorea.core.usecase.SearchSigns

@Composable internal fun MySignsScreen(controller: AppController, state: AppUiState, ja: Boolean, send: (UiEvent) -> Unit) {
    var help by remember { mutableStateOf<String?>(null) }
    val available = controller.catalog.signs.filter { DemoWallet.canAccess(it.deckId, state.wallet) }
    val resultIds = SearchSigns.find(controller.catalog.signs.map { sign ->
        SearchRecord(sign.id, sign.deckId, sign.korean, sign.meaning(ja), sign.aliases(ja), state.progress[sign.id]?.verdict)
    }, state.wallet, state.search, SearchFilter.valueOf(state.filter.name)).toSet()
    val filtered = available.filter { it.id in resultIds }
    Column(Modifier.fillMaxSize().padding(horizontal = 18.dp)) {
        Spacer(Modifier.height(20.dp))
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text(tx(ja, "My Signs", "マイ標識"), Modifier.weight(1f), style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold, color = Navy)
            TextButton(onClick = { help = tx(ja, "Search by Korean text or its meaning. Only free and unlocked signs appear.",
                "韓国語の文字や意味で検索できます。無料・解放済みの標識のみ表示します。") }) { Text("⌕", fontSize = 23.sp) }
            TextButton(onClick = { help = tx(ja, "New signs have an open circle. Learning signs have a half circle. Mastered signs have a check mark.",
                "未学習は白丸、学習中は半円、習得はチェックで表示します。") }) { Text("⋯", fontSize = 23.sp) }
        }
        Spacer(Modifier.height(15.dp))
        OutlinedTextField(value = state.search, onValueChange = { send(UiEvent.Search(it)) },
            label = { Text(tx(ja, "Search signs", "標識を検索")) }, singleLine = true, modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp))
        Spacer(Modifier.height(12.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            listOf(Triple(SignFilter.ALL, tx(ja, "All", "すべて"), available.size),
                Triple(SignFilter.LEARNING, tx(ja, "Learning", "学習中"), available.count { state.progress[it.id]?.verdict == Verdict.PRACTICE }),
                Triple(SignFilter.MASTERED, tx(ja, "Mastered", "習得"), available.count { state.progress[it.id]?.verdict == Verdict.KNOWN })).forEach { (filter, label, count) ->
                val selected = state.filter == filter
                Surface(Modifier.weight(1f).clickable { send(UiEvent.Filter(filter)) }, shape = RoundedCornerShape(24.dp),
                    color = if (selected) Color.White else Pale, border = if (selected) BorderStroke(1.dp, Blue) else null) {
                    Text("$label $count", Modifier.padding(vertical = 10.dp), textAlign = TextAlign.Center, fontSize = 12.sp,
                        color = if (selected) Blue else Navy, fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal)
                }
            }
        }
        Spacer(Modifier.height(14.dp))
        LazyColumn(verticalArrangement = Arrangement.spacedBy(9.dp)) {
            items(filtered, key = { it.id }) { sign ->
                Surface(Modifier.fillMaxWidth().clickable { send(UiEvent.OpenDetail(sign.id)) },
                    shape = RoundedCornerShape(17.dp), color = Color.White) {
                    Row(Modifier.padding(11.dp), verticalAlignment = Alignment.CenterVertically) {
                        AssetImage("signs/${sign.id}.png", Modifier.size(70.dp).clip(RoundedCornerShape(12.dp)), ContentScale.Crop, sign.alt(ja))
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(sign.korean, fontWeight = FontWeight.Bold, fontSize = 20.sp, color = Navy)
                            Text(sign.meaning(ja), color = Muted, fontSize = 13.sp)
                        }
                        Text(when (state.progress[sign.id]?.verdict) { Verdict.PRACTICE -> "◐"; Verdict.KNOWN -> "✓"; null -> "○" }, color = Blue)
                    }
                }
            }
            item { Spacer(Modifier.height(18.dp)) }
        }
    }
    help?.let { content -> AlertDialog(onDismissRequest = { help = null }, text = { Text(content) },
        confirmButton = { TextButton(onClick = { help = null }) { Text("OK") } }) }
}

@Composable internal fun DetailScreen(controller: AppController, state: AppUiState, ja: Boolean, send: (UiEvent) -> Unit) {
    val sign = state.detailSignId?.let(controller.catalog::sign) ?: return
    BackHandler { send(UiEvent.Navigate(Page.MY_SIGNS)) }
    Column(Modifier.fillMaxSize().background(Color.White).statusBarsPadding().navigationBarsPadding()) {
        TextButton(onClick = { send(UiEvent.Navigate(Page.MY_SIGNS)) }) { Text(tx(ja, "‹ My Signs", "‹ マイ標識")) }
        AssetImage("signs/${sign.id}.png", Modifier.fillMaxWidth().height(280.dp), ContentScale.Crop, sign.alt(ja))
        Spacer(Modifier.height(20.dp))
        AnswerContent(sign, ja, state.prefs, onAudio = { controller.playSignAudio(sign.id) })
    }
}
