import { ContentApiError } from './errors.js';
import type {
  Organization,
  Post,
  PostFormat,
  PostList,
  PostSummary,
  SitemapEntry,
  Tag,
} from './types.js';

export const DEFAULT_BASE_URL = 'https://api.mindandscript.com/content/v1';
export const SDK_VERSION = '0.1.1';

const KEY_PATTERN = /^mns_(live|test)_[a-z0-9]{8}_[a-f0-9]{64}$/;
const MAX_LIMIT = 50;

export interface ClientOptions {
  /** A secret key from the MAS for Business portal: `mns_live_…` or `mns_test_…`. Server side only. */
  apiKey: string;
  /** Defaults to the production Content API. */
  baseUrl?: string;
  /** Retries for network errors, 5xx answers and short rate limits. Default 2. */
  retries?: number;
  /** Per attempt, in milliseconds. Default 10000. */
  timeoutMs?: number;
  /** A custom fetch, for tests or older runtimes. Defaults to the global fetch. */
  fetch?: typeof fetch;
  /**
   * Fetch options applied to every request, such as `{ next: { revalidate: 300 } }`
   * in Next.js. Per-call options are merged over these.
   */
  requestInit?: RequestOptions;
  /**
   * The Content API sends no CORS headers and a key in browser code is public.
   * Only set this for a trusted, non-public setting such as an Electron app.
   */
  dangerouslyAllowBrowser?: boolean;
}

/** Passed through to fetch. `next` is read by Next.js and ignored elsewhere. */
export interface RequestOptions {
  signal?: AbortSignal;
  cache?: RequestCache;
  next?: { revalidate?: number | false; tags?: string[] };
  headers?: Record<string, string>;
}

export interface ListPostsParams {
  page?: number;
  /** 1 to 50. Default 10. */
  limit?: number;
  /** Case does not matter. */
  tag?: string;
  /** Search in titles. */
  q?: string;
}

export interface GetPostParams {
  /** `html` (default), `json` for TipTap JSON, or `both`. */
  format?: PostFormat;
}

export interface ContentClient {
  posts: {
    /** One page of posts, newest first. */
    list(params?: ListPostsParams, options?: RequestOptions): Promise<PostList>;
    /** Every post across all pages, for `generateStaticParams` or `getStaticPaths`. */
    all(params?: Omit<ListPostsParams, 'page' | 'limit'>, options?: RequestOptions): Promise<PostSummary[]>;
    /** One full post, or `null` when no post has this slug (or it is a draft and the key is live). */
    get(slug: string, params?: GetPostParams, options?: RequestOptions): Promise<Post | null>;
    /** Up to 5 posts sharing a tag, topped up with the latest. Empty when the slug is unknown. */
    related(slug: string, params?: { limit?: number }, options?: RequestOptions): Promise<PostSummary[]>;
  };
  /** Tags with post counts, most used first. */
  tags(options?: RequestOptions): Promise<Tag[]>;
  /** Every published, indexable post's slug, canonical URL and last update. */
  sitemap(options?: RequestOptions): Promise<SitemapEntry[]>;
  /** Your organisation's name, logo, website and Powered-by link. */
  org(options?: RequestOptions): Promise<Organization>;
}

const isBrowser = () =>
  typeof (globalThis as { window?: unknown }).window !== 'undefined' &&
  typeof (globalThis as { document?: unknown }).document !== 'undefined';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const parseRetryAfter = (value: string | null): number | null => {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds);
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - Date.now()) / 1000));
};

/** Rate-limit waits longer than this are thrown instead of slept through. */
const MAX_RETRY_WAIT_S = 10;

