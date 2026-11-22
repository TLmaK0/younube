// Which browsers get the 10-foot interface at /tv instead of the desktop one. `ClearplayTV` is our
// own Android TV app (it appends it to its WebView's user agent).
const tvAgents = [
  /ClearplayTV/,
  /Android TV/i,
  /\bAFT[A-Z0-9]/,
  /BRAVIA/i,
  /SMART-?TV/i,
  /Google ?TV/i,
  /Android.*\bTV\b/,
];

export function isTvAgent(userAgent: string): boolean {
  return tvAgents.some((re) => re.test(userAgent));
}

/** The preference key that remembers "use the desktop interface on this TV". */
export const UI_PREF = 'ui';

// `?tv=1` forces the TV interface and `?tv=0` the desktop one; otherwise a TV goes to /tv unless
// its owner chose the desktop interface from the TV settings.
export function wantsTv(userAgent: string, search: string, storedUi: string | null): boolean {
  const forced = new URLSearchParams(search).get('tv');
  if (forced === '1' || forced === '0') return forced === '1';
  return storedUi !== 'desktop' && isTvAgent(userAgent);
}
