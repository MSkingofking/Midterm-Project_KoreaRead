package com.readkorea.app.ui

import android.graphics.BitmapFactory
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.readkorea.app.data.LocalSignContent
import com.readkorea.core.usecase.LocalQuizSession

@Composable private fun LocalPhoto(path: String, modifier: Modifier, scale: ContentScale, description: String?) {
    val context = LocalContext.current
    val bitmap = remember(path) {
        runCatching {
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.assets.open(path).use { BitmapFactory.decodeStream(it, null, bounds) }
            var sample = 1
            while (maxOf(bounds.outWidth, bounds.outHeight) / sample > 1600) sample *= 2
            context.assets.open(path).use { stream ->
                BitmapFactory.decodeStream(stream, null, BitmapFactory.Options().apply { inSampleSize = sample })?.asImageBitmap()
            }
        }.getOrNull()
    }
    if (bitmap != null) Image(bitmap, description, modifier, contentScale = scale)
    else Box(modifier.background(Color(0xFFE7ECF5)), contentAlignment = Alignment.Center) {
        Text(description ?: "", color = Muted)
    }
}

@Composable private fun PhotoZoom(sign: LocalSignContent, close: () -> Unit) {
    Dialog(onDismissRequest = close, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Box(Modifier.fillMaxSize().background(Color(0xF2071224)).clickable(onClick = close)) {
            LocalPhoto("local/${sign.id}.png", Modifier.fillMaxSize().padding(12.dp), ContentScale.Fit,
                "${sign.korean} sign photo")
            TextButton(onClick = close, Modifier.align(Alignment.TopEnd).statusBarsPadding().padding(12.dp)) {
                Text("✕", fontSize = 26.sp, color = Color.White)
            }
        }
    }
}

@Composable private fun LocalArrow(label: String, enabled: Boolean = true, modifier: Modifier = Modifier,
    description: String, click: () -> Unit) {
    Box(modifier.size(42.dp).clip(RoundedCornerShape(16.dp))
        .background(Color(0xFF13213F).copy(alpha = if (enabled) .64f else .25f))
        .clickable(enabled = enabled, onClickLabel = description, onClick = click), contentAlignment = Alignment.Center) {
        Text(label, color = Color.White.copy(alpha = if (enabled) 1f else .5f), fontSize = 36.sp, lineHeight = 38.sp)
    }
}

