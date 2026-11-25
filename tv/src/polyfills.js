// What youtubei.js needs from a browser and React Native's engine lacks (see ytjs.dev, React Native).
// Imported first by index.js: youtubei.js reads these globals when it loads.
// crypto.getRandomValues (Hermes has no crypto; the TV-code login needs it), from the platform.
import 'react-native-get-random-values';
import 'event-target-polyfill';
import 'web-streams-polyfill';
import 'text-encoding-polyfill';
import 'react-native-url-polyfill/auto';
import { decode, encode } from 'base-64';
if (!global.btoa) global.btoa = encode;
if (!global.atob) global.atob = decode;
if (!global.CustomEvent) {
  global.CustomEvent = class CustomEvent extends Event {
    constructor(type, params = {}) {
      super(type, params);
      this.detail = params.detail;
    }
  };
}
// Hermes has no structuredClone; youtubei.js only clones plain data (JSON-like objects).
if (!global.structuredClone) {
  global.structuredClone = value => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
}
// youtubei.js calls crypto.randomUUID() when crypto exists.
if (!global.crypto.randomUUID) {
  global.crypto.randomUUID = () => {
    const b = global.crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };
}
