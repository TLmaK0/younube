import type { ReactNode } from 'react';
import { useT } from '../app/context';
import type { TextKey } from '../lib/i18n';

/** A TV page: still loading (`ready` false), empty (`empty` set), or its content. */
export function TvPage(props: { id: string; ready: boolean; empty?: TextKey; children?: ReactNode }) {
  const t = useT();
  if (!props.ready)
    return (
      <div className="tv-page">
        <div className="spinner" />
      </div>
    );
  return (
    <div className="tv-page" data-testid={`tv-${props.id}`}>
      {props.empty ? <p className="tv-empty">{t(props.empty)}</p> : props.children}
    </div>
  );
}
