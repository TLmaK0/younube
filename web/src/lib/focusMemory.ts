// Which element had focus on each TV page, so coming back to a page puts focus where it was.
// Keyed by path + query; bounded so a long session does not grow it forever.
export class FocusMemory {
  private readonly ids = new Map<string, string>();

  constructor(private readonly size = 50) {}

  remember(page: string, id: string): void {
    this.ids.delete(page);
    this.ids.set(page, id);
    if (this.ids.size > this.size) this.ids.delete(this.ids.keys().next().value as string);
  }

  recall(page: string): string | undefined {
    return this.ids.get(page);
  }
}
