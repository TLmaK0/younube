// Splits plain text into runs so URLs and timestamps in descriptions and comments become links.
export type Run =
  | { kind: 'text'; text: string }
  | { kind: 'url'; text: string }
  | { kind: 'time'; text: string; seconds: number };

const pattern = /(https?:\/\/[^\s]+)|(\b(?:\d{1,2}:)?\d{1,2}:\d{2}\b)/g;

export function toSeconds(stamp: string): number {
  return stamp.split(':').reduce((acc, part) => acc * 60 + Number(part), 0);
}

function match(m: RegExpExecArray): Run {
  return m[1] ? { kind: 'url', text: m[1] } : { kind: 'time', text: m[0], seconds: toSeconds(m[0]) };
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

// 19515013 → "19 M" (es) / "19M" (en), YouTube's compact counts.
export function compact(n: number | undefined, lang: string): string {
  if (n === undefined) return '';
  return new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}
