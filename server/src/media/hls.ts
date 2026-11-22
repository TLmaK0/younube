// Rewrites an HLS playlist so every URI it names goes through our proxy: googlevideo URLs are
// bound to the server's IP, so the browser can never fetch them directly.

const proxied = (uri: string, base: string): string =>
  `/api/proxy?u=${encodeURIComponent(new URL(uri, base).toString())}`;

function rewriteLine(line: string, base: string): string {
  if (!line.trim()) return line;
  if (!line.startsWith('#')) return proxied(line.trim(), base);
  return line.replace(/URI="([^"]+)"/g, (_, uri: string) => `URI="${proxied(uri, base)}"`);
}

export function rewritePlaylist(text: string, base: string): string {
  return text
    .split('\n')
    .map((line) => rewriteLine(line, base))
    .join('\n');
}

export function isPlaylist(url: string, contentType: string | null): boolean {
  return /mpegurl/i.test(contentType ?? '') || /\.m3u8(\?|$)|\/hls_playlist\//.test(url);
}
