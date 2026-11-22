// Deliberate gate violation (complexity 6) so the CI gate is SEEN red once; removed by the next commit.
export function red(a: number): number {
  if (a === 1) return 1;
  if (a === 2) return 2;
  if (a === 3) return 3;
  if (a === 4) return 4;
  if (a === 5) return 5;
  return 0;
}
