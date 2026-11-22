import type { ReactNode } from 'react';
import type { Paged } from '../app/usePaged';
import { Failure } from './Failure';
import { Sentinel } from './Sentinel';

export function PagedFooter<T>({ paged }: { paged: Paged<T> }) {
  if (paged.failure) return <Failure reason={paged.failure} retry={paged.more} />;
  if (paged.loading) return <div className="spinner" aria-busy="true" />;
  return paged.done ? null : <Sentinel onVisible={paged.more} />;
}

export function PagedList<T>({
  paged,
  children,
  empty,
}: {
  paged: Paged<T>;
  children: ReactNode;
  empty: string;
}) {
  const nothing = !paged.loading && !paged.failure && paged.items.length === 0;
  return (
    <>
      {children}
      {nothing ? <p className="empty">{empty}</p> : <PagedFooter paged={paged} />}
    </>
  );
}
