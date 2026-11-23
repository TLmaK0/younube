// googlevideo signs each stream URL to the IP that asked for it, so a recording would carry the
// capture host's public address (issue #51). In replay those URLs are never fetched: their IP means
// nothing, and every `ip` URL parameter is written as RFC 5737's documentation address instead.
// The forms seen in recordings: `&ip=<v>`, a path's `/ip/<v>/`, and a URL inside a URL
// (`%26ip%3D<v>`), with the value's colons raw or percent-encoded.
export const FAKE_IP = '192.0.2.1';

const IP_PARAM = /([?&/]|%26|%3F|%2F)ip(=|\/|%3D|%2F)((?:%3[Aa]|[0-9A-Fa-f:.])+)/g;

export function scrubIp(text: string): string {
  return text.replace(IP_PARAM, (_, before: string, sep: string) => `${before}ip${sep}${FAKE_IP}`);
}

/** The addresses the `ip` parameters of a capture name (the capture host's, as YouTube saw it). */
export function capturedIps(text: string): string[] {
  const values = [...text.matchAll(IP_PARAM)].map((m) => decodeURIComponent(m[3] ?? ''));
  return [...new Set(values)].filter((ip) => ip !== FAKE_IP && ip !== '0.0.0.0');
}

function groups(ip: string): string[] {
  const [head = '', tail = ''] = ip.split('::');
  const part = (s: string) => (s ? s.split(':') : []);
  const zeros = Array<string>(8 - part(head).length - part(tail).length).fill('0');
  return [...part(head), ...zeros, ...part(tail)].map((g) => g.replace(/^0+(?=.)/, '').toLowerCase());
}

// The same IPv6 is also written out in full by some answers (measured: `sw.js_data` holds
// `2001:…:0:0:0:1`), so each address is replaced as written, expanded, zero-padded and encoded.
export function ipForms(ip: string): string[] {
  const full = ip.includes(':') ? groups(ip) : [];
  const v6 = full.length ? [full.join(':'), full.map((g) => g.padStart(4, '0')).join(':')] : [];
  const plain = [ip, ...v6];
  return [
    ...new Set([
      ...plain,
      ...plain.map(encodeURIComponent),
      ...plain.map((f) => encodeURIComponent(f).toLowerCase()),
    ]),
  ].sort((a, b) => b.length - a.length);
}

/** `text` with every form of every one of `ips` replaced by the fake address. */
export function scrubAddresses(text: string, ips: string[]): string {
  const forms = ips.flatMap(ipForms);
  return forms.reduce((out, form) => out.split(form).join(FAKE_IP), scrubIp(text));
}
