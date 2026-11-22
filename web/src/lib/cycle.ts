/** The choice after `current` in `list`, wrapping round: what one press of OK on a TV setting picks. */
export function cycle<T>(list: readonly T[], current: T): T {
  return list[(list.indexOf(current) + 1) % list.length] as T;
}
