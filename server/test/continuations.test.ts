import { describe, expect, it } from 'vitest';
import { ContinuationStore } from '../src/continuations.js';
import { ApiError, toApiError } from '../src/errors.js';

describe('ContinuationStore', () => {
  it('returns what was put and forgets the oldest beyond its limit', () => {
    const store = new ContinuationStore<number>(2);
    const first = store.put(1);
    const second = store.put(2);
    store.put(3);
    expect(store.take(first)).toBeUndefined();
    expect(store.take(second)).toBe(2);
  });
});

describe('toApiError', () => {
  it('keeps an ApiError and turns anything else into upstream 502', () => {
    expect(toApiError(new ApiError('not_found', 404)).status).toBe(404);
    expect(toApiError(new Error('boom'))).toMatchObject({ reason: 'upstream', status: 502 });
  });
});
