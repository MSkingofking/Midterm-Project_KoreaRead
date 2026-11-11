package com.readkorea.app.ui

import android.content.Context
import android.media.MediaPlayer
import android.media.AudioAttributes
import android.media.SoundPool
import com.readkorea.core.usecase.AudioPort

class OfflineAudio(private val context: Context) : AudioPort {
    private var player: MediaPlayer? = null
    private val pool = SoundPool.Builder().setMaxStreams(1).setAudioAttributes(
        AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build()
    private val resultId: Int = context.assets.openFd("audio/result.wav").use { pool.load(it, 1) }
    override fun playPronunciation(signId: String, voice: String): Boolean {
        val root = if (signId.startsWith("sign_")) "audio/local" else "audio"
        return play("$root/${if (voice == "male") "male" else "female"}/$signId.mp3")
    }
    override fun playResult() { stop(); pool.play(resultId, 1f, 1f, 1, 0, 1f) }
    private fun play(path: String): Boolean {
        stop()
        try {
            val descriptor = context.assets.openFd(path)
            val next = MediaPlayer()
            next.setDataSource(descriptor.fileDescriptor, descriptor.startOffset, descriptor.length)
            descriptor.close()
            next.setOnCompletionListener { stop() }
            next.prepare()
            player = next
            next.start()
            return true
        } catch (_: Exception) { stop(); return false }
    }
    override fun stop() { player?.runCatching { stop(); release() }; player = null }
    override fun release() { stop(); pool.release() }
}
