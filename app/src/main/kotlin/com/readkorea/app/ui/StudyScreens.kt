package com.readkorea.app.ui

import android.app.Activity
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.*
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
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
    val activity = LocalContext.current as Activity
    DisposableEffect(activity) {
        val bars = WindowCompat.getInsetsController(activity.window, activity.window.decorView)
        bars.hide(WindowInsetsCompat.Type.statusBars())
        onDispose { bars.show(WindowInsetsCompat.Type.statusBars()) }
    }
    BackHandler { if (study.answerOpen) sendStudy(StudyAction.CloseAnswer, null) else send(UiEvent.CloseSession) }
    var drag by remember(session.index) { mutableFloatStateOf(0f) }
    var startedOnControl by remember(session.index) { mutableStateOf(false) }
    Box(Modifier.fillMaxSize().background(Navy).testTag("card_swipe_area")
        .pointerInput(session.id, session.index, study.answerOpen) {
            val threshold = 65.dp.toPx()
            val arrowBand = 58.dp.toPx()
            val arrowHalfHeight = 35.dp.toPx()
            detectHorizontalDragGestures(onDragStart = { start ->
                drag = 0f
                val onArrow = abs(start.y - size.height / 2f) < arrowHalfHeight &&
                    (start.x < arrowBand || start.x > size.width - arrowBand)
                val onClose = start.x < 58.dp.toPx() && start.y < 65.dp.toPx()
                val onReveal = start.y in (size.height - 137.dp.toPx())..(size.height - 70.dp.toPx()) &&
                    abs(start.x - size.width / 2f) < 155.dp.toPx()
                startedOnControl = onArrow || onClose || onReveal
            }, onHorizontalDrag = { change, amount ->
                if (!startedOnControl) { change.consume(); drag += amount }
            }, onDragEnd = {
                if (!startedOnControl && drag < -threshold)
                    sendStudy(StudyAction.Advance(AdvanceMethod.SWIPE_LEFT), null)
                if (!startedOnControl && drag > threshold && session.index > 0)
                    sendStudy(StudyAction.Previous, null)
                drag = 0f
                startedOnControl = false
            }, onDragCancel = { drag = 0f; startedOnControl = false })
        }) {
        AnimatedContent(targetState = session.index, modifier = Modifier.fillMaxSize(), transitionSpec = {
            val direction = if (targetState > initialState) AnimatedContentTransitionScope.SlideDirection.Left
                else AnimatedContentTransitionScope.SlideDirection.Right
            slideIntoContainer(direction) + fadeIn() togetherWith slideOutOfContainer(direction) + fadeOut()
        }, label = "card_transition") { index ->
            val shown = controller.catalog.sign(session.signIds[index])
            val interaction = remember { MutableInteractionSource() }
            Box(Modifier.fillMaxSize().clickable(interactionSource = interaction, indication = null) {
                sendStudy(StudyAction.Advance(AdvanceMethod.CARD_TAP), shown.id)
            }) {
                AssetImage("signs/${shown.id}.png", Modifier.fillMaxSize().then(
                    if (study.answerOpen) Modifier.blur(8.dp) else Modifier), ContentScale.Crop, shown.alt(ja))
                Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = .16f)))
                Box(Modifier.fillMaxSize().background(Brush.verticalGradient(
                    0f to Navy.copy(alpha = .28f), .42f to Color.Transparent,
                    1f to Navy.copy(alpha = .86f))))
                Column(Modifier.align(Alignment.BottomCenter).padding(horizontal = 16.dp).padding(bottom = 91.dp),
                    horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(shown.korean, color = Color.White, fontSize = 30.sp, fontWeight = FontWeight.Medium)
                    Spacer(Modifier.height(7.dp))
                    Text(tx(ja, "Swipe left for next · right for previous", "左へスワイプで次へ · 右へスワイプで戻る"),
                        color = Color.White.copy(alpha = .9f), fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    Spacer(Modifier.height(16.dp))
                    Button(onClick = { sendStudy(StudyAction.Reveal, null) },
                        Modifier.height(46.dp).testTag("study_reveal"), shape = RoundedCornerShape(50),
                        colors = ButtonDefaults.buttonColors(containerColor = Color.White.copy(alpha = .96f),
                            contentColor = Navy), contentPadding = PaddingValues(horizontal = 20.dp)) {
                        RevealEye()
                        Spacer(Modifier.width(9.dp))
                        Text(tx(ja, "Tap to reveal the answer", "タップして答えを見る"), fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
        Row(Modifier.align(Alignment.TopCenter).fillMaxWidth().padding(start = 16.dp, end = 15.dp, top = 16.dp),
            verticalAlignment = Alignment.Top) {
            Box(Modifier.size(43.dp).clickable { send(UiEvent.CloseSession) }.testTag("study_close"),
                contentAlignment = Alignment.CenterStart) {
                Text("×", color = Navy, fontSize = 29.sp, lineHeight = 29.sp)
            }
            Column(Modifier.weight(1f).padding(top = 2.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                LinearProgressIndicator(progress = { (session.index + 1) / 10f },
                    modifier = Modifier.fillMaxWidth().height(5.dp).clip(RoundedCornerShape(50)),
                    color = Color.White, trackColor = Color.White.copy(alpha = .68f))
                Spacer(Modifier.height(7.dp))
                Text(tx(ja, "Continue", "続ける"), color = Navy, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            }
            Box(Modifier.width(51.dp).height(42.dp), contentAlignment = Alignment.TopEnd) {
                Text("${session.index + 1}/10", color = Color.White.copy(alpha = .82f), fontSize = 12.sp)
            }
        }
        Row(Modifier.align(Alignment.TopCenter).fillMaxWidth().padding(top = 62.dp, start = 18.dp, end = 18.dp),
            horizontalArrangement = Arrangement.SpaceBetween) {
            ScorePill("× ${session.choices.count { it.verdict == Verdict.PRACTICE }}", Red, Color(0xFFFFE1E6))
            ScorePill("${session.choices.count { it.verdict == Verdict.KNOWN }} ✓", Blue, Color(0xFFE6F0FF))
        }
        if (session.index > 0) Arrow("‹", Modifier.align(Alignment.CenterStart).padding(start = 10.dp),
            tx(ja, "Previous card", "前のカード"), Red) { sendStudy(StudyAction.Previous, null) }
        Arrow("›", Modifier.align(Alignment.CenterEnd).padding(end = 10.dp),
            tx(ja, "Next card", "次のカード"), Color(0xFF83B8FF)) {
            sendStudy(StudyAction.Advance(AdvanceMethod.NEXT_ARROW), null)
        }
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

@Composable private fun Arrow(label: String, modifier: Modifier, description: String, tint: Color, onClick: () -> Unit) {
    Box(modifier.size(46.dp).clip(RoundedCornerShape(50)).background(Navy.copy(alpha = .34f))
        .clickable(onClick = onClick).semantics { contentDescription = description }, contentAlignment = Alignment.Center) {
        Text(label, color = tint, fontSize = 43.sp, lineHeight = 43.sp)
    }
}

@Composable private fun ScorePill(label: String, tint: Color, background: Color) {
    Surface(shape = RoundedCornerShape(50), color = background) {
        Text(label, Modifier.padding(horizontal = 11.dp, vertical = 4.dp), color = tint,
            fontSize = 11.sp, fontWeight = FontWeight.Bold)
    }
}

@Composable private fun RevealEye() {
    Canvas(Modifier.width(20.dp).height(15.dp)) {
        val eye = Path().apply {
            moveTo(size.width * .05f, size.height * .5f)
            cubicTo(size.width * .29f, -size.height * .12f, size.width * .71f, -size.height * .12f,
                size.width * .95f, size.height * .5f)
            cubicTo(size.width * .71f, size.height * 1.12f, size.width * .29f, size.height * 1.12f,
                size.width * .05f, size.height * .5f)
            close()
        }
        drawPath(eye, Blue, style = Stroke(width = 2.dp.toPx()))
        drawCircle(Blue, radius = size.height * .24f)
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
