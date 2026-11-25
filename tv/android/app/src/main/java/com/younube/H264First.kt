package com.younube

import androidx.media3.common.MimeTypes
import androidx.media3.exoplayer.ExoPlayer
import com.brentvatne.react.RNVPlugin

/**
 * YouTube's HLS offers each quality in H.264 and VP9, and ExoPlayer picks VP9. Some TVs' VP9
 * decoders fail with it (OMX.MS.VP9.Decoder on the living-room Changhong: "Decoder failed",
 * a black video), while H.264 plays on every Android TV. H.264 goes up to 1080p.
 */
class H264First : RNVPlugin {
  override fun onInstanceCreated(id: String, player: Any) {
    val p = player as? ExoPlayer ?: return
    p.trackSelectionParameters = p.trackSelectionParameters.buildUpon().setPreferredVideoMimeType(MimeTypes.VIDEO_H264).build()
  }

  override fun onInstanceRemoved(id: String, player: Any) {}
}
