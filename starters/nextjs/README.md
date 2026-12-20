# MAS for Business: Next.js starter

A complete blog for your own domain, with posts written in [MAS for Business](https://mindandscript.com/business). Fork it, add your API key, deploy.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FMindAndScript%2Fmas-content%2Ftree%2Fmaster%2Fstarters%2Fnextjs&project-name=my-blog&repository-name=my-blog&env=MAS_API_KEY,SITE_URL&envDescription=Your%20MAS%20for%20Business%20API%20key%2C%20and%20your%20blog%27s%20public%20address&envLink=https%3A%2F%2Fmindandscript.com%2Fdevelopers%23authentication)

## What you get

- **Pages:** a post list with pages, one page per post with a table of contents and related posts, tag pages, and a 404 page.
- **SEO:** titles, descriptions, canonical links, Open Graph and X cards, JSON-LD, `sitemap.xml`, `robots.txt` and an RSS feed at `/feed.xml`.
- **Fast:** every page is static HTML. Visitors never wait on the API, and page views don't count towards your monthly requests.
- **Fresh:** with a webhook, a published or edited post shows within seconds. Without one, within 5 minutes.
- **Styled:** light and dark mode, readable on phones, with the [SDK's styles](https://github.com/MindAndScript/mas-content/tree/master/packages/content#styles) for every block the editor makes.
- **Small:** Next.js 16 and [`@mindandscript/content`](https://www.npmjs.com/package/@mindandscript/content), nothing else. Plain CSS, no UI library.

## Quick start

You need Node.js 20.9 or later and a MAS for Business workspace.

```bash
npx create-next-app@latest my-blog --example https://github.com/MindAndScript/mas-content/tree/master/starters/nextjs
cd my-blog
cp .env.example .env.local
```

Put your API key in `.env.local`, from the **API keys** page of your workspace, then:

```bash
npm run dev
```

Open http://localhost:3000. A test key (`mns_test_…`) also shows drafts, which is handy while you write. Use a live key (`mns_live_…`) in production.

## Settings

### Environment variables

| Name | Required | What it does |
|---|---|---|
| `MAS_API_KEY` | Yes | Your secret API key. It stays on the server and is never sent to browsers. |
| `SITE_URL` | Recommended | Your blog's public address, such as `https://blog.acme.com`. Used for canonical links, the sitemap and the feed. Defaults to the website in your workspace settings. |
| `MAS_WEBHOOK_SECRET` | Recommended | Turns on instant updates. See [Instant updates](#instant-updates). |

### `site.config.ts`

The blog's name (defaults to your workspace name), the home page intro, the locale for dates, your X handle and posts per page.

### Look and feel

All styles are in `app/globals.css`. Change `--accent` to recolour the site and the posts together, or the fonts in `--font-sans` and `--font-serif`. Dark mode follows the visitor's system setting.

## Instant updates

1. In your workspace, open **Webhooks** and add an endpoint: `https://<your site>/api/revalidate`, with the post events turned on.
2. Copy its signing secret into `MAS_WEBHOOK_SECRET` on your host, and redeploy.
3. Send a test delivery from the webhook's page in the portal. It should succeed.

Each publish, edit, unpublish or delete then refreshes the blog, including lists, tags and the sitemap. Pages are otherwise reused for up to a day, so the API is barely called.

## Canonical links

Each post's canonical link points at this blog, `SITE_URL/blog/<slug>`. If you set a **Canonical URL template** in your workspace settings, or a canonical URL on a post, that wins. Keep the template empty, or set it to `https://<your site>/blog/{slug}`, so the two agree.

## How it works

| File | Purpose |
|---|---|
| `lib/mas.ts` | The API client and every data call, cached with `'use cache'` and one tag the webhook clears |
| `app/page.tsx`, `app/page/[page]` | The post list, 9 to a page |
| `app/blog/[slug]/page.tsx` | One post: metadata, JSON-LD, cover, contents, related posts |
| `app/tags` | All tags, and the posts for each |
| `app/sitemap.ts`, `app/robots.ts`, `app/feed.xml` | For search engines and feed readers |
| `app/api/revalidate/route.ts` | The webhook: checks the signature, then refreshes the cache |
| `app/layout.tsx` | Header, footer and the Powered-by link, when your plan needs it |

The newest 50 posts are built ahead of time; any other post is built on its first visit and then served as static HTML. `ensureStatic = 'navigation'` in `app/layout.tsx` makes the build fail if a change would make a page render on every request.

If you host on your own servers with more than one instance, each one keeps its own cache. Configure a shared [cache handler](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers) so a webhook refreshes them all.

## Working on this starter

This folder lives in the [mas-content](https://github.com/MindAndScript/mas-content) repository. To run it without an account, start the mock Content API from the repository root with `npm run mock-api`, and use the key and URL it prints:

```bash
MAS_API_KEY=<key it prints>
MAS_API_URL=http://127.0.0.1:4010/content/v1
```

## Help

- [API docs](https://mindandscript.com/developers)
- [Report a bug](https://github.com/MindAndScript/mas-content/issues/new/choose)
- developer@mindandscript.com

MIT licensed.