@Composable internal fun LocalQuizScreen(controller: AppController, state: AppUiState, ja: Boolean, send: (UiEvent) -> Unit) {
    val session = state.local ?: return
    val sign = controller.localCatalog.sign(session.currentId)
    val region = controller.localCatalog.region(session.regionId)
    val answered = session.answers[sign.id] != null
    var zoom by remember(sign.id) { mutableStateOf(false) }
    BackHandler { send(UiEvent.LocalClose) }
    Column(Modifier.fillMaxSize().background(Color.White).statusBarsPadding().navigationBarsPadding()) {
        Row(Modifier.fillMaxWidth().height(76.dp).padding(horizontal = 18.dp), verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = { send(UiEvent.LocalClose) }, Modifier.testTag("local_close")) {
                Text("✕", color = Navy, fontSize = 24.sp)
            }
            Column(Modifier.weight(1f)) {
                Text("SEOUL · ${region.english.uppercase()}", color = Red, fontSize = 10.sp, fontWeight = FontWeight.Bold)
                Text(if (ja) region.jaDescription else region.enDescription, color = Navy,
                    fontSize = 17.sp, fontWeight = FontWeight.Bold)
            }
            Text("${session.index + 1} / ${session.signIds.size}", color = Blue, fontSize = 13.sp, fontWeight = FontWeight.Bold)
        }
        LinearProgressIndicator(progress = { (session.index + 1).toFloat() / session.signIds.size },
            modifier = Modifier.fillMaxWidth().height(5.dp), color = Blue, trackColor = Color(0xFFEDF1F7))
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 18.dp, vertical = 16.dp)) {
            Box(Modifier.fillMaxWidth().height(420.dp).clip(RoundedCornerShape(22.dp)).background(Color(0xFF1C273A))
                .testTag("local_photo")) {
                LocalPhoto("local/${sign.id}.png", Modifier.fillMaxSize().blur(14.dp), ContentScale.Crop, null)
                Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = .25f)))
                LocalPhoto("local/${sign.id}.png", Modifier.fillMaxSize(), ContentScale.Fit,
                    "${sign.korean} Korean shop sign")
                Surface(Modifier.align(Alignment.TopEnd).padding(12.dp).clickable { zoom = true },
                    shape = RoundedCornerShape(50), color = Color.White) {
                    Text("↗", Modifier.padding(horizontal = 11.dp, vertical = 6.dp), color = Navy, fontSize = 22.sp)
                }
                if (session.index > 0) LocalArrow("‹", modifier = Modifier.align(Alignment.CenterStart).padding(start = 8.dp)
                    .testTag("local_prev"),
                    description = tx(ja, "Previous sign", "前の看板")) {
                    send(UiEvent.LocalPrevious(session.revision))
                }
                LocalArrow("›", enabled = answered, modifier = Modifier.align(Alignment.CenterEnd).padding(end = 8.dp)
                    .testTag("local_next_arrow"),
                    description = tx(ja, "Next sign", "次の看板")) {
                    send(UiEvent.LocalNext(sign.id, session.revision))
                }
                Surface(Modifier.align(Alignment.BottomStart).padding(13.dp),
                    shape = RoundedCornerShape(50), color = Color(0xDD17223B)) {
                    Text(tx(ja, "REAL PHOTO · ${region.korean}", "実際の写真 · ${region.korean}"),
                        Modifier.padding(horizontal = 9.dp, vertical = 6.dp), color = Color.White,
                        fontSize = 10.sp, fontWeight = FontWeight.Bold)
                }
            }
            Spacer(Modifier.height(18.dp))
            Text(tx(ja, "What does this Korean sign mean?", "この韓国語の看板は何を意味しますか？"),
                color = Navy, fontSize = 20.sp, fontWeight = FontWeight.Bold)
            Text(tx(ja, "Read the sign in the photo, then choose one meaning.", "写真の看板を読んで、意味を選んでください。"),
                color = Muted, fontSize = 12.sp)
            Spacer(Modifier.height(12.dp))
            sign.options(ja).forEachIndexed { index, option ->
                Surface(Modifier.fillMaxWidth().padding(bottom = 8.dp).heightIn(min = 55.dp)
                    .clickable { send(UiEvent.LocalChoose(sign.id, session.revision, index)) }
                    .testTag("local_option_$index"), shape = RoundedCornerShape(17.dp),
                    color = Color(0xFFF7F9FD), border = BorderStroke(1.dp, Color(0xFFE4EAF4))) {
                    Row(Modifier.padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                        Surface(shape = RoundedCornerShape(50), color = Color(0xFFE8F0FF)) {
                            Text("${'A' + index}", Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                                color = Blue, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        Spacer(Modifier.width(12.dp))
                        Text(option, color = Navy, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
            if (answered) TextButton(onClick = { send(UiEvent.LocalChoose(sign.id, session.revision, 0)) },
                Modifier.fillMaxWidth().testTag("local_info_again")) {
                Text(tx(ja, "View this shop's info again →", "このお店の情報をもう一度見る →"), color = Blue)
            }
        }
    }
    if (zoom) PhotoZoom(sign) { zoom = false }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable internal fun LocalInfoScreen(controller: AppController, state: AppUiState, ja: Boolean, send: (UiEvent) -> Unit) {
    val session = state.local ?: return
    val sign = controller.localCatalog.sign(session.currentId)
    val result = session.answers[sign.id] ?: return
    val region = controller.localCatalog.region(session.regionId)
    val uriHandler = LocalUriHandler.current
    var zoom by remember(sign.id) { mutableStateOf(false) }
    BackHandler { send(UiEvent.LocalBackToQuiz) }
    Box(Modifier.fillMaxSize().background(Navy)) {
        LocalPhoto("local/${sign.id}.png", Modifier.fillMaxSize().blur(13.dp), ContentScale.Crop, null)
        Box(Modifier.fillMaxSize().background(Navy.copy(alpha = .55f)))
        TextButton(onClick = { send(UiEvent.LocalBackToQuiz) },
            Modifier.align(Alignment.TopStart).statusBarsPadding().padding(15.dp)) {
            Text("‹  ${if (ja) region.japanese else region.english} · ${session.index + 1}/${session.signIds.size}",
                color = Color.White, fontWeight = FontWeight.Bold)
        }
    }
    ModalBottomSheet(onDismissRequest = { send(UiEvent.LocalBackToQuiz) }, containerColor = Color.White,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)) {
        Column(Modifier.fillMaxWidth().height((LocalConfiguration.current.screenHeightDp * .79f).dp)
            .padding(horizontal = 22.dp)) {
          Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            Surface(shape = RoundedCornerShape(50), color = if (result.correct) Color(0xFFEAF2FF) else Color(0xFFFFF0F2)) {
                Text(tx(ja, if (result.correct) "✓ You got it" else "Not quite — here's the sign",
                    if (result.correct) "✓ 正解です" else "惜しい！看板を見てみましょう"),
                    Modifier.padding(horizontal = 11.dp, vertical = 7.dp),
                    color = if (result.correct) Blue else Red, fontSize = 11.sp, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(17.dp))
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    LocalSectionLabel(tx(ja, "THE SIGN READS", "看板に書かれている言葉"))
                    Text(sign.korean, color = Navy, fontSize = 28.sp, fontWeight = FontWeight.Bold)
                    if (state.prefs.readingAid) Text(tx(ja, "Pronunciation", "発音") + "  ${sign.roman}",
                        color = Muted, fontSize = 12.sp)
                }
                TextButton(onClick = { controller.playSignAudio(sign.id) }, Modifier.testTag("local_play_audio")) {
                    Text("🔊", fontSize = 22.sp)
                }
                TextButton(onClick = { zoom = true }) { Text("↗", color = Blue, fontSize = 23.sp) }
            }
            LocalInfoSection(tx(ja, "MEANING", "意味")) {
                Text(sign.answer(ja), color = Navy, fontSize = 18.sp, fontWeight = FontWeight.Bold)
            }
            LocalInfoSection(tx(ja, "ABOUT THIS SHOP", "お店について")) {
                Text(sign.summary(ja), color = Color(0xFF52637C), fontSize = 13.sp, lineHeight = 20.sp)
            }
            LocalInfoSection(tx(ja, "VISITOR REVIEWS", "口コミ")) {
                Text(tx(ja, "See current visitor reviews on Google Maps. Review scores and comments can change.",
                    "最新の口コミはGoogle マップで確認できます。評価や内容は変わることがあります。"),
                    color = Color(0xFF52637C), fontSize = 13.sp)
                TextButton(onClick = { runCatching { uriHandler.openUri(sign.mapSearchUrl) } },
                    Modifier.testTag("local_reviews_link")) {
                    Text(tx(ja, "Find visitor reviews ↗", "口コミを探す ↗"), color = Blue, fontSize = 12.sp)
                }
            }
            LocalInfoSection(tx(ja, "LOCATION", "場所")) {
                Text(tx(ja, "Find this shop in ${region.english}. The exact branch address has not been verified for this photo.",
                    "${region.japanese}でお店を探せます。この写真の店舗所在地はまだ確認できていません。"),
                    color = Color(0xFF52637C), fontSize = 13.sp)
                TextButton(onClick = { runCatching { uriHandler.openUri(sign.mapSearchUrl) } }) {
                    Text(tx(ja, "Search on Google Maps ↗", "Google マップで探す ↗"), color = Blue, fontSize = 12.sp)
                }
            }
          }
            Button(onClick = { send(UiEvent.LocalNext(sign.id, session.revision)) },
                Modifier.fillMaxWidth().height(54.dp).testTag("local_next"),
                shape = RoundedCornerShape(50), colors = ButtonDefaults.buttonColors(containerColor = Blue)) {
                Text(tx(ja, if (session.index == session.signIds.lastIndex) "See results →" else "Next sign →",
                    if (session.index == session.signIds.lastIndex) "結果を見る →" else "次の看板へ →"),
                    fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(25.dp))
        }
    }
    if (zoom) PhotoZoom(sign) { zoom = false }
}

@Composable private fun LocalSectionLabel(label: String) {
    Text(label, color = Color(0xFF8190A7), fontSize = 10.sp, fontWeight = FontWeight.Bold)
}

@Composable private fun LocalInfoSection(label: String, content: @Composable () -> Unit) {
    Spacer(Modifier.height(17.dp))
    HorizontalDivider(color = Color(0xFFE8EDF5))
    Spacer(Modifier.height(14.dp))
    LocalSectionLabel(label)
    Spacer(Modifier.height(6.dp))
    content()
}

@Composable internal fun LocalSummaryScreen(controller: AppController, state: AppUiState, ja: Boolean, send: (UiEvent) -> Unit) {
    val session: LocalQuizSession = state.local ?: return
    val region = controller.localCatalog.region(session.regionId)
    BackHandler { send(UiEvent.LocalClose) }
    Column(Modifier.fillMaxSize().background(Pale).statusBarsPadding().navigationBarsPadding()
        .verticalScroll(rememberScrollState()).padding(28.dp),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Text("✓", color = Blue, fontSize = 65.sp)
        Spacer(Modifier.height(20.dp))
        Text("SEOUL · ${region.english.uppercase()}", color = Red, fontSize = 11.sp, fontWeight = FontWeight.Bold)
        Text(tx(ja, "You read ${session.signIds.size} real signs.", "実際の看板を${session.signIds.size}枚読みました。"),
            color = Navy, fontSize = 29.sp, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
        Spacer(Modifier.height(12.dp))
        Text(tx(ja, "Explore these places in the neighborhood, or try the signs again.",
            "街を歩きながら探したり、もう一度挑戦したりできます。"), color = Muted, textAlign = TextAlign.Center)
        Spacer(Modifier.height(27.dp))
        Surface(Modifier.fillMaxWidth(), shape = RoundedCornerShape(20.dp), color = Color.White) {
            Column(Modifier.padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text("${session.correctCount} / ${session.signIds.size}", color = Blue,
                    fontSize = 30.sp, fontWeight = FontWeight.Bold)
                Text(tx(ja, "meanings recognized", "意味が分かった看板"), color = Muted, fontSize = 12.sp)
            }
        }
        Spacer(Modifier.height(20.dp))
        Button(onClick = { send(UiEvent.LocalReplay) }, Modifier.fillMaxWidth().height(52.dp).testTag("local_replay"),
            colors = ButtonDefaults.buttonColors(containerColor = Blue)) {
            Text(tx(ja, "Try again", "もう一度挑戦"))
        }
        OutlinedButton(onClick = { send(UiEvent.LocalClose) }, Modifier.fillMaxWidth().height(52.dp)) {
            Text(tx(ja, "Back to Local", "Local に戻る"))
        }
    }
}
