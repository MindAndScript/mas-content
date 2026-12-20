# Starters

Ready-to-deploy blogs built on [`@mindandscript/content`](../packages/content). Start a new project from any folder here.

| Starter | Framework | Status |
|---|---|---|
| [`nextjs`](nextjs) | Next.js 16, App Router | Ready |
| `astro` | Astro | Coming next |

```bash
npx create-next-app@latest my-blog --example https://github.com/MindAndScript/mas-content/tree/master/starters/nextjs
```

Each starter includes post and tag pages, SEO metadata, a sitemap, an RSS feed and webhook updates. To work on one without an account, run `npm run mock-api` from the repository root: it serves sample posts on the same endpoints as the Content API.
