import { describe, expect, it } from 'vitest';
import { ApiFailure, query, reasonOf, request, requestText } from '../src/lib/api';

const respond = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status });

describe('request', () => {
  it('returns the json body on success', async () => {
    expect(await request('/x', undefined, respond(200, { a: 1 }))).toEqual({ a: 1 });
  });

  it('turns an API error body into its reason code', async () => {
    await expect(request('/x', undefined, respond(410, { error: 'expired' }))).rejects.toMatchObject({
      reason: 'expired',
    });
  });

  it('calls an unknown or unreadable error body upstream', async () => {
    await expect(request('/x', undefined, respond(500, { error: 'weird' }))).rejects.toMatchObject({
      reason: 'upstream',
    });
    const html = async () => new Response('<html>', { status: 502 });
    await expect(request('/x', undefined, html)).rejects.toMatchObject({ reason: 'upstream' });
  });

  it('reads a text body with the same reason codes', async () => {
    const vtt = async () => new Response('WEBVTT');
    expect(await requestText('/x', vtt)).toBe('WEBVTT');
    await expect(requestText('/x', respond(404, { error: 'not_found' }))).rejects.toMatchObject({
      reason: 'not_found',
    });
  });

  it('calls a refused connection a network failure', async () => {
    const down = async () => {
      throw new TypeError('fetch failed');
    };
    await expect(request('/x', undefined, down)).rejects.toMatchObject({ reason: 'network' });
  });
});

describe('helpers', () => {
  it('reads the reason of any error', () => {
    expect(reasonOf(new ApiFailure('not_found'))).toBe('not_found');
    expect(reasonOf(new Error('x'))).toBe('network');
  });

  it('builds a query string skipping empty values', () => {
    expect(query({ q: 'a b', type: undefined, cont: '' })).toBe('?q=a+b');
    expect(query({})).toBe('');
  });
});
