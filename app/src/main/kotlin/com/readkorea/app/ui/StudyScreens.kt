package com.readkorea.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.readkorea.app.data.Preferences
import com.readkorea.app.data.SignContent
import com.readkorea.core.model.*
import kotlin.math.abs

@OptIn(ExperimentalMaterial3Api::class)
@Composable internal fun StudyScreen(controller: AppController, state: AppUiState, ja: Boolean, send: (UiEvent) -> Unit) {
    val study = state.study ?: return
    val session = study.session
    val sign = session.currentId?.let(controller.catalog::sign) ?: return
    val haptic = LocalHapticFeedback.current
    val sendStudy: (StudyAction, String?) -> Unit = { action, id ->
        if (state.prefs.haptics) haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        send(UiEvent.Study(action, id ?: session.currentId, session.id, session.revision))
    }
    BackHandler { if (study.answerOpen) sendStudy(StudyAction.CloseAnswer, null) else send(UiEvent.CloseSession) }
    Column(Modifier.fillMaxSize().background(Color.White).statusBarsPadding().navigationBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            TextButton(onClick = { send(UiEvent.CloseSession) }) { Text("✕", color = Navy, fontSize = 22.sp) }
            Spacer(Modifier.weight(1f))
            Text(tx(ja, "${session.index + 1} of 10", "${session.index + 1} / 10"), color = Navy, fontWeight = FontWeight.Bold)
            Spacer(Modifier.weight(1f))
            Text("${session.choices.count { it.verdict == Verdict.KNOWN }} ✓", color = Blue)
        }
        LinearProgressIndicator(progress = { session.index / 10f }, modifier = Modifier.fillMaxWidth().height(5.dp), color = Blue)
        var drag by remember(session.index) { mutableFloatStateOf(0f) }
        var startedOnArrow by remember(session.index) { mutableStateOf(false) }
        Box(Modifier.weight(1f).fillMaxWidth().background(Color.White).testTag("card_swipe_area")
            .pointerInput(session.id, session.index, study.answerOpen) {
                val threshold = 65.dp.toPx()
                val arrowBand = 58.dp.toPx()
                val arrowHalfHeight = 35.dp.toPx()
                detectHorizontalDragGestures(onDragStart = { start ->
                    drag = 0f
                    startedOnArrow = abs(start.y - size.height / 2f) < arrowHalfHeight &&
                        (start.x < arrowBand || start.x > size.width - arrowBand)
                }, onHorizontalDrag = { change, amount ->
                    if (!startedOnArrow) { change.consume(); drag += amount }
                },
                    onDragEnd = {
                        if (!startedOnArrow && drag < -threshold) sendStudy(StudyAction.Advance(AdvanceMethod.SWIPE_LEFT), null)
                        if (!startedOnArrow && drag > threshold && session.index > 0) sendStudy(StudyAction.Previous, null)
                        drag = 0f
                        startedOnArrow = false
                    }, onDragCancel = { drag = 0f; startedOnArrow = false })
            }) {
            AnimatedContent(targetState = session.index, transitionSpec = {
                val direction = if (targetState > initialState) AnimatedContentTransitionScope.SlideDirection.Left
                    else AnimatedContentTransitionScope.SlideDirection.Right
                slideIntoContainer(direction) + fadeIn() togetherWith slideOutOfContainer(direction) + fadeOut()
            }, label = "card_transition") { index ->
                val shown = controller.catalog.sign(session.signIds[index])
                Column(Modifier.fillMaxSize().clickable { sendStudy(StudyAction.Advance(AdvanceMethod.CARD_TAP), shown.id) }) {
                    Box(Modifier.weight(1f).fillMaxWidth().padding(horizontal = 14.dp).clip(RoundedCornerShape(25.dp))) {
                        AssetImage("signs/${shown.id}.png", Modifier.fillMaxSize().then(if (study.answerOpen) Modifier.blur(8.dp) else Modifier),
                            ContentScale.Crop, shown.alt(ja))
                    }
                    Spacer(Modifier.height(20.dp))
                    Text(shown.korean, Modifier.fillMaxWidth(), textAlign = TextAlign.Center, fontSize = 38.sp,
                        fontWeight = FontWeight.Bold, color = Navy)
                    Spacer(Modifier.height(10.dp))
                    Text(tx(ja, "Swipe or tap to keep going", "スワイプまたはタップで進む"), Modifier.fillMaxWidth(),
                        textAlign = TextAlign.Center, fontSize = 13.sp, color = Muted)
                    Spacer(Modifier.height(12.dp))
                }
            }
            if (session.index > 0) Arrow("‹", Modifier.align(Alignment.CenterStart).padding(start = 6.dp),
                tx(ja, "Previous card", "前のカード")) { sendStudy(StudyAction.Previous, null) }
            Arrow("›", Modifier.align(Alignment.CenterEnd).padding(end = 6.dp),
                tx(ja, "Next card", "次のカード")) { sendStudy(StudyAction.Advance(AdvanceMethod.NEXT_ARROW), null) }
        }
        Button(onClick = { sendStudy(StudyAction.Reveal, null) }, Modifier.fillMaxWidth().padding(horizontal = 20.dp).height(55.dp),
            shape = RoundedCornerShape(28.dp), colors = ButtonDefaults.buttonColors(containerColor = Blue)) {
            Text(tx(ja, "Tap to reveal the answer", "タップして答えを見る"), fontWeight = FontWeight.Bold)
        }
        Spacer(Modifier.height(22.dp))
    }
    if (study.answerOpen) {
        ModalBottomSheet(onDismissRequest = { sendStudy(StudyAction.CloseAnswer, null) },
            dragHandle = {
                Box(Modifier.fillMaxWidth().height(32.dp).clickable { sendStudy(StudyAction.CloseAnswer, null) }, contentAlignment = Alignment.Center) {
                    Box(Modifier.width(44.dp).height(5.dp).clip(RoundedCornerShape(5.dp)).background(Color(0xFFCBD5E1)))
                }
            }, containerColor = Color.White) {
            AnswerContent(sign, ja, state.prefs, onAudio = { controller.playSignAudio(sign.id) }, onNext = {
                sendStudy(StudyAction.Advance(AdvanceMethod.ANSWER_NEXT), null)
            })
        }
    }
}

