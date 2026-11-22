import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { Card, HashtagPage } from '../../../server/src/types';
import { useApp, useT } from '../app/context';
import { usePaged } from '../app/usePaged';
import { Grid } from '../components/Grid';
import { PagedList } from '../components/PagedList';
import { hashtagFirst, hashtagMore } from '../lib/endpoints';

function useHashtag(tag: string) {
  const { restricted } = useApp();
  const [head, setHead] = useState<HashtagPage>();
  const first = useCallback(
    () => hashtagFirst(tag, restricted).then((p) => (setHead(p), p)),
    [tag, restricted],
  );
  const paged = usePaged<Card>(first, hashtagMore, `${tag}|${restricted}`);
  return { head: head?.tag === tag ? head : undefined, paged };
}

function Head({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="hashtag-head">
      <h1>{title}</h1>
      {subtitle && <p className="meta">{subtitle}</p>}
    </header>
  );
}

// /hashtag/:tag — YouTube's header ("#music", its counts) over the grid of tagged videos.
export function Hashtag() {
  const t = useT();
  const tag = useParams().tag ?? '';
  const { head, paged } = useHashtag(tag);
  return (
    <div className="home hashtag" data-testid="hashtag">
      <Head title={head?.title ?? `#${tag}`} subtitle={head?.subtitle} />
      <PagedList paged={paged} empty={t('hashtag.empty')}>
        <Grid cards={paged.items.filter((c) => c.kind === 'video')} />
      </PagedList>
    </div>
  );
}
