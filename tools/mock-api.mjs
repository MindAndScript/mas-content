#!/usr/bin/env node
/**
 * A stand-in for the MAS for Business Content API, for building and testing
 * the starters without an account. Not a full copy of the API: it covers the
 * endpoints the starters call, with sample posts.
 *
 *   node tools/mock-api.mjs            # http://127.0.0.1:4010/content/v1
 *   PORT=5000 node tools/mock-api.mjs
 *
 * Use with MAS_API_URL=http://127.0.0.1:4010/content/v1 and the key below.
 * POST /__mock/title?slug=…&title=… renames a post, and
 * POST /__mock/add?slug=…&title=… publishes one, to test refreshes.
 */
import { createServer } from 'node:http';

export const MOCK_KEY = `mns_test_mockorg1_${'0'.repeat(64)}`;
const PORT = Number(process.env.PORT || 4010);
const BASE = '/content/v1';

const RICH_HTML = `
<p>This sample post shows every block the editor can produce, so you can check the styles in one place.</p>
<h2 id="text-and-links">Text and links</h2>
<p>Plain text with <strong>bold</strong>, <em>italic</em>, <s>strikethrough</s>, <mark>a highlight</mark>, <code>inline code</code> and <a href="https://mindandscript.com">a link</a>.</p>
<blockquote><p>A quote, set apart from the text around it.</p></blockquote>
<h3 id="lists">Lists</h3>
<ul><li><p>A bullet</p></li><li><p>Another bullet</p><ul><li><p>A nested bullet</p></li></ul></li></ul>
<ol><li><p>First step</p></li><li><p>Second step</p></li></ol>
<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked disabled></label><div><p>Done</p></div></li><li data-type="taskItem" data-checked="false"><label><input type="checkbox" disabled></label><div><p>Still to do</p></div></li></ul>
<h2 id="callouts">Callouts</h2>
<div class="callout" data-variant="info"><p>An info callout.</p></div>
<div class="callout" data-variant="tip"><p>A tip callout.</p></div>
<div class="callout" data-variant="warning"><p>A warning callout.</p></div>
<h2 id="code">Code</h2>
<pre><code class="language-ts">import { createClient } from '@mindandscript/content';

const mas = createClient({ apiKey: process.env.MAS_API_KEY! });
const { data } = await mas.posts.list();</code></pre>
<h2 id="tables-and-images">Tables and images</h2>
<table class="content-table"><tbody><tr><th><p>Plan</p></th><th><p>Posts</p></th><th><p>Requests a month</p></th></tr><tr><td><p>Free</p></td><td><p>25</p></td><td><p>10,000</p></td></tr><tr><td><p>Pro</p></td><td><p>Unlimited</p></td><td><p>1,000,000</p></td></tr></tbody></table>
<figure><img src="https://picsum.photos/seed/mas-figure/1200/600" alt="A sample landscape" width="1200" height="600" loading="lazy"><figcaption>A figure with a caption.</figcaption></figure>
<hr>
<p>That is everything. Delete this post once your own are in.</p>`;

const TAG_SETS = [['GUIDES', 'NEXT.JS'], ['NEWS'], ['GUIDES'], ['DESIGN', 'NEWS'], ['ENGINEERING']];
const day = (n) => new Date(Date.UTC(2026, 11, 18 - n, 9, 0, 0)).toISOString();

const posts = Array.from({ length: 12 }, (_, i) => {
  const rich = i === 0;
  const slug = rich ? 'every-block-in-one-post' : `sample-post-${i}`;
  return {
    slug,
    title: rich ? 'Every block in one post' : `Sample post number ${i}`,
    subtitle: rich ? 'A tour of the styles that come with the SDK' : null,
    excerpt: rich
      ? 'Headings, lists, callouts, code, tables and figures, so you can check the styles in one place.'
      : `A short sample post, number ${i}, to fill the list and show pagination.`,
    coverImage: i % 3 === 2 ? null : { url: `https://picsum.photos/seed/mas-${i}/1600/900`, alt: `Cover for post ${i}`, width: 1600, height: 900 },
    author: { name: i % 2 ? 'Sam Writer' : 'Alex Editor', avatar: null },
    tags: rich ? ['GUIDES', 'NEXT.JS'] : TAG_SETS[i % TAG_SETS.length],
    readingTimeMinutes: rich ? 4 : 2,
    publishedAt: day(i * 3),
    updatedAt: day(i * 3),
    canonicalUrl: null,
    html: rich ? RICH_HTML : `<p>This is sample post number ${i}.</p><h2 id="a-heading">A heading</h2><p>Some more text under a heading.</p>`,
    toc: rich
      ? [
          { id: 'text-and-links', text: 'Text and links', level: 2 },
          { id: 'lists', text: 'Lists', level: 3 },
          { id: 'callouts', text: 'Callouts', level: 2 },
          { id: 'code', text: 'Code', level: 2 },
          { id: 'tables-and-images', text: 'Tables and images', level: 2 },
        ]
      : [{ id: 'a-heading', text: 'A heading', level: 2 }],
  };
});

