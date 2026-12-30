// The anonymous visitor id the player is asked with (#103). It has to be one YouTube issued: with one
// made up on the device, or with none, YouTube answers "Inicia sesión para confirmar que no eres un
// bot" for almost every video (seen 2026-12-15, measured again 2026-12-30), signed in or not.

const ATTEMPTS = 3;
const TIMEOUT = 8000;
const PAUSE = 500;

let issued: Promise<string> | null = null;
let current: string | undefined; // what `issued` brought

/** The id in use, asked for once; `refused` is one that no longer serves, to be replaced. */
function visitor(ask: () => Promise<string>, refused?: string): Promise<string> {
  // Compared with the one in use: several videos refused at once share the one replacement.
  if (refused !== undefined && refused === current) issued = null;
  if (!issued) {
    current = undefined;
    const mine = retried(ask);
    issued = mine;
    mine.then(
      id => {
        if (issued === mine) current = id;
      },
      // A failure isn't kept: the next video asks again.
      () => {
        if (issued === mine) issued = null;
      },
    );
  }
  return issued;
}

async function retried(ask: () => Promise<string>): Promise<string> {
  for (let n = 1; ; n++) {
    try {
      return await timed(ask());
    } catch (e: any) {
      console.warn(`visitor id ${n}/${ATTEMPTS}:`, String(e?.message ?? e));
      if (n === ATTEMPTS) throw e;
      await new Promise<void>(r => setTimeout(r, PAUSE * n));
    }
  }
}

function timed<T>(p: Promise<T>): Promise<T> {
  let timer: any;
  const late = new Promise<never>((_, no) => {
    timer = setTimeout(() => no(new Error('no answer in ' + TIMEOUT + ' ms')), TIMEOUT);
  });
  return Promise.race([p, late]).finally(() => clearTimeout(timer));
}

const needsLogin = (r: any) => r?.playabilityStatus?.status === 'LOGIN_REQUIRED';

/** Whether the answer is the bot check; an age-restricted video is LOGIN_REQUIRED too, and isn't one. */
export const isBotCheck = (r: any) => needsLogin(r) && /\bbot\b/i.test(r.playabilityStatus.reason ?? '');

/**
 * The player's answer, always asked with an issued id; if YouTube refuses it, once more with a new
 * one. Throws when YouTube issues none: asking without it would only bring the bot check.
 */
export async function withVisitor(ask: () => Promise<string>, player: (visitorData: string) => Promise<any>): Promise<any> {
  const id = await visitor(ask);
  const r = await player(id);
  if (!needsLogin(r)) return r;
  console.warn('player refused the visitor id:', r.playabilityStatus.reason);
  const other = await visitor(ask, id).catch(() => null);
  return other ? player(other) : r;
}
