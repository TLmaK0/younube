// The app's language (#107): English when the device's is English, Spanish otherwise. Every text the
// app writes itself is here, once per language; YouTube's own texts come in the same language (hl).
// On the web, ?lang=en or ?lang=es overrides the browser's language.
import { I18nManager, Platform } from 'react-native';

function deviceLocale(): string {
  if (Platform.OS === 'web') {
    const asked = new URLSearchParams((globalThis as any).location?.search ?? '').get('lang');
    if (asked) return asked;
  }
  try {
    const id = (I18nManager as any).getConstants?.().localeIdentifier;
    if (id) return id;
  } catch {}
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return 'es';
  }
}

export const LANG: 'es' | 'en' = /^en/i.test(deviceLocale()) ? 'en' : 'es';
/** For numbers and for the speech recognizer. */
export const LOCALE = LANG === 'en' ? 'en-US' : 'es-ES';

const es = {
  live: 'EN DIRECTO',
  // the rail
  search: 'Buscar',
  home: 'Inicio',
  shorts: 'Shorts',
  subscriptions: 'Suscripciones',
  library: 'Mi biblioteca',
  gaming: 'Videojuegos',
  liveTopic: 'Directo',
  podcasts: 'Pódcasts',
  music: 'Música',
  news: 'Noticias',
  sports: 'Deportes',
  settings: 'Configuración',
  signIn: 'Iniciar sesión',
  // login
  loginTitle: 'Inicia sesión en YouNube',
  loginGoTo: 'En tu móvil u ordenador, ve a',
  loginEnter: 'e introduce este código',
  loginScan: 'O escanea este código con el móvil',
  signedOut: 'Inicia sesión para ver tus suscripciones, tu historial y tus listas.',
  // pages and menus
  nothingHere: 'No hay nada aquí todavía.',
  moreShorts: 'Más Shorts',
  play: 'Reproducir',
  open: 'Abrir',
  subscribe: 'Suscribirse',
  subscribed: 'Suscrito',
  subscribedTo: (name: string) => 'Suscrito a ' + name,
  theChannel: 'el canal',
  unsubscribed: 'Suscripción cancelada',
  failed: (why: string) => 'No se pudo: ' + why,
  noPlaylists: 'No tienes listas de reproducción',
  saveTo: 'Guardar en…',
  savedTo: (list: string) => 'Guardado en ' + list,
  removedFrom: (list: string) => 'Quitado de ' + list,
  saveWatchLater: 'Guardar en Ver más tarde',
  savedWatchLater: 'Guardado en Ver más tarde',
  removedWatchLater: 'Quitado de Ver más tarde',
  notInterestedDone: 'De acuerdo: verás menos vídeos como este',
  dontRecommendDone: 'De acuerdo: no te recomendaremos este canal',
  added: 'Añadido',
  done: 'Hecho',
  // search
  speakNow: 'Habla ahora…',
  space: 'ESPACIO',
  clear: 'BORRAR',
  searchKey: 'BUSCAR',
  // the player
  liked: 'Te gusta este vídeo',
  disliked: 'No te gusta este vídeo',
  ratingRemoved: 'Valoración quitada',
  noCaptions: 'Este vídeo no tiene subtítulos',
  captionsFailed: (why: string) => 'No se pudieron cargar los subtítulos: ' + why,
  dubbed: 'Doblado',
  views: (n: string) => n + ' visualizaciones',
  cannotPlay: 'Este vídeo no se puede reproducir',
  noAnswer: 'YouTube no responde, inténtalo de nuevo',
  noHls: 'Este navegador no reproduce HLS',
  cannotPlayBecause: (why: string) => 'No se puede reproducir (' + why + ')',
  captionsStatus: (status: number) => 'Subtítulos: ' + status,
  notYet: 'Esta acción aún no está en YouNube',
  // the player's settings
  quality: 'Calidad',
  currentQuality: 'Calidad del vídeo actual',
  auto: 'Automática',
  max: (q: string) => 'Máxima: ' + q,
  captions: 'Subtítulos',
  captionsOn: 'Activados',
  captionsOff: 'Desactivados',
  audioTrack: 'Pista de audio',
  speed: 'Velocidad',
  speedTitle: 'Velocidad del vídeo',
  normal: 'Normal',
  decimal: ',',
  loop: 'Repetir',
  // Configuración
  account: 'CUENTA',
  playback: 'REPRODUCCIÓN',
  about: 'INFORMACIÓN',
  signedInText: 'Has iniciado sesión con tu cuenta de Google.',
  signOut: 'Cerrar sesión',
  signInText: 'Con un código, desde el móvil o el ordenador: tus suscripciones, tu historial y tus listas.',
  autoplay: 'Reproducción automática del siguiente vídeo',
  autoplayText: 'Cuando termine un vídeo, reproducir otro automáticamente',
  on: 'Activado',
  off: 'Desactivado',
  previews: 'Vistas previas',
  previewsText: 'Reproducir los vídeos al detenerte en ellos',
  previewsOn: 'Activadas',
  previewsOff: 'Desactivadas',
  videoQuality: 'Calidad de vídeo',
  videoQualityText: 'La calidad más alta que usará YouNube en esta tele',
  videoQualityNote: 'Automática elige según tu conexión.',
  version: 'Versión',
};

