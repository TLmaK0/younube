import { randomUUID } from 'node:crypto';

// InnerTube continuations are objects with methods, not strings, so the HTTP API hands out an
// opaque token and keeps the object here. Bounded: the oldest token is forgotten first.
export class ContinuationStore<T> {
  private readonly entries = new Map<string, T>();

  constructor(private readonly limit = 500) {}

  put(value: T): string {
    const token = randomUUID();
    this.entries.set(token, value);
    if (this.entries.size > this.limit) this.entries.delete(this.entries.keys().next().value as string);
    return token;
  }

  take(token: string): T | undefined {
    return this.entries.get(token);
  }
}
