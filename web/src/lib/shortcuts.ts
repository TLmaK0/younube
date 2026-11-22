import type { TextKey } from './i18n';

// What the "Combinaciones de teclas" dialog lists: the player's shortcuts (usePlayerKeys) and the
// general ones, grouped as YouTube groups them.
export interface Shortcut {
  keys: string[];
  label: TextKey;
}

export const shortcutGroups: { title: TextKey; items: Shortcut[] }[] = [
  {
    title: 'keys.playback',
    items: [
      { keys: ['k'], label: 'keys.toggle' },
      { keys: ['j'], label: 'keys.back10' },
      { keys: ['l'], label: 'keys.fwd10' },
      { keys: ['←'], label: 'keys.back5' },
      { keys: ['→'], label: 'keys.fwd5' },
      { keys: ['↑'], label: 'keys.volUp' },
      { keys: ['↓'], label: 'keys.volDown' },
      { keys: ['m'], label: 'keys.mute' },
    ],
  },
  {
    title: 'keys.general',
    items: [
      { keys: ['f'], label: 'keys.fullscreen' },
      { keys: ['t'], label: 'keys.theater' },
      { keys: ['/'], label: 'keys.search' },
      { keys: ['Esc'], label: 'keys.close' },
    ],
  },
];
