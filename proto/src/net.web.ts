/// <reference lib="dom" />
// webOS: a packaged app is a page with no origin, and YouTube's API does not allow cross-origin calls.
// youtubei.js's requests go instead through the app's own JS service (webos/service, luna://…/fetch),
// which runs on the TV with Node and has no CORS; in a desktop browser, through scripts/web-serve.mjs.
import { Platform } from 'youtubei.js';

const SERVICE = 'luna://com.younube.proto.service/fetch';
const nativeFetch = globalThis.fetch.bind(globalThis);

type Wire = { url: string; method: string; headers: Record<string, string>; body?: string };
type Answer = { status: number; headers: Record<string, string>; body: string; returnValue?: boolean; errorText?: string };

function b64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function unb64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function luna(params: Wire): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const bridge = new (window as any).PalmServiceBridge();
    bridge.onservicecallback = (msg: string) => {
      const r = JSON.parse(msg);
      if (r.returnValue === false) reject(new Error(r.errorText || 'luna call failed'));
      else resolve(r);
    };
    bridge.call(SERVICE, JSON.stringify(params));
  });
}

async function proxied(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const req = new Request(input as any, init);
  const headers: Record<string, string> = {};
  req.headers.forEach((v, k) => (headers[k] = v));
  // A page can't set User-Agent (the Request drops it), but YouTube answers by it (the TV login page
  // only to a TV): take it from what was asked, for the service to send.
  const asked = init?.headers ?? (input instanceof Request ? input.headers : undefined);
  const plain = asked as Record<string, string> | undefined;
  const ua = asked instanceof Headers ? asked.get('user-agent') : plain?.['User-Agent'] ?? plain?.['user-agent'];
  if (ua) headers['user-agent'] = ua;
  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : new Uint8Array(await req.arrayBuffer());
  const wire: Wire = { url: req.url, method: req.method, headers, body: body ? b64(body) : undefined };
  const r: Answer = (window as any).PalmServiceBridge
    ? await luna(wire)
    : await (await nativeFetch('/proxy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(wire) })).json();
  return new Response(r.status === 204 || r.status === 304 ? null : (unb64(r.body) as unknown as BodyInit), { status: r.status, headers: r.headers });
}

Platform.shim.fetch = proxied as any;