@Composable private fun Arrow(label: String, modifier: Modifier, description: String, onClick: () -> Unit) {
    Box(modifier.size(42.dp).clip(RoundedCornerShape(50)).background(Navy.copy(alpha = .38f))
        .clickable(onClick = onClick).semantics { contentDescription = description }, contentAlignment = Alignment.Center) {
        Text(label, color = Color.White, fontSize = 35.sp, lineHeight = 35.sp)
    }
}

@Composable internal fun AnswerContent(sign: SignContent, ja: Boolean, prefs: Preferences, onAudio: () -> Unit,
    onNext: (() -> Unit)? = null) {
    Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            AssetImage("signs/${sign.id}.png", Modifier.size(78.dp).clip(RoundedCornerShape(16.dp)), ContentScale.Crop, sign.alt(ja))
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text(sign.korean, fontSize = 29.sp, fontWeight = FontWeight.Bold, color = Navy)
                if (prefs.readingAid) Text(sign.reading(ja), fontSize = 14.sp, color = Muted)
            }
            IconButton(onClick = onAudio, modifier = Modifier.semantics { contentDescription = tx(ja, "Play pronunciation", "発音を再生") }) {
                Text("🔊", fontSize = 25.sp)
            }
        }
        Spacer(Modifier.height(14.dp))
        Text(sign.meaning(ja), fontSize = 25.sp, fontWeight = FontWeight.Bold, color = Navy)
        Spacer(Modifier.height(12.dp))
        Surface(shape = RoundedCornerShape(16.dp), color = Color(0xFFFFF9EA)) {
            Text(sign.tip(ja), Modifier.fillMaxWidth().padding(17.dp), color = Navy)
        }
        Spacer(Modifier.height(22.dp))
        if (onNext != null) Button(onClick = onNext, modifier = Modifier.fillMaxWidth().height(56.dp),
            shape = RoundedCornerShape(28.dp), colors = ButtonDefaults.buttonColors(containerColor = Blue)) {
            Text(tx(ja, "Next →", "次へ →"), fontWeight = FontWeight.Bold, fontSize = 17.sp)
        }
        Spacer(Modifier.height(26.dp))
    }
}

@Composable internal fun SummaryScreen(state: AppUiState, ja: Boolean, send: (UiEvent) -> Unit) {
    val choices = state.study?.session?.choices.orEmpty()
    BackHandler { send(UiEvent.Navigate(Page.LEARN)) }
    Column(Modifier.fillMaxSize().background(Pale).statusBarsPadding().navigationBarsPadding()
        .verticalScroll(rememberScrollState()).padding(25.dp),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Text("✓", fontSize = 70.sp, color = Blue)
        Spacer(Modifier.height(22.dp))
        Text(tx(ja, "A little more Korea, understood.", "韓国の街が、少しずつ読めるように。"),
            fontSize = 30.sp, lineHeight = 35.sp, textAlign = TextAlign.Center, color = Navy, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(28.dp))
        Text(tx(ja, "10 signs complete", "10枚の学習が完了"), color = Muted)
        Row(Modifier.fillMaxWidth().padding(22.dp), horizontalArrangement = Arrangement.SpaceEvenly) {
            Stat(choices.count { it.verdict == Verdict.PRACTICE }, tx(ja, "Review again", "もう一度"), Red)
            Stat(choices.count { it.verdict == Verdict.KNOWN }, tx(ja, "I know this", "わかった"), Blue)
        }
        OutlinedButton(onClick = { state.study?.session?.let { send(UiEvent.Study(StudyAction.UndoLast, null, it.id, it.revision)) } }, Modifier.fillMaxWidth()) {
            Text(tx(ja, "Undo last choice", "最後の選択を取り消す"))
        }
        Spacer(Modifier.height(10.dp))
        Button(onClick = { send(UiEvent.Navigate(Page.LEARN)) }, Modifier.fillMaxWidth(),
            colors = ButtonDefaults.buttonColors(containerColor = Blue)) { Text(tx(ja, "Back to Learn", "学ぶ画面へ")) }
    }
}
