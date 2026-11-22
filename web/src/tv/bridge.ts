// The Android TV app (android/, issue #26) loads <server>/tv in a WebView and injects
// `window.Clearplay`. Its Back button walks the WebView history. The page also exposes
// `window.clearplayBack()`, which goes back inside the TV interface and answers false at its home,
// where the app itself should close.
export interface ClearplayBridge {
  /** forgets the server and shows the app's server form */
  changeServer(): void;
  server?(): string;
  /** keeps the screen on while a video plays (the app calls it itself from media events) */
  setPlaying?(playing: boolean): void;
}

declare global {
  interface Window {
    Clearplay?: ClearplayBridge;
    clearplayBack?: () => boolean;
  }
}

export const bridge = (): ClearplayBridge | undefined => window.Clearplay;
