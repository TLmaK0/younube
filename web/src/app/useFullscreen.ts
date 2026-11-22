import { useEffect, useMemo, useState, type RefObject } from 'react';

export function useFullscreen(box: RefObject<HTMLDivElement>) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, [box]);
  const toggle = useMemo(
    () => () =>
      void (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen()),
    [box],
  );
  return { full, toggle };
}
