package com.readkorea.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable internal fun WalletScreen(state: AppUiState, ja: Boolean, send: (UiEvent) -> Unit) {
    BackHandler { send(UiEvent.Navigate(Page.LEARN)) }
    Column(Modifier.fillMaxSize().background(Pale).statusBarsPadding().navigationBarsPadding()
        .verticalScroll(rememberScrollState()).padding(22.dp)) {
        TextButton(onClick = { send(UiEvent.Navigate(Page.LEARN)) }) { Text("‹ ${tx(ja, "Back", "戻る")}") }
        Spacer(Modifier.height(28.dp))
        Text(tx(ja, "Demo credits", "デモクレジット"), style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
        Text(state.wallet.balance.toString(), fontSize = 64.sp, color = Blue, fontWeight = FontWeight.Bold)
        Text(tx(ja, "For this demo only. No charge or real purchase.", "このデモ専用です。請求や実際の購入はありません。"), color = Muted)
        Spacer(Modifier.height(24.dp))
        Button(onClick = { send(UiEvent.Refill) }, Modifier.fillMaxWidth(), colors = ButtonDefaults.buttonColors(containerColor = Blue)) {
            Text(tx(ja, "Add 50 demo credits", "デモクレジットを50追加"))
        }
        Spacer(Modifier.height(12.dp))
        Text(tx(ja, "Each paid theme costs 10 demo credits. Unlocked themes stay available.",
            "有料テーマの解放には各10クレジットが必要です。解放後はいつでも学べます。"))
    }
}

@Composable internal fun SettingsScreen(state: AppUiState, ja: Boolean, send: (UiEvent) -> Unit) {
    val p = state.prefs
    var resetConfirm by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp)) {
        Spacer(Modifier.height(20.dp))
        Text(tx(ja, "Settings", "設定"), style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(20.dp))
        SectionLabel(tx(ja, "LEARNING", "学習"))
        SettingLabel(tx(ja, "Language", "表示言語"))
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            listOf("system" to tx(ja, "System", "端末設定"), "en" to "English", "ja" to "日本語").forEach { (tag, label) ->
                FilterChip(selected = p.language == tag, onClick = { send(UiEvent.SetPreferences(p.copy(language = tag))) }, label = { Text(label) })
            }
        }
        SettingLabel(tx(ja, "Korean voice", "韓国語の声"))
        Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = p.voice == "female", onClick = { send(UiEvent.SetPreferences(p.copy(voice = "female"))) }, label = { Text(tx(ja, "Female", "女性")) })
            FilterChip(selected = p.voice == "male", onClick = { send(UiEvent.SetPreferences(p.copy(voice = "male"))) }, label = { Text(tx(ja, "Male", "男性")) })
            TextButton(onClick = { send(UiEvent.PreviewVoice) }) { Text(tx(ja, "▶ Preview", "▶ 試聴")) }
        }
        SwitchSetting(tx(ja, "Auto-play pronunciation", "発音を自動再生"), p.autoPlay) { send(UiEvent.SetPreferences(p.copy(autoPlay = it))) }
        SwitchSetting(tx(ja, "Show pronunciation guide", "読み方を表示"), p.readingAid) { send(UiEvent.SetPreferences(p.copy(readingAid = it))) }
        SwitchSetting(tx(ja, "Haptics", "振動フィードバック"), p.haptics) { send(UiEvent.SetPreferences(p.copy(haptics = it))) }
        SwitchSetting(tx(ja, "Keep learning progress", "学習記録を保存"), p.keepProgress) { send(UiEvent.SetPreferences(p.copy(keepProgress = it))) }
        Text(tx(ja, "Turning this off deletes saved learning progress. New progress stays only until the app closes.",
            "オフにすると保存済みの学習記録が消えます。その後の記録はアプリを閉じるまでだけ残ります。"), color = Muted, fontSize = 12.sp)
        Spacer(Modifier.height(18.dp))
        SectionLabel(tx(ja, "CONTENT & ACCOUNT", "コンテンツ・アカウント"))
        SettingsAction(tx(ja, "View content", "教材を見る")) { send(UiEvent.Navigate(Page.MY_SIGNS)) }
        SettingsAction(tx(ja, "Demo credits · ${state.wallet.balance}", "デモクレジット · ${state.wallet.balance}")) { send(UiEvent.Navigate(Page.WALLET)) }
        SettingsAction(tx(ja, "Help", "使い方")) { send(UiEvent.Navigate(Page.HELP)) }
        SettingsAction(tx(ja, "Reset learning progress", "学習記録をリセット"), Red) { resetConfirm = true }
        Spacer(Modifier.height(18.dp))
        SectionLabel(tx(ja, "ABOUT", "アプリ情報"))
        Text("Read Korea", fontWeight = FontWeight.Bold)
        Text(tx(ja, "Learn Korean from real-world signs.", "街の看板から韓国語を学ぶアプリです。"), color = Muted)
        Spacer(Modifier.height(8.dp))
        Text("App Version · Demo", color = Muted)
        Spacer(Modifier.height(24.dp))
    }
    if (resetConfirm) AlertDialog(onDismissRequest = { resetConfirm = false },
        title = { Text(tx(ja, "Reset progress?", "学習記録を消しますか？")) },
        text = { Text(tx(ja, "Card progress and the current session will be removed. Demo credits and unlocked themes stay.",
            "カードの学習記録と現在のセッションを消します。クレジットと解放済みテーマは残ります。")) },
        confirmButton = { TextButton(onClick = { resetConfirm = false; send(UiEvent.ResetProgress) }) { Text(tx(ja, "Reset", "消去"), color = Red) } },
        dismissButton = { TextButton(onClick = { resetConfirm = false }) { Text(tx(ja, "Cancel", "キャンセル")) } })
}

