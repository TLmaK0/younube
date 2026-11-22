// Finished (VOD) HLS playlists never change, and googlevideo's manifest host answers 429 when the
// same playlists are asked for again and again (measured: parallel players, page reloads). Each
// rewritten playlist that carries #EXT-X-ENDLIST is kept; a live one, which grows, never is.
export class PlaylistCache {
  private readonly entries = new Map<string, { text: string; until: number }>();

  constructor(
    private readonly ttlMs = 30 * 60_000,
    private readonly max = 500,
    private readonly now: () => number = Date.now,
  ) {}

  get(url: string): string | undefined {
    const hit = this.entries.get(url);
    return hit && hit.until > this.now() ? hit.text : undefined;
  }

  put(url: string, text: string): void {
    if (!text.includes('#EXT-X-ENDLIST')) return;
    if (this.entries.size >= this.max) this.entries.clear();
    this.entries.set(url, { text, until: this.now() + this.ttlMs });
  }
}
