// Splits plain text into runs so URLs, #hashtags and timestamps in descriptions and comments
// become links.
export type Run =
  | { kind: 'text'; text: string }
  | { kind: 'url'; text: string }
  | { kind: 'hashtag'; text: string; tag: string }
  | { kind: 'time'; text: string; seconds: number };

const pattern =
  /(https?:\/\/[^\s]+)|(?<![\p{L}\p{N}_&])#([\p{L}\p{N}_]*\p{L}[\p{L}\p{N}_]*)|(\b(?:\d{1,2}:)?\d{1,2}:\d{2}\b)/gu;

export function toSeconds(stamp: string): number {
  return stamp.split(':').reduce((acc, part) => acc * 60 + Number(part), 0);
}

function match(m: RegExpExecArray): Run {
  if (m[1]) return { kind: 'url', text: m[1] };
  if (m[2]) return { kind: 'hashtag', text: m[0], tag: m[2] };
  return { kind: 'time', text: m[0], seconds: toSeconds(m[0]) };
}

export function runs(text: string): Run[] {
  const out: Run[] = [];
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    if (m.index > last) out.push({ kind: 'text', text: text.slice(last, m.index) });
    out.push(match(m as RegExpExecArray));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) });
  return out;
}

// 19515013 → "19 M" (es) / "19M" (en), 1234 → "1,2 K": YouTube's compact counts, which truncate
// and keep a decimal only below 10.
// roundingMode is ES2023 Intl, which every supported browser and Node 22 implement; TypeScript's lib lags.
type CompactOptions = Intl.NumberFormatOptions & { roundingMode: 'trunc' };

export function compact(n: number | undefined, lang: string): string {
  if (n === undefined) return '';
  const format = (digits: number) => {
    const options: CompactOptions = {
      notation: 'compact',
      maximumFractionDigits: digits,
      roundingMode: 'trunc',
    };
    return new Intl.NumberFormat(lang, options).format(n);
  };
  const whole = format(0);
  return /\d\d/.test(whole) ? whole : format(1);
}
