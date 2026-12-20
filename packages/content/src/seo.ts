import type { Post, PostSummary, SitemapEntry } from './types.js';

/**
 * SEO helpers for posts from the Content API. Framework-free: `toMetadata()`
 * returns an object Next.js accepts as `Metadata`, and `headTags()` returns
 * plain HTML for Astro, Remix, SvelteKit or any template.
 */

export interface SeoOptions {
  /** Your site's name, for og:site_name. */
  siteName?: string;
  /**
   * Builds a post's URL when the API has no canonicalUrl for it, that is when
   * neither the post nor your organisation's URL pattern sets one.
   * Example: `(post) => \`https://acme.com/blog/${post.slug}\``
   */
  urlFor?: (post: { slug: string }) => string;
  /** og:locale, such as `en_US`. */
  locale?: string;
  /** Your X/Twitter handle, such as `@acme`. */
  twitterSite?: string;
}

/** The post's canonical URL: from the API, else from `urlFor`, else null. */
export function canonicalUrl(post: { slug: string; canonicalUrl?: string | null }, options: SeoOptions = {}): string | null {
  return post.canonicalUrl || options.urlFor?.(post) || null;
}

type Image = { url: string; width?: number; height?: number; alt?: string };

function ogImageFor(post: Post): Image | null {
  const url = post.seo.ogImage;
  if (!url) return null;
  // The API falls back to the cover image; reuse its size and alt text when it is the same picture.
  const cover = post.coverImage;
  if (cover && cover.url === url) {
    return { url, ...(cover.width ? { width: cover.width } : {}), ...(cover.height ? { height: cover.height } : {}), alt: cover.alt || post.title };
  }
  return { url, alt: post.title };
}

/** A Next.js-compatible metadata object. Return it from `generateMetadata`. */
export interface PostMetadata {
  title: string;
  description: string;
  alternates?: { canonical: string };
  robots?: { index: boolean; follow: boolean };
  authors?: { name: string }[];
  keywords?: string[];
  openGraph: {
    type: 'article';
    title: string;
    description: string;
    url?: string;
    siteName?: string;
    locale?: string;
    images?: Image[];
    publishedTime?: string;
    modifiedTime: string;
    authors?: string[];
    tags?: string[];
  };
  twitter: {
    card: 'summary' | 'summary_large_image';
    title: string;
    description: string;
    images?: string[];
    site?: string;
  };
}