export type Texts = typeof es;

const en: Texts = {
  live: 'LIVE',
  search: 'Search',
  home: 'Home',
  shorts: 'Shorts',
  subscriptions: 'Subscriptions',
  library: 'Library',
  gaming: 'Gaming',
  liveTopic: 'Live',
  podcasts: 'Podcasts',
  music: 'Music',
  news: 'News',
  sports: 'Sports',
  settings: 'Settings',
  signIn: 'Sign in',
  loginTitle: 'Sign in to YouNube',
  loginGoTo: 'On your phone or computer, go to',
  loginEnter: 'and enter this code',
  loginScan: 'Or scan this code with your phone',
  signedOut: 'Sign in to see your subscriptions, history and playlists.',
  nothingHere: 'Nothing here yet.',
  moreShorts: 'More Shorts',
  play: 'Play',
  open: 'Open',
  subscribe: 'Subscribe',
  subscribed: 'Subscribed',
  subscribedTo: (name: string) => 'Subscribed to ' + name,
  theChannel: 'the channel',
  unsubscribed: 'Unsubscribed',
  failed: (why: string) => "Couldn't do it: " + why,
  noPlaylists: 'You have no playlists',
  saveTo: 'Save to…',
  savedTo: (list: string) => 'Saved to ' + list,
  removedFrom: (list: string) => 'Removed from ' + list,
  saveWatchLater: 'Save to Watch later',
  savedWatchLater: 'Saved to Watch later',
  removedWatchLater: 'Removed from Watch later',
  notInterestedDone: "OK: you'll see fewer videos like this",
  dontRecommendDone: "OK: we won't recommend this channel",
  added: 'Added',
  done: 'Done',
  speakNow: 'Speak now…',
  space: 'SPACE',
  clear: 'CLEAR',
  searchKey: 'SEARCH',
  liked: 'You like this video',
  disliked: "You don't like this video",
  ratingRemoved: 'Rating removed',
  noCaptions: 'This video has no captions',
  captionsFailed: (why: string) => "Couldn't load the captions: " + why,
  dubbed: 'Dubbed',
  views: (n: string) => n + ' views',
  cannotPlay: "This video can't be played",
  noAnswer: "YouTube isn't answering, try again",
  noHls: "This browser doesn't play HLS",
  cannotPlayBecause: (why: string) => "Can't play it (" + why + ')',
  captionsStatus: (status: number) => 'Captions: ' + status,
  notYet: "This action isn't in YouNube yet",
  quality: 'Quality',
  currentQuality: 'Quality for current video',
  auto: 'Auto',
  max: (q: string) => 'Max: ' + q,
  captions: 'Captions',
  captionsOn: 'On',
  captionsOff: 'Off',
  audioTrack: 'Audio track',
  speed: 'Speed',
  speedTitle: 'Playback speed',
  normal: 'Normal',
  decimal: '.',
  loop: 'Loop',
  account: 'ACCOUNT',
  playback: 'PLAYBACK',
  about: 'ABOUT',
  signedInText: "You're signed in with your Google account.",
  signOut: 'Sign out',
  signInText: 'With a code, from your phone or computer: your subscriptions, history and playlists.',
  autoplay: 'Autoplay next video',
  autoplayText: 'When a video ends, play another one automatically',
  on: 'On',
  off: 'Off',
  previews: 'Previews',
  previewsText: 'Play videos when you rest on them',
  previewsOn: 'On',
  previewsOff: 'Off',
  videoQuality: 'Video quality',
  videoQualityText: 'The highest quality YouNube will use on this TV',
  videoQualityNote: 'Auto chooses based on your connection.',
  version: 'Version',
};

export const TEXTS = { es, en };
export const t: Texts = TEXTS[LANG];

/**
 * YouTube's menu entries, in either language, that the app recognises by their text: the entry
 * that plays (shown once, as the first), Watch later, and what a done action then says.
 */
export const MENU = {
  play: /^(reproducir|play)$/i,
  watchLater: /más tarde|watch later/i,
  save: /^(guardar|save)\b/i,
  remove: /^(quitar|remove)\b/i,
  notInterested: /no me interesa|not interested/i,
  dontRecommend: /no recomendar|don.t recommend/i,
  add: /^(añadir|add)\b/i,
};
