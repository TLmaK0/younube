import { useCallback } from 'react';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { subscriptionFeed, type HomeChip } from '../../lib/endpoints';
import type { TextKey } from '../../lib/i18n';
import { homeRow } from '../loaders';
import { AsyncRow } from '../TvRow';

const topics: [HomeChip, TextKey][] = [
  ['all', 'tv.recommended'],
  ['music', 'nav.music'],
  ['gaming', 'nav.gaming'],
  ['news', 'nav.news'],
  ['sports', 'nav.sports'],
  ['live', 'nav.live'],
];

function TopicRow({ chip, label, first }: { chip: HomeChip; label: TextKey; first: boolean }) {
  const t = useT();
  const load = useCallback(() => homeRow(chip), [chip]);
  return <AsyncRow id={`home-${chip}`} title={t(label)} load={load} autofocus={first} />;
}

// The newest uploads of the local subscriptions come first, as on YouTube's TV home.
function SubscriptionsRow() {
  const t = useT();
  const subs = useLibrary().library?.subscriptions ?? [];
  const ids = subs.map((s) => s.id).join(',');
  const load = useCallback(() => subscriptionFeed(), []);
  if (!subs.length) return null;
  return (
    <AsyncRow key={ids} id="home-subscriptions" title={t('home.fromSubscriptions')} load={load} autofocus />
  );
}

export function TvHome() {
  const hasSubs = !!useLibrary().library?.subscriptions.length;
  return (
    <div className="tv-page" data-testid="tv-home">
      <SubscriptionsRow />
      {topics.map(([chip, label], i) => (
        <TopicRow key={chip} chip={chip} label={label} first={!i && !hasSubs} />
      ))}
    </div>
  );
}
