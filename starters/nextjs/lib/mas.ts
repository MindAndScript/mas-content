import { cacheLife, cacheTag } from 'next/cache';
import { createClient, type ContentClient } from '@mindandscript/content';
import type { SeoOptions } from '@mindandscript/content/seo';
import { site } from '@/site.config';

/** Every cached call carries this tag; the webhook route refreshes it. */
export const CONTENT_TAG = 'mas-content';

let client: ContentClient | undefined;

function mas(): ContentClient {
  const apiKey = process.env.MAS_API_KEY;
  if (!apiKey) {
    throw new Error(
      'MAS_API_KEY is not set. Copy .env.example to .env.local and paste a key from the API keys page of your MAS for Business workspace.'
    );
  }
  client ??= createClient({
    apiKey,
    // Only for testing against a mock server.
    baseUrl: process.env.MAS_API_URL || undefined,
    // 'use cache' below does the caching. Without this, Next.js also keeps raw responses
    // in .next/cache, and a deploy soon after an edit could build with the old version.
    requestInit: { cache: 'no-store' },
  });
  return client;
}

/**
 * How long a result is reused. With a webhook, pages refresh as soon as a post
 * changes, so a day is safe; without one, they pick up changes within 5 minutes.
 */
function cached() {
  cacheTag(CONTENT_TAG);
  if (process.env.MAS_WEBHOOK_SECRET) {
    cacheLife({ stale: 300, revalidate: 86_400, expire: 604_800 });
  } else {
    cacheLife({ stale: 300, revalidate: 300, expire: 86_400 });
  }
}

export async function getOrg() {
  'use cache';
  cached();
  return mas().org();
}

export async function getPosts(page = 1, tag?: string) {
  'use cache';
  cached();
  return mas().posts.list({ page, tag, limit: site.postsPerPage });
}

/** The newest posts, up to 50: for the RSS feed and prerendering. */
export async function getLatestPosts() {
  'use cache';
  cached();
  return (await mas().posts.list({ limit: 50 })).data;
}

export async function getPost(slug: string) {
  'use cache';
  cached();
  return mas().posts.get(slug);
}

export async function getRelated(slug: string) {
  'use cache';
  cached();
  return mas().posts.related(slug, { limit: 3 });
}

export async function getTags() {
  'use cache';
  cached();
  return mas().tags();
}

export async function getSitemap() {
  'use cache';
  cached();
  return mas().sitemap();
}

/** The blog's name and public address, from site.config.ts or your workspace. */
export async function getSite() {
  const org = await getOrg();
  const url = (process.env.SITE_URL || org.website || 'http://localhost:3000').replace(/\/+$/, '');
  return { ...site, name: site.name || org.name, url, org };
}

/** This starter's URL for a post. Used for links, and for canonical links when your workspace has no URL template. */
export const postPath = (slug: string) => `/blog/${encodeURIComponent(slug)}`;

/** Tags are stored upper case; URLs use lower case. */
export const tagPath = (tag: string) => `/tags/${encodeURIComponent(tag.toLowerCase())}`;

export async function seoOptions(): Promise<SeoOptions> {
  const { name, url, locale, twitter } = await getSite();
  return {
    siteName: name,
    urlFor: (post) => url + postPath(post.slug),
    locale: locale.replace('-', '_'),
    twitterSite: twitter || undefined,
  };
}

export const formatDate = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat(site.locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso)) : '';
