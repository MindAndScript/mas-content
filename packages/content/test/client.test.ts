import { describe, expect, it, vi } from 'vitest';
import { ContentApiError, createClient } from '../src/index.js';
import { KEY } from './fixtures.js';

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

const setup = (...responses: (Response | Error)[]) => {
  const fetch = vi.fn(async (_url: URL, _init?: RequestInit) => {
    const next = responses.shift();
    if (!next) throw new Error('no more responses');
    if (next instanceof Error) throw next;
    return next;
  });
  return { fetch, client: createClient({ apiKey: KEY, fetch: fetch as unknown as typeof globalThis.fetch, retries: 2 }) };
};

describe('createClient', () => {
  it('rejects missing and malformed keys', () => {
    expect(() => createClient({ apiKey: '' })).toThrow(ContentApiError);
    expect(() => createClient({ apiKey: 'sk_live_123' })).toThrow(/does not look like/);
  });

  it('refuses to run in a browser unless allowed', () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', {});
    try {
      expect(() => createClient({ apiKey: KEY })).toThrow(/never from browser code/);
      expect(() => createClient({ apiKey: KEY, dangerouslyAllowBrowser: true })).not.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('requests', () => {
  it('sends the key as a Bearer header and the query string, never the key in the URL', async () => {
    const { fetch, client } = setup(json({ data: [], pagination: { total: 0, page: 2, pages: 0, hasMore: false } }));
    await client.posts.list({ page: 2, tag: 'news', q: '' });
    const [url, init] = fetch.mock.calls[0]!;
    expect(String(url)).toBe('https://api.mindandscript.com/content/v1/posts?page=2&tag=news');
    expect((init!.headers as Record<string, string>).Authorization).toBe(`Bearer ${KEY}`);
    expect(String(url)).not.toContain(KEY);
  });

  it('passes Next.js caching options through to fetch', async () => {
    const { fetch, client } = setup(json({ data: [] }));
    await client.tags({ next: { revalidate: 300, tags: ['mas'] } });
    expect((fetch.mock.calls[0]![1] as { next?: unknown }).next).toEqual({ revalidate: 300, tags: ['mas'] });
  });

  it('encodes slugs and returns null for an unknown post', async () => {
    const { fetch, client } = setup(json({ error: { code: 'not_found', message: 'No post with this slug.' } }, 404));
    expect(await client.posts.get('a b/c')).toBeNull();
    expect(String(fetch.mock.calls[0]![0])).toBe('https://api.mindandscript.com/content/v1/posts/a%20b%2Fc');
  });

  it('asks for json content when told to', async () => {
    const { fetch, client } = setup(json({ data: { slug: 'x' } }));
    await client.posts.get('x', { format: 'both' });
    expect(String(fetch.mock.calls[0]![0])).toMatch(/\/posts\/x\?format=both$/);
  });

  it('returns an empty list of related posts for an unknown slug', async () => {
    const { client } = setup(json({ error: { code: 'not_found', message: 'x' } }, 404));
    expect(await client.posts.related('nope')).toEqual([]);
  });

  it('walks every page in posts.all()', async () => {
    const { fetch, client } = setup(
      json({ data: [{ slug: 'a' }], pagination: { total: 2, page: 1, pages: 2, hasMore: true } }),
      json({ data: [{ slug: 'b' }], pagination: { total: 2, page: 2, pages: 2, hasMore: false } })
    );
    const posts = await client.posts.all({ tag: 'news' });
    expect(posts.map((p) => p.slug)).toEqual(['a', 'b']);
    expect(String(fetch.mock.calls[1]![0])).toContain('page=2&limit=50');
  });

  it('throws typed errors with the API code', async () => {
    const { client } = setup(json({ error: { code: 'key_revoked', message: 'This API key has been revoked.' } }, 403));
    await expect(client.org()).rejects.toMatchObject({ status: 403, code: 'key_revoked', message: 'This API key has been revoked.' });
  });

  it('retries 5xx and network errors, then succeeds', async () => {
    const { fetch, client } = setup(new TypeError('fetch failed'), json({}, 503), json({ data: [] }));
    expect(await client.sitemap()).toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('waits out a short rate limit', async () => {
    const { fetch, client } = setup(json({ error: { code: 'rate_limited', message: 'slow' } }, 429, { 'Retry-After': '0' }), json({ data: [] }));
    expect(await client.tags()).toEqual([]);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does not retry a monthly quota error', async () => {
    const { fetch, client } = setup(json({ error: { code: 'quota_exceeded', message: 'Monthly limit' } }, 429, { 'Retry-After': '86400' }));
    await expect(client.tags()).rejects.toMatchObject({ code: 'quota_exceeded', retryAfter: 86400 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('reports a network failure after the last retry', async () => {
    const { client } = setup(new TypeError('a'), new TypeError('b'), new TypeError('c'));
    await expect(client.tags()).rejects.toMatchObject({ status: 0, code: 'network_error' });
  });
});