@Composable internal fun HelpScreen(ja: Boolean, send: (UiEvent) -> Unit) {
    BackHandler { send(UiEvent.Navigate(Page.SETTINGS)) }
    Column(Modifier.fillMaxSize().background(Color.White).statusBarsPadding()
        .verticalScroll(rememberScrollState()).padding(24.dp)) {
        TextButton(onClick = { send(UiEvent.Navigate(Page.SETTINGS)) }) { Text("‹ ${tx(ja, "Settings", "設定")}") }
        Text(tx(ja, "How to learn", "学び方"), style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(20.dp))
        Text(tx(ja, "Look at each sign. Tap the answer button to see its meaning, then move on to review it tomorrow. Use the next arrow if you already know it. Swipe right to go back.",
            "看板を読んでみましょう。答えを見たカードは翌日の復習になります。知っている場合は次の矢印を押します。右にスワイプすると前のカードに戻れます。"))
        Spacer(Modifier.height(15.dp))
        Text(tx(ja, "You can replay every theme at any time. Transport is free; other themes use demo credits only.",
            "どのテーマも繰り返し学べます。交通は無料です。ほかのテーマにはデモクレジットを使います。"))
    }
}

@Composable private fun SectionLabel(text: String) { Text(text, color = Blue, fontSize = 12.sp, fontWeight = FontWeight.Bold) }
@Composable private fun SettingLabel(text: String) { Spacer(Modifier.height(12.dp)); Text(text, fontWeight = FontWeight.SemiBold) }
@Composable private fun SwitchSetting(text: String, checked: Boolean, change: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().heightIn(min = 56.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(text, Modifier.weight(1f)); Switch(checked, change)
    }
}
@Composable private fun SettingsAction(text: String, color: Color = Navy, click: () -> Unit) {
    Row(Modifier.fillMaxWidth().height(55.dp).clickable(onClick = click), verticalAlignment = Alignment.CenterVertically) {
        Text(text, Modifier.weight(1f), color = color); Text("›", color = Muted, fontSize = 24.sp)
    }
}