export function createClient(options: ClientOptions): ContentClient {
  const apiKey = options.apiKey?.trim();
  if (!apiKey) {
    throw new ContentApiError(0, 'invalid_key', 'createClient needs an apiKey. Set it from an environment variable on your server.');
  }
  if (!KEY_PATTERN.test(apiKey)) {
    throw new ContentApiError(0, 'invalid_key', 'This does not look like a MAS for Business key (mns_live_… or mns_test_…).');
  }
  if (isBrowser() && !options.dangerouslyAllowBrowser) {
    throw new ContentApiError(
      0,
      'invalid_key',
      'The Content API key is secret: call it from your server (a server component, route handler or build step), never from browser code.'
    );
  }

  const baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
  const retries = Math.max(0, options.retries ?? 2);
  const timeoutMs = options.timeoutMs ?? 10_000;
  const doFetch = options.fetch ?? globalThis.fetch;
  if (typeof doFetch !== 'function') {
    throw new ContentApiError(0, 'network_error', 'No fetch available. Use Node 20 or later, or pass options.fetch.');
  }

  async function request<T>(path: string, query: Record<string, unknown> = {}, init: RequestOptions = {}): Promise<T> {
    const url = new URL(baseUrl + path);
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
    }

    const base = options.requestInit ?? {};
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...base.headers,
      ...init.headers,
      Authorization: `Bearer ${apiKey}`,
    };
    // Browsers refuse to set User-Agent; servers send ours so support can tell SDK traffic apart.
    if (!isBrowser()) headers['User-Agent'] = `mindandscript-content-js/${SDK_VERSION}`;

    let attempt = 0;
    for (;;) {
      const timeout = AbortSignal.timeout(timeoutMs);
      const callerSignal = init.signal ?? base.signal;
      const signal = callerSignal ? AbortSignal.any([callerSignal, timeout]) : timeout;
      const fetchInit: RequestInit & { next?: RequestOptions['next'] } = { method: 'GET', headers, signal };
      const cache = init.cache ?? base.cache;
      const next = init.next ?? base.next;
      if (cache) fetchInit.cache = cache;
      if (next) fetchInit.next = next;

      let res: Response;
      try {
        res = await doFetch(url, fetchInit);
      } catch (error) {
        if (callerSignal?.aborted) throw error;
        const timedOut = timeout.aborted;
        if (attempt < retries) {
          await sleep(backoff(attempt++));
          continue;
        }
        throw new ContentApiError(
          0,
          timedOut ? 'timeout' : 'network_error',
          timedOut ? `No answer from the Content API within ${timeoutMs} ms.` : `Could not reach the Content API: ${String((error as Error)?.message ?? error)}`
        );
      }

      if (res.ok) return (await res.json()) as T;

      const retryAfter = parseRetryAfter(res.headers.get('Retry-After'));
      let code = 'server_error';
      let message = `Content API answered ${res.status}.`;
      try {
        const body = (await res.json()) as { error?: { code?: string; message?: string } };
        if (body?.error?.code) code = body.error.code;
        if (body?.error?.message) message = body.error.message;
      } catch {
        // Not JSON, such as a proxy error page; keep the defaults.
      }

      const retryable =
        (res.status >= 500 && res.status !== 501) ||
        (res.status === 429 && code === 'rate_limited' && (retryAfter ?? 1) <= MAX_RETRY_WAIT_S);
      if (retryable && attempt < retries) {
        await sleep(retryAfter !== null ? retryAfter * 1000 : backoff(attempt));
        attempt++;
        continue;
      }
      throw new ContentApiError(res.status, code, message, retryAfter);
    }
  }

  const slugPath = (slug: string) => {
    if (!slug || typeof slug !== 'string') throw new ContentApiError(0, 'not_found', 'A post slug is required.');
    return `/posts/${encodeURIComponent(slug)}`;
  };

  const nullOn404 = async <T, F>(promise: Promise<T>, fallback: F): Promise<T | F> => {
    try {
      return await promise;
    } catch (error) {
      if (error instanceof ContentApiError && error.status === 404) return fallback;
      throw error;
    }
  };

  return {
    posts: {
      list: (params = {}, init) => request<PostList>('/posts', { ...params }, init),

      async all(params = {}, init) {
        const posts: PostSummary[] = [];
        for (let page = 1; ; page++) {
          const res = await request<PostList>('/posts', { ...params, page, limit: MAX_LIMIT }, init);
          posts.push(...res.data);
          if (!res.pagination.hasMore) return posts;
        }
      },

      get: (slug, params = {}, init) =>
        nullOn404(
          request<{ data: Post }>(slugPath(slug), { format: params.format }, init).then((r) => r.data),
          null
        ),

      related: (slug, params = {}, init) =>
        nullOn404(
          request<{ data: PostSummary[] }>(`${slugPath(slug)}/related`, { limit: params.limit }, init).then((r) => r.data),
          [] as PostSummary[]
        ),
    },
    tags: (init) => request<{ data: Tag[] }>('/tags', {}, init).then((r) => r.data),
    sitemap: (init) => request<{ data: SitemapEntry[] }>('/sitemap', {}, init).then((r) => r.data),
    org: (init) => request<{ data: Organization }>('/org', {}, init).then((r) => r.data),
  };
}

/** 300 ms, 600 ms, 1.2 s… with jitter, capped at 5 s. */
function backoff(attempt: number) {
  const ms = Math.min(5000, 300 * 2 ** attempt);
  return ms / 2 + Math.random() * (ms / 2);
}
