// "hace 3 días" / "3 days ago" / "Emitido hace 2 a" → seconds ago, to order a merged feed the way
// YouTube does. Unknown text sorts last.
const units: [RegExp, number][] = [
  [/^(s|seg|segundos?|seconds?)$/, 1],
  [/^(min|minutos?|minutes?)$/, 60],
  [/^(h|horas?|hours?)$/, 3600],
  [/^(d|días?|dias?|days?)$/, 86400],
  [/^(sem|semanas?|weeks?)$/, 604800],
  [/^(mes|meses|months?)$/, 2592000],
  [/^(a|años?|anos?|years?)$/, 31536000],
];

export function ageSeconds(text: string | undefined): number {
  const m = /(\d+)\s*([a-záéíóúñ]+)/i.exec(text ?? '');
  if (!m) return Number.MAX_SAFE_INTEGER;
  const unit = units.find(([re]) => re.test((m[2] as string).toLowerCase()));
  return unit ? Number(m[1]) * unit[1] : Number.MAX_SAFE_INTEGER;
}
