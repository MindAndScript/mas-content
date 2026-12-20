# @mindandscript/content

[![npm version](https://img.shields.io/npm/v/@mindandscript/content?color=D4145A&label=npm)](https://www.npmjs.com/package/@mindandscript/content)
[![CI](https://github.com/MindAndScript/mas-content/actions/workflows/ci.yml/badge.svg)](https://github.com/MindAndScript/mas-content/actions/workflows/ci.yml)
[![TypeScript types included](https://img.shields.io/npm/types/@mindandscript/content)](https://www.npmjs.com/package/@mindandscript/content)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](https://www.npmjs.com/package/@mindandscript/content?activeTab=dependencies)
[![License: MIT](https://img.shields.io/npm/l/@mindandscript/content)](https://github.com/MindAndScript/mas-content/blob/master/LICENSE)

**[API docs](https://mindandscript.com/developers)** · **[GitHub](https://github.com/MindAndScript/mas-content)** · **[Changelog](https://github.com/MindAndScript/mas-content/blob/master/packages/content/CHANGELOG.md)** · **[MAS for Business](https://mindandscript.com/business)**

The official client for the **MAS for Business Content API**. Fetch your organisation's posts, render them with ready-made styles, and ship full SEO metadata: canonical URLs, Open Graph, Twitter cards, JSON-LD, a sitemap and an RSS feed.

- No runtime dependencies. Works on Node 20+, Next.js (Node and Edge), Astro, Remix, SvelteKit, Cloudflare Workers and Deno.
- Fully typed.
- Server side only. Your API key is secret, and the API sends no CORS headers.

## Install

```bash
npm install @mindandscript/content
```

## What is in the package

| Import | For |
|---|---|
| `@mindandscript/content` | The API client: `createClient`, types, `ContentApiError` |
| `@mindandscript/content/styles.css` | Styles for post HTML, the table of contents, cover and Powered-by link |
| `@mindandscript/content/seo` | `toMetadata`, `headTags`, `jsonLd`, `jsonLdScript`, `sitemapXml`, `sitemapUrls`, `rssXml`, `canonicalUrl` |
| `@mindandscript/content/react` | `PostContent`, `PostCover`, `TableOfContents`, `JsonLd`, `PoweredBy` (React 18+, server-component safe) |
| `@mindandscript/content/webhooks` | `verifyWebhook` for `post.published`, `post.updated`, `post.unpublished`, `post.deleted` and the `ping` that Send test sends |

## Quick start

Put the key in an environment variable on your server, never in code that reaches the browser:

```bash
MAS_API_KEY=mns_live_…
```

```ts
// lib/mas.ts
import { createClient } from '@mindandscript/content';

export const mas = createClient({ apiKey: process.env.MAS_API_KEY! });
```

```ts
const { data, pagination } = await mas.posts.list({ page: 1, limit: 10, tag: 'news' });
const post = await mas.posts.get('my-first-post'); // null when there is no such post
const everything = await mas.posts.all();          // every page, for static builds
const related = await mas.posts.related('my-first-post');
const tags = await mas.tags();
const entries = await mas.sitemap();
const org = await mas.org();
```

Use a `mns_test_…` key while building: it also returns drafts, and its responses are never cached.

### Client options

| Option | Default | |
|---|---|---|
| `apiKey` | required | `mns_live_…` or `mns_test_…` |
| `baseUrl` | `https://api.mindandscript.com/content/v1` | |
| `retries` | `2` | Network errors, 5xx answers and rate limits of 10 seconds or less are retried with backoff |
| `timeoutMs` | `10000` | Per attempt |
| `requestInit` | none | Fetch options for every call, such as `{ cache: 'no-store' }` |
| `fetch` | global `fetch` | For tests or custom runtimes |

Every method also takes per-call fetch options as its last argument: `signal`, `cache`, `headers` and Next.js `next`.

### Errors

Failed calls throw `ContentApiError` with `status`, `code` (the API's error code, such as `invalid_key`, `rate_limited`, `quota_exceeded`) and `retryAfter` in seconds. `posts.get` returns `null` and `posts.related` returns `[]` for an unknown slug instead of throwing.

## Styles

Import the stylesheet once and wrap post HTML in an element with the class `mns-content` (`<PostContent>` does this for you):

```ts
import '@mindandscript/content/styles.css';
```

It styles everything the editor can produce: headings with anchor ids, paragraphs and alignment, links, bold, italic, underline, strike, highlight, inline code and code blocks, bulleted, numbered and task lists, quotes, rules, images with captions, info, tip and warning callouts, link cards and tables, which scroll sideways on narrow screens.

Every selector has zero specificity, so your own CSS always wins. Restyle through custom properties:

```css
.mns-content {
  --mns-font-body: 'Inter', sans-serif;
  --mns-font-heading: 'Fraunces', serif;
  --mns-font-size: 1.0625rem;
  --mns-measure: 68ch;       /* line length */
  --mns-link: #0f766e;
  --mns-accent: #0f766e;
  --mns-radius: 0.5rem;
  --mns-scroll-margin: 6rem; /* height of a sticky header, for #anchor links */
}
```

The full list is at the top of [`styles.css`](https://github.com/MindAndScript/mas-content/blob/master/packages/content/styles.css). Dark mode follows the visitor's system setting, and also turns on under `[data-theme="dark"]` or `.dark` on any ancestor. `[data-theme="light"]` or `.light` keeps it light.

Using Tailwind Typography or your own styles instead? Skip the stylesheet: the HTML uses plain elements plus `.callout[data-variant]`, `.mns-embed`, `ul[data-type="taskList"]` and `table.content-table`.

## SEO

Pages built with this package render on your server, so search engines get the full post in the HTML. The `/seo` helpers fill in the rest.

Every helper takes `urlFor`, which builds a post's URL when the API has none for it. Set the URL pattern in the portal, or pass it here:

```ts
const seo = {
  siteName: 'Acme',
  urlFor: (p: { slug: string }) => `https://acme.com/blog/${p.slug}`,
};
```

What you get for each post:

- `<title>` and meta description from the post's SEO fields
- canonical URL
- `noindex, follow` when the writer turned indexing off
- Open Graph article tags, with the image size and alt text
- Twitter card
- `BlogPosting` JSON-LD, escaped so post text can never break out of the script tag
- a sitemap that leaves out `noindex` posts, and an RSS 2.0 feed

Tips:

- Render the post title as the page's only `<h1>`; body headings are styled one step down.
- Use `<PostCover>` for the cover: it sets `width` and `height` and loads with high priority, which helps Largest Contentful Paint and stops layout shift.
- Use `<TableOfContents>`: headings already carry ids.

## Next.js (App Router)

For a complete, ready-to-deploy blog, start from the [Next.js starter](https://github.com/MindAndScript/mas-content/tree/master/starters/nextjs). The pieces below are for Next.js 16 with Cache Components, the default for new apps (`cacheComponents: true` and `partialPrefetching: true` in `next.config.ts`).

Cache each call with `'use cache'`, under one tag a webhook can clear:

```ts
// lib/mas.ts
import { cacheLife, cacheTag } from 'next/cache';
import { createClient } from '@mindandscript/content';

const mas = createClient({
  apiKey: process.env.MAS_API_KEY!,
  // 'use cache' below does the caching, so skip Next.js's fetch cache.
  requestInit: { cache: 'no-store' },
});

// With a webhook, results are kept a day; without one, 5 minutes.
function cached() {
  cacheTag('mas');
  const seconds = process.env.MAS_WEBHOOK_SECRET ? 86_400 : 300;
  cacheLife({ stale: 300, revalidate: seconds, expire: seconds * 7 });
}

export async function getPosts() {
  'use cache';
  cached();
  return (await mas.posts.list({ limit: 50 })).data;
}

export async function getPost(slug: string) {
  'use cache';
  cached();
  return mas.posts.get(slug);
}

export async function getOrg() {
  'use cache';
  cached();
  return mas.org();
}

export async function getSitemap() {
  'use cache';
  cached();
  return mas.sitemap();
}

export const seo = { siteName: 'Acme', urlFor: (p: { slug: string }) => `https://acme.com/blog/${p.slug}` };
```

```tsx
// app/blog/[slug]/page.tsx
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { toMetadata } from '@mindandscript/content/seo';
import { JsonLd, PostContent, PostCover, PoweredBy, TableOfContents } from '@mindandscript/content/react';
import '@mindandscript/content/styles.css';
import { getOrg, getPost, getPosts, seo } from '@/lib/mas';

// Every post is served as static HTML; an unknown slug gets a real 404.
export const ensureStatic = 'navigation';

export async function generateStaticParams() {
  const posts = await getPosts();
  // Next.js needs at least one slug at build time; this one answers 404.
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: 'none' }];
}

export async function generateMetadata({ params }: PageProps<'/blog/[slug]'>): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return post ? toMetadata(post, seo) : {};
}

export default async function PostPage({ params }: PageProps<'/blog/[slug]'>) {
  const [post, org] = await Promise.all([getPost((await params).slug), getOrg()]);
  if (!post) notFound();

  return (
    <article>
      <h1>{post.title}</h1>
      <PostCover image={post.coverImage} alt={post.title} />
      <TableOfContents toc={post.toc} />
      <PostContent html={post.html} />
      <PoweredBy link={org} />
      <JsonLd post={post} options={seo} />
    </article>
  );
}
```

```ts
// app/sitemap.ts
import type { MetadataRoute } from 'next';
import { sitemapUrls } from '@mindandscript/content/seo';
import { getSitemap, seo } from '@/lib/mas';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return sitemapUrls(await getSitemap(), seo);
}
```

```ts
// app/rss.xml/route.ts
import { rssXml } from '@mindandscript/content/seo';
import { getPosts, seo } from '@/lib/mas';

export async function GET() {
  const xml = rssXml({
    title: 'Acme blog',
    siteUrl: 'https://acme.com/blog',
    feedUrl: 'https://acme.com/rss.xml',
    language: 'en',
    posts: (await getPosts()).slice(0, 20),
    urlFor: seo.urlFor,
  });
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
```

Refresh pages the moment a post changes with a webhook. Clearing the tag refreshes the post, lists, the sitemap and the feed:

```ts
// app/api/mas-webhook/route.ts
import { revalidateTag } from 'next/cache';
import { verifyWebhook, WebhookVerificationError } from '@mindandscript/content/webhooks';

export async function POST(request: Request) {
  try {
    const event = await verifyWebhook({
      body: await request.text(), // the raw body, not request.json()
      headers: request.headers,
      secret: process.env.MAS_WEBHOOK_SECRET!,
    });
    // `ping` is the portal's Send test. `expire: 0` makes the next visitor
    // wait for the new version instead of seeing the old one.
    if (event.event !== 'ping') revalidateTag('mas', { expire: 0 });
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof WebhookVerificationError) return new Response('Invalid signature', { status: 401 });
    throw error;
  }
}
```

On Next.js 15, or with Cache Components turned off, leave out `'use cache'`, `cacheLife`, `cacheTag` and `ensureStatic`. Instead pass `requestInit: { next: { revalidate: 300, tags: ['mas'] } }` to `createClient`, and call `revalidateTag('mas')` in the webhook route.

## Astro

```astro
---
// src/pages/blog/[slug].astro
import { createClient } from '@mindandscript/content';
import { headTags } from '@mindandscript/content/seo';
import '@mindandscript/content/styles.css';

const mas = createClient({ apiKey: import.meta.env.MAS_API_KEY });
const seo = { siteName: 'Acme', urlFor: (p) => `https://acme.com/blog/${p.slug}` };

export async function getStaticPaths() {
  const client = createClient({ apiKey: import.meta.env.MAS_API_KEY });
  return (await client.posts.all()).map((p) => ({ params: { slug: p.slug } }));
}

const post = await mas.posts.get(Astro.params.slug!);
if (!post) return Astro.redirect('/404');
const org = await mas.org();
---
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <Fragment set:html={headTags(post, seo)} />
  </head>
  <body>
    <article>
      <h1>{post.title}</h1>
      {post.coverImage && (
        <img src={post.coverImage.url} alt={post.coverImage.alt || post.title}
             width={post.coverImage.width} height={post.coverImage.height} fetchpriority="high" />
      )}
      <div class="mns-content" set:html={post.html} />
      {org.poweredBy && <p class="mns-powered-by"><a href={org.poweredBy.url} rel="nofollow">{org.poweredBy.text}</a></p>}
    </article>
  </body>
</html>
```

For a sitemap, return `sitemapXml(await mas.sitemap(), seo)` from `src/pages/sitemap.xml.ts`, and `rssXml(...)` from `src/pages/rss.xml.ts`.

## Rendering JSON yourself

Ask for `format: 'json'` (or `'both'`) to get the TipTap document in `post.content` and map each block to your own components. The HTML route is simpler and is what the stylesheet targets.

## Powered-by link

On the free plan, pages that show posts must show the Powered-by link. `org.poweredBy` is set when your plan needs it; `<PoweredBy link={org} />` renders it, and renders nothing when it is not needed.

The link carries `rel="nofollow"`. Search engines treat a link that every site must show as a condition of use as one that should not pass ranking credit, so it costs your site nothing. If you write the link yourself, add `rel="nofollow"` too.

## Help and feedback

- **Bugs and ideas:** [open an issue](https://github.com/MindAndScript/mas-content/issues/new/choose). Never paste your API key or webhook secret.
- **Security problems:** report them privately, as [SECURITY.md](https://github.com/MindAndScript/mas-content/blob/master/SECURITY.md) explains.
- **Questions about your account or the API:** developer@mindandscript.com

## License

[MIT](https://github.com/MindAndScript/mas-content/blob/master/LICENSE) © MindAndScript
