import { describe, expect, it } from 'vitest';
import { canonicalUrl, headTags, jsonLd, jsonLdScript, rssXml, sitemapXml, toMetadata } from '../src/seo.js';
import { post } from './fixtures.js';

const urlFor = (p: { slug: string }) => `https://acme.com/blog/${p.slug}`;

describe('canonicalUrl', () => {
  it('prefers the API value, then urlFor', () => {
    expect(canonicalUrl({ slug: 'x', canonicalUrl: 'https://a.com/x' }, { urlFor })).toBe('https://a.com/x');
    expect(canonicalUrl({ slug: 'x', canonicalUrl: null }, { urlFor })).toBe('https://acme.com/blog/x');
    expect(canonicalUrl({ slug: 'x', canonicalUrl: null })).toBeNull();
  });
});

describe('toMetadata', () => {
  it('builds Next.js metadata with canonical, Open Graph and Twitter', () => {
    const m = toMetadata(post, { urlFor, siteName: 'Acme', twitterSite: '@acme' });
    expect(m.title).toBe('Hello world | Acme');
    expect(m.alternates).toEqual({ canonical: 'https://acme.com/blog/hello-world' });
    expect(m.robots).toBeUndefined();
    expect(m.openGraph).toMatchObject({
      type: 'article',
      url: 'https://acme.com/blog/hello-world',
      siteName: 'Acme',
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: ['Asha Rao'],
      tags: ['NEWS', 'PRODUCT'],
      images: [{ url: post.coverImage!.url, width: 1600, height: 900, alt: 'Cover' }],
    });
    expect(m.twitter).toMatchObject({ card: 'summary_large_image', site: '@acme' });
  });

  it('marks noindex posts and drops the image card without an image', () => {
    const m = toMetadata({ ...post, seo: { ...post.seo, noindex: true, ogImage: null } });
    expect(m.robots).toEqual({ index: false, follow: true });
    expect(m.twitter.card).toBe('summary');
    expect(m.openGraph.images).toBeUndefined();
    expect(m.alternates).toBeUndefined();
  });
});

describe('JSON-LD', () => {
  it('fills url and mainEntityOfPage', () => {
    expect(jsonLd(post, { urlFor })).toMatchObject({ url: 'https://acme.com/blog/hello-world', mainEntityOfPage: { '@id': 'https://acme.com/blog/hello-world' } });
  });

  it('cannot close its script tag', () => {
    const out = jsonLdScript({ a: '</script><script>alert(1)</script>', b: '\u2028' });
    expect(out).not.toContain('</script>');
    expect(out).not.toContain('<');
    expect(JSON.parse(out)).toEqual({ a: '</script><script>alert(1)</script>', b: '\u2028' });
  });
});

describe('headTags', () => {
  it('escapes values and includes every tag', () => {
    const html = headTags({ ...post, seo: { ...post.seo, metaTitle: 'A "quoted" <title>' } }, { urlFor });
    expect(html).toContain('<title>A &quot;quoted&quot; &lt;title&gt;</title>');
    expect(html).toContain('<link rel="canonical" href="https://acme.com/blog/hello-world">');
    expect(html).toContain('<meta property="og:image:width" content="1600">');
    expect(html).toContain('<meta property="article:tag" content="NEWS">');
    expect(html).toContain('<script type="application/ld+json">');
    expect(html.match(/<\/script>/g)).toHaveLength(1);
  });
});

describe('sitemapXml', () => {
  it('lists entries with a URL and escapes them', () => {
    const xml = sitemapXml(
      [
        { slug: 'a&b', canonicalUrl: null, updatedAt: '2026-12-01T00:00:00.000Z' },
        { slug: 'c', canonicalUrl: 'https://acme.com/c', updatedAt: '2026-12-02T00:00:00.000Z' },
      ],
      { urlFor, extra: [{ url: 'https://acme.com/', lastModified: '2026-12-03T00:00:00.000Z' }] }
    );
    expect(xml).toContain('<loc>https://acme.com/blog/a&amp;b</loc>');
    expect(xml).toContain('<loc>https://acme.com/c</loc>');
    expect(xml.indexOf('https://acme.com/</loc>')).toBeLessThan(xml.indexOf('/c</loc>'));
  });

  it('skips entries without any URL', () => {
    expect(sitemapXml([{ slug: 'x', canonicalUrl: null, updatedAt: '2026-12-01T00:00:00.000Z' }])).not.toContain('<url>');
  });
});

describe('rssXml', () => {
  it('builds a valid-looking RSS 2.0 feed', () => {
    const xml = rssXml({ title: 'Acme & Co', siteUrl: 'https://acme.com', feedUrl: 'https://acme.com/rss.xml', language: 'en', posts: [post, { ...post, slug: 'draft', publishedAt: null }], urlFor });
    expect(xml).toContain('<title>Acme &amp; Co</title>');
    expect(xml).toContain('<atom:link href="https://acme.com/rss.xml" rel="self"');
    expect(xml).toContain('<guid isPermaLink="true">https://acme.com/blog/hello-world</guid>');
    expect(xml).toContain('<pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate>');
    expect(xml).toContain('<dc:creator>Asha Rao</dc:creator>');
    expect(xml).not.toContain('/blog/draft');
  });
});
