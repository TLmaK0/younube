import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ageSeconds } from '../src/library/age.js';
import * as c from '../src/library/changes.js';
import { emptyLibrary, LibraryStore } from '../src/library/store.js';
import { channelRef, title, videoCard } from '../src/library/validate.js';

const v = (id: string) => videoCard({ id, title: id });
const ch = { id: 'UCLA_DiR1FfKNvjuUpBHmylQ', name: 'NASA' };

describe('library changes', () => {
  it('subscribes once, newest first, and unsubscribes', () => {
    let lib = c.subscribe(ch)(emptyLibrary());
    lib = c.subscribe(ch)(lib);
    expect(lib.subscriptions).toHaveLength(1);
    expect(c.unsubscribe(ch.id)(lib).subscriptions).toEqual([]);
  });

  it('keeps history newest first without duplicates, and clears it', () => {
    let lib = c.watched(v('aaaaaaaaaaa'), 1)(emptyLibrary());
    lib = c.watched(v('bbbbbbbbbbb'), 2)(lib);
    lib = c.watched(v('aaaaaaaaaaa'), 3)(lib);
    expect(lib.history.map((h) => [h.id, h.watchedAt])).toEqual([
      ['aaaaaaaaaaa', 3],
      ['bbbbbbbbbbb', 2],
    ]);
    expect(c.forget('aaaaaaaaaaa')(lib).history).toHaveLength(1);
    expect(c.clearHistory()(lib).history).toEqual([]);
  });

  it('adds to and removes from watch later and liked, and manages playlists', () => {
    const lib = c.addTo('liked', v('aaaaaaaaaaa'))(emptyLibrary());
    expect(c.removeFrom('liked', 'aaaaaaaaaaa')(lib).liked).toEqual([]);
    let p = c.createPlaylist('Mix', 'p1')(lib);
    p = c.addToPlaylist('p1', v('bbbbbbbbbbb'))(p);
    p = c.addToPlaylist('p2', v('ccccccccccc'))(p);
    expect(p.playlists[0]?.videos.map((x) => x.id)).toEqual(['bbbbbbbbbbb']);
    expect(c.removeFromPlaylist('p1', 'bbbbbbbbbbb')(p).playlists[0]?.videos).toEqual([]);
    expect(c.deletePlaylist('p1')(p).playlists).toEqual([]);
    expect(c.createPlaylist('x')(lib).playlists[0]?.id).toMatch(/-/);
  });
});

describe('validation of what the browser sends', () => {
  it('keeps known fields of a valid card and refuses bad ids', () => {
    const card = videoCard({
      id: 'aaaaaaaaaaa',
      title: 'T',
      thumbnail: 'javascript:x',
      channel: ch,
      extra: 1,
    });
    expect(card).toMatchObject({
      id: 'aaaaaaaaaaa',
      thumbnail: 'https://i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg',
      channel: ch,
    });
    expect(card).not.toHaveProperty('extra');
    expect(() => videoCard({ id: '../etc' })).toThrow();
    expect(() => channelRef(null)).toThrow();
    expect(() => title({ title: '  ' })).toThrow();
    expect(title({ title: ' Mix ' })).toBe('Mix');
  });
});

describe('ageSeconds', () => {
  it('reads Spanish and English relative ages', () => {
    expect(ageSeconds('hace 3 días')).toBe(3 * 86400);
    expect(ageSeconds('Emitido hace 2 a')).toBe(2 * 31536000);
    expect(ageSeconds('5 minutes ago')).toBe(300);
    expect(ageSeconds('hace 1 semana')).toBeLessThan(ageSeconds('hace 2 meses'));
    expect(ageSeconds(undefined)).toBe(Number.MAX_SAFE_INTEGER);
    expect(ageSeconds('hace 3 lunas')).toBe(Number.MAX_SAFE_INTEGER);
  });
});

describe('LibraryStore', () => {
  it('starts empty, writes atomically, survives a new instance and serialises writes', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'lib-')), 'deep', 'state.json');
    const store = new LibraryStore(file);
    expect(await store.read()).toEqual(emptyLibrary());
    await Promise.all([store.update(c.subscribe(ch)), store.update(c.addTo('liked', v('aaaaaaaaaaa')))]);
    const again = await new LibraryStore(file).read();
    expect([again.subscriptions.length, again.liked.length]).toEqual([1, 1]);
    expect(JSON.parse(readFileSync(file, 'utf8')).subscriptions[0].id).toBe(ch.id);
  });

  it('fills fields missing from an older file and refuses an unreadable one out loud', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'lib-')), 'state.json');
    writeFileSync(file, '{"liked":[]}');
    expect((await new LibraryStore(file).read()).playlists).toEqual([]);
    await expect(new LibraryStore(mkdtempSync(join(tmpdir(), 'lib-'))).read()).rejects.toThrow();
  });
});
