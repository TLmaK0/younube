import { useLayoutEffect, useState, type RefObject } from 'react';

// Whether a clamped element hides part of its content (to offer "Leer más" only when it does).
export function useOverflow(ref: RefObject<HTMLElement | null>, content: unknown): boolean {
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    setOver(!!el && el.scrollHeight > el.clientHeight + 1);
  }, [ref, content]);
  return over;
}
