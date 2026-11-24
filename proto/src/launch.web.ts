/// <reference lib="dom" />
// In a browser: index.html?play=<videoId>.
export function videoToPlay(): string | null {
  return new URLSearchParams(window.location.search).get('play');
}
