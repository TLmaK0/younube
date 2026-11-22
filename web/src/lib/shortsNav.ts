// Which short a gesture leads to: the neighbour in the feed, or nothing at either end.
export function neighbour(ids: string[], current: string, step: 1 | -1): string | undefined {
  const at = ids.indexOf(current);
  if (at < 0) return step === 1 ? ids[0] : undefined;
  return ids[at + step];
}

const keys: Record<string, 1 | -1> = { ArrowDown: 1, ArrowUp: -1 };

function wheel(deltaY = 0): 1 | -1 | undefined {
  if (Math.abs(deltaY) <= 40) return undefined;
  return deltaY > 0 ? 1 : -1;
}

export function stepFor(key: string, deltaY?: number): 1 | -1 | undefined {
  return keys[key] ?? wheel(deltaY);
}

// A short that cannot play anywhere is skipped, like YouTube's feed never parks on one. The sign-in
// wall is NOT skippable: it applies to every short, so skipping would spin through the whole feed.
export function skippable(reason: string): boolean {
  return reason === 'unavailable' || reason === 'not_found';
}