export function toMetadata(post: Post, options: SeoOptions = {}): PostMetadata {
  const url = canonicalUrl(post, options);
  const image = ogImageFor(post);
  const { metaTitle: title, metaDescription: description } = post.seo;
  const author = post.author?.name ?? null;
  const tags = post.tags.length ? post.tags : undefined;

  return {
    title,
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    ...(post.seo.noindex ? { robots: { index: false, follow: true } } : {}),
    ...(author ? { authors: [{ name: author }] } : {}),
    ...(tags ? { keywords: tags } : {}),
    openGraph: {
      type: 'article',
      title,
      description,
      ...(url ? { url } : {}),
      ...(options.siteName ? { siteName: options.siteName } : {}),
      ...(options.locale ? { locale: options.locale } : {}),
      ...(image ? { images: [image] } : {}),
      ...(post.publishedAt ? { publishedTime: post.publishedAt } : {}),
      modifiedTime: post.updatedAt,
      ...(author ? { authors: [author] } : {}),
      ...(tags ? { tags } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(image ? { images: [image.url] } : {}),
      ...(options.twitterSite ? { site: options.twitterSite } : {}),
    },
  };
}

/** The post's BlogPosting JSON-LD, with `url` and `mainEntityOfPage` filled from `urlFor` when the API had no canonical URL. */
export function jsonLd(post: Post, options: SeoOptions = {}): Record<string, unknown> {
  const data: Record<string, unknown> = { ...post.seo.jsonLd };
  const url = canonicalUrl(post, options);
  if (url) {
    data.url ??= url;
    data.mainEntityOfPage ??= { '@type': 'WebPage', '@id': url };
  }
  return data;
}

/**
 * JSON for the inside of a `<script type="application/ld+json">` tag. Escapes
 * `<`, `>`, `&` and line separators so post text can never close the tag.
 */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const escapeAttr = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Every head tag for a post page as one HTML string: title, description,
 * canonical, robots, Open Graph, article and Twitter tags, and JSON-LD.
 * In Astro: `<Fragment set:html={headTags(post, options)} />` inside `<head>`.
 */
export function headTags(post: Post, options: SeoOptions = {}): string {
  const m = toMetadata(post, options);
  const tags: string[] = [`<title>${escapeAttr(m.title)}</title>`];
  const meta = (attr: 'name' | 'property', key: string, value: string | number | undefined) => {
    if (value !== undefined && value !== '') tags.push(`<meta ${attr}="${key}" content="${escapeAttr(String(value))}">`);
  };

  meta('name', 'description', m.description);
  if (m.alternates) tags.push(`<link rel="canonical" href="${escapeAttr(m.alternates.canonical)}">`);
  if (m.robots) meta('name', 'robots', 'noindex, follow');
  if (m.authors) meta('name', 'author', m.authors[0]?.name);

  const og = m.openGraph;
  meta('property', 'og:type', og.type);
  meta('property', 'og:title', og.title);
  meta('property', 'og:description', og.description);
  meta('property', 'og:url', og.url);
  meta('property', 'og:site_name', og.siteName);
  meta('property', 'og:locale', og.locale);
  for (const image of og.images ?? []) {
    meta('property', 'og:image', image.url);
    meta('property', 'og:image:width', image.width);
    meta('property', 'og:image:height', image.height);
    meta('property', 'og:image:alt', image.alt);
  }
  meta('property', 'article:published_time', og.publishedTime);
  meta('property', 'article:modified_time', og.modifiedTime);
  for (const author of og.authors ?? []) meta('property', 'article:author', author);
  for (const tag of og.tags ?? []) meta('property', 'article:tag', tag);

  const tw = m.twitter;
  meta('name', 'twitter:card', tw.card);
  meta('name', 'twitter:title', tw.title);
  meta('name', 'twitter:description', tw.description);
  meta('name', 'twitter:image', tw.images?.[0]);
  meta('name', 'twitter:site', tw.site);

  tags.push(`<script type="application/ld+json">${jsonLdScript(jsonLd(post, options))}</script>`);
  return tags.join('\n');
}

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    // Characters XML 1.0 does not allow at all.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');

export interface SitemapUrl {
  url: string;
  lastModified: string;
}

/** Sitemap entries with a usable URL, in the shape Next.js `sitemap.ts` returns. Entries without a URL are skipped. */
export function sitemapUrls(entries: SitemapEntry[], options: Pick<SeoOptions, 'urlFor'> = {}): SitemapUrl[] {
  const urls: SitemapUrl[] = [];
  for (const entry of entries) {
    const url = canonicalUrl(entry, options);
    if (url) urls.push({ url, lastModified: entry.updatedAt });
  }
  return urls;
}

/** A complete sitemap.xml. Pass your other pages in `extra` to list them too. */
export function sitemapXml(
  entries: SitemapEntry[],
  options: Pick<SeoOptions, 'urlFor'> & { extra?: SitemapUrl[] } = {}
): string {
  const urls = [...(options.extra ?? []), ...sitemapUrls(entries, options)];
  const body = urls
    .map((u) => `  <url>\n    <loc>${escapeXml(u.url)}</loc>\n    <lastmod>${escapeXml(new Date(u.lastModified).toISOString())}</lastmod>\n  </url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export interface RssOptions extends Pick<SeoOptions, 'urlFor'> {
  /** The blog's name. */
  title: string;
  /** The blog's home page. */
  siteUrl: string;
  /** Where this feed is served, for the atom:self link feed readers expect. */
  feedUrl?: string;
  description?: string;
  /** Such as `en`. */
  language?: string;
  posts: PostSummary[];
}

/** An RSS 2.0 feed. Posts without a published date or URL are left out. */
export function rssXml(options: RssOptions): string {
  const items = options.posts
    .filter((p) => p.publishedAt && canonicalUrl(p, options))
    .map((p) => {
      const link = canonicalUrl(p, options)!;
      const categories = p.tags.map((t) => `      <category>${escapeXml(t)}</category>`).join('\n');
      return [
        '    <item>',
        `      <title>${escapeXml(p.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${new Date(p.publishedAt!).toUTCString()}</pubDate>`,
        `      <description>${escapeXml(p.subtitle || p.excerpt)}</description>`,
        ...(p.author?.name ? [`      <dc:creator>${escapeXml(p.author.name)}</dc:creator>`] : []),
        ...(categories ? [categories] : []),
        '    </item>',
      ].join('\n');
    });

  const latest = options.posts.map((p) => p.publishedAt).filter(Boolean).sort().at(-1);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    '  <channel>',
    `    <title>${escapeXml(options.title)}</title>`,
    `    <link>${escapeXml(options.siteUrl)}</link>`,
    `    <description>${escapeXml(options.description ?? options.title)}</description>`,
    ...(options.language ? [`    <language>${escapeXml(options.language)}</language>`] : []),
    ...(options.feedUrl ? [`    <atom:link href="${escapeXml(options.feedUrl)}" rel="self" type="application/rss+xml" />`] : []),
    ...(latest ? [`    <lastBuildDate>${new Date(latest).toUTCString()}</lastBuildDate>`] : []),
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}
