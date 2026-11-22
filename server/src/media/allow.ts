// The proxy only ever fetches YouTube media and image hosts over https: anything else is refused,
// so /api/proxy cannot be used to reach the local network or arbitrary sites (SSRF).
const allowed = [
  /\.googlevideo\.com$/,
  /^i\.ytimg\.com$/,
  /^i\d\.ytimg\.com$/,
  /\.ggpht\.com$/,
  /^yt3\.googleusercontent\.com$/,
];

function parse(raw: string): URL | undefined {
  try {
    return new URL(raw);
  } catch {
    return undefined;
  }
}

function safe(url: URL): boolean {
  const plain = url.protocol === 'https:' && !url.username && !url.port;
  return plain && allowed.some((re) => re.test(url.hostname));
}

export function allowedUrl(raw: string): URL | undefined {
  const url = parse(raw);
  return url && safe(url) ? url : undefined;
}
