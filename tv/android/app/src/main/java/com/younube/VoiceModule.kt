package com.younube

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.speech.RecognizerIntent
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

/** Voice search: Android TV's own speech screen (RecognizerIntent), which answers with the words heard. */
class VoiceModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context), ActivityEventListener {
  private var pending: Promise? = null

  init {
    context.addActivityEventListener(this)
  }

  override fun getName() = "Voice"

  @ReactMethod
  fun available(promise: Promise) {
    val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
    promise.resolve(reactApplicationContext.packageManager.queryIntentActivities(intent, 0).isNotEmpty())
  }

  @ReactMethod
  fun listen(prompt: String, promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.resolve(null)
      return
    }
    pending?.resolve(null)
    pending = promise
    val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
      .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_WEB_SEARCH)
      .putExtra(RecognizerIntent.EXTRA_PROMPT, prompt)
      .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
    try {
      activity.startActivityForResult(intent, REQUEST)
    } catch (e: ActivityNotFoundException) {
      pending = null
      promise.resolve(null)
    }
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != REQUEST) return
    val words = if (resultCode == Activity.RESULT_OK) data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull() else null
    pending?.resolve(words)
    pending = null
  }

  override fun onNewIntent(intent: Intent) {}

  companion object {
    const val REQUEST = 7301
  }
}

class VoicePackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(VoiceModule(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
