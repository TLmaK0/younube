// What youtubei.js needs from a browser and React Native's engine lacks (see ytjs.dev, React Native).
// Imported first by index.js: youtubei.js reads these globals when it loads.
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