const summary = ({ html, toc, ...rest }) => rest;
const full = (p) => ({
  ...p,
  seo: {
    metaTitle: p.title,
    metaDescription: p.excerpt,
    ogImage: p.coverImage?.url ?? null,
    noindex: false,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: p.title,
      description: p.excerpt,
      datePublished: p.publishedAt,
      dateModified: p.updatedAt,
      ...(p.coverImage ? { image: [p.coverImage.url] } : {}),
      author: { '@type': 'Person', name: p.author?.name },
    },
  },
});

const org = {
  name: 'Acme Journal',
  slug: 'acme',
  logo: null,
  website: 'https://acme.example',
  poweredBy: { text: 'Powered by MAS for Business', url: 'https://mindandscript.com/business' },
};

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'POST' && url.pathname === '/__mock/title') {
    const post = posts.find((p) => p.slug === url.searchParams.get('slug'));
    if (!post) return send(res, 404, { ok: false });
    post.title = url.searchParams.get('title') || post.title;
    post.updatedAt = new Date().toISOString();
    return send(res, 200, { ok: true, title: post.title });
  }

  if (req.method === 'POST' && url.pathname === '/__mock/add') {
    const slug = url.searchParams.get('slug') || `new-post-${posts.length}`;
    const now = new Date().toISOString();
    posts.unshift({ ...posts[1], slug, title: url.searchParams.get('title') || 'A new post', publishedAt: now, updatedAt: now });
    return send(res, 200, { ok: true, slug });
  }

  if (!url.pathname.startsWith(BASE)) return send(res, 404, { error: { code: 'not_found', message: 'Not found.' } });
  if (req.headers.authorization !== `Bearer ${MOCK_KEY}`) {
    return send(res, 401, { error: { code: 'invalid_key', message: 'Use the mock key from tools/mock-api.mjs.' } });
  }

  const path = url.pathname.slice(BASE.length);
  const q = url.searchParams;
  process.stdout.write(`${req.method} ${path}${url.search}\n`);

  if (path === '/org') return send(res, 200, { data: org });

  if (path === '/posts') {
    const tag = q.get('tag')?.toUpperCase();
    const list = tag ? posts.filter((p) => p.tags.includes(tag)) : posts;
    const limit = Math.min(Math.max(Number(q.get('limit') || 10), 1), 50);
    const page = Math.max(Number(q.get('page') || 1), 1);
    const pages = Math.max(Math.ceil(list.length / limit), 1);
    return send(res, 200, {
      data: list.slice((page - 1) * limit, page * limit).map(summary),
      pagination: { total: list.length, page, pages, hasMore: page < pages },
    });
  }

  if (path === '/tags') {
    const counts = new Map();
    for (const p of posts) for (const t of p.tags) counts.set(t, (counts.get(t) || 0) + 1);
    return send(res, 200, { data: [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count) });
  }

  if (path === '/sitemap') {
    return send(res, 200, { data: posts.map((p) => ({ slug: p.slug, canonicalUrl: p.canonicalUrl, updatedAt: p.updatedAt })) });
  }

  const match = path.match(/^\/posts\/([^/]+)(\/related)?$/);
  if (match) {
    const post = posts.find((p) => p.slug === decodeURIComponent(match[1]));
    if (!post) return send(res, 404, { error: { code: 'not_found', message: 'No published post has that slug.' } });
    if (match[2]) {
      const related = posts.filter((p) => p !== post && p.tags.some((t) => post.tags.includes(t))).slice(0, Number(q.get('limit') || 3));
      return send(res, 200, { data: related.map(summary) });
    }
    return send(res, 200, { data: full(post) });
  }

  return send(res, 404, { error: { code: 'not_found', message: 'Not found.' } });
});

server.listen(PORT, '127.0.0.1', () => {
  process.stdout.write(`Mock Content API on http://127.0.0.1:${PORT}${BASE}\nKey: ${MOCK_KEY}\n`);
});
