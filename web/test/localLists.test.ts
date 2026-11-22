import { describe, expect, it } from 'vitest';
import { isLocal, localList } from '../src/lib/localLists';

const lib = {
  subscriptions: [],
  history: [],
  watchLater: [],
  liked: [],
  playlists: [{ id: '0f8fad5b-d9cb-469f-a165-70867728950e', title: 'Mix', videos: [] }],
};

describe('local lists', () => {
  it('recognises WL, LL and our UUID playlists, not YouTube ids', () => {
    expect(['WL', 'LL', '0f8fad5b-d9cb-469f-a165-70867728950e'].every(isLocal)).toBe(true);
    expect(isLocal('PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI')).toBe(false);
  });

  it('resolves each kind, or nothing', () => {
    expect(localList(lib, 'WL')).toMatchObject({ kind: 'watchLater', titleKey: 'nav.watchLater' });
    expect(localList(lib, 'LL')).toMatchObject({ kind: 'liked' });
    expect(localList(lib, '0f8fad5b-d9cb-469f-a165-70867728950e')).toMatchObject({
      kind: 'playlist',
      title: 'Mix',
    });
    expect(localList(lib, '00000000-0000-0000-0000-000000000000')).toBeUndefined();
    expect(localList(undefined, 'WL')).toBeUndefined();
  });
});
