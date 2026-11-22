import { memo } from '../lib/memo';
import { channelOf, homeOf, searchFirst, type HomeChip } from '../lib/endpoints';
import { tvCards } from '../lib/tvPlayer';

// Rows are remembered for the session: coming back from the player finds the same cards in the
// same places, so focus can return to the card that was opened.
export const homeRow = memo((chip: string) =>
  homeOf(chip as HomeChip).then((page) => tvCards(page.items, chip === 'live')),
);

export const searchRow = memo((q: string) => searchFirst(q, 'all').then((page) => tvCards(page.items)));

export const channelVideos = memo((ref: string) =>
  channelOf(ref, 'videos').then((page) => ({ header: page.header, items: tvCards(page.items) })),
);
