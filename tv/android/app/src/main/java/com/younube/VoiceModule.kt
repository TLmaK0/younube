package com.younube

import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

/**
 * Voice search inside the app, as YouTube's: Android's SpeechRecognizer (the remote's microphone on
 * Android TV) listens straight away, and the words heard come as events while you speak.
 * Events: "voice" with {type: 'ready' | 'partial' | 'level' | 'done' | 'error', text?, level?, code?}.
 *
 * One recognizer for the app's life, as Leanback's search screen: destroying it as soon as a result
 * came cut Google's voice service off before it closed the remote's microphone, and the remote then
 * ignored every later request — YouTube's too — until the TV was restarted.
 */
class VoiceModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context), LifecycleEventListener {
  private val main = Handler(Looper.getMainLooper())
  private var recognizer: SpeechRecognizer? = null
  private var listening = false

  init {
    context.addLifecycleEventListener(this)
  }

  override fun getName() = "Voice"

  @ReactMethod
  fun available(promise: Promise) {
    promise.resolve(SpeechRecognizer.isRecognitionAvailable(reactApplicationContext))
  }

  @ReactMethod
  fun start() {
    main.post {
      val r = recognizer ?: SpeechRecognizer.createSpeechRecognizer(reactApplicationContext).also {
        it.setRecognitionListener(Listener())
        recognizer = it
      }
      if (listening) r.cancel()
      listening = true
      r.startListening(
        Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
          .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_WEB_SEARCH)
          .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
          .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1),
      )
    }
  }

  @ReactMethod
  fun stop() {
    main.post { recognizer?.stopListening() }
  }

  @ReactMethod
  fun cancel() {
    main.post {
      if (listening) recognizer?.cancel()
      listening = false
    }
  }

  // Leaving the app stops listening; the recognizer goes with the app.
  override fun onHostResume() {}
  override fun onHostPause() = cancel()
  override fun onHostDestroy() {
    main.post {
      // A recognizer whose service went away (the Google app disabled or updated) throws "Service not
      // registered" here, which took the app down as it closed.
      try { recognizer?.destroy() } catch (_: IllegalArgumentException) {}
      recognizer = null
      listening = false
    }
  }

  override fun invalidate() {
    onHostDestroy()
    super.invalidate()
  }

  // The new architecture's event emitter wants these.
  @ReactMethod fun addListener(name: String) {}
  @ReactMethod fun removeListeners(count: Double) {}

  private fun emit(type: String, fill: (com.facebook.react.bridge.WritableMap) -> Unit = {}) {
    val m = Arguments.createMap()
    m.putString("type", type)
    fill(m)
    reactApplicationContext.emitDeviceEvent("voice", m)
  }

  private inner class Listener : RecognitionListener {
    private fun mine() = listening
    private fun first(b: Bundle?) = b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()

    override fun onReadyForSpeech(params: Bundle?) { if (mine()) emit("ready") }
    override fun onBeginningOfSpeech() {}
    override fun onRmsChanged(rmsdB: Float) { if (mine()) emit("level") { it.putDouble("level", rmsdB.toDouble()) } }
    override fun onBufferReceived(buffer: ByteArray?) {}
    override fun onEndOfSpeech() {}
    override fun onPartialResults(partial: Bundle?) {
      val t = first(partial)
      if (mine() && !t.isNullOrBlank()) emit("partial") { it.putString("text", t) }
    }
    override fun onResults(results: Bundle?) {
      if (!mine()) return
      val t = first(results)
      listening = false
      emit("done") { if (t != null) it.putString("text", t) }
    }
    override fun onError(error: Int) {
      if (!mine()) return
      listening = false
      emit("error") { it.putInt("code", error) }
    }
    override fun onEvent(eventType: Int, params: Bundle?) {}
  }
}

class VoicePackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(VoiceModule(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
