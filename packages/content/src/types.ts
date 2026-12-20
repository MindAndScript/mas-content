/**
 * Response shapes of the MAS for Business Content API, v1.
 * Dates arrive as ISO 8601 strings.
 */

export interface CoverImage {
  url: string;
  alt?: string;
  width?: number;
  height?: number;
}

export interface Author {
  name: string | null;
  avatar: string | null;
}

/** A post as it appears in lists: everything except the body. */
export interface PostSummary {
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string;
  coverImage: CoverImage | null;
  author: Author | null;
  /** Upper case, as stored. */
  tags: string[];
  readingTimeMinutes: number;
  publishedAt: string | null;
  updatedAt: string;
  /** Set when the post has its own canonical URL or the organisation has a URL pattern. */
  canonicalUrl: string | null;
  /** Only present with a test key, which also sees drafts. */
  status?: 'draft' | 'published';
}

export interface TocEntry {
  /** The `id` on the matching heading in `html`, for `#anchor` links. */
  id: string;
  text: string;
  level: number;
}

export interface PostSeo {
  metaTitle: string;
  metaDescription: string;
  ogImage: string | null;
  noindex: boolean;
  /** A schema.org BlogPosting object. Use `jsonLdScript()` from `/seo` to embed it safely. */
  jsonLd: Record<string, unknown>;
}

/** TipTap document JSON, for rendering blocks yourself. */
export interface JsonContent {
  type?: string;
  attrs?: Record<string, unknown>;
  content?: JsonContent[];
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  text?: string;
}

/** One full post. `html` is sanitised on our side and ready to render. */
export interface Post extends PostSummary {
  html?: string;
  content?: JsonContent;
  toc: TocEntry[];
  seo: PostSeo;
}

export type PostFormat = 'html' | 'json' | 'both';

export interface Pagination {
  total: number;
  page: number;
  pages: number;
  hasMore: boolean;
}

export interface PostList {
  data: PostSummary[];
  pagination: Pagination;
}

export interface Tag {
  /** Upper case, as stored. Pass it back to `posts.list({ tag })` as is. */
  name: string;
  count: number;
}

export interface SitemapEntry {
  slug: string;
  canonicalUrl: string | null;
  updatedAt: string;
}

export interface PoweredBy {
  text: string;
  url: string;
}

export interface Organization {
  name: string;
  slug: string;
  logo: string | null;
  website: string;
  /** When set, your plan requires this link on pages that show posts. `<PoweredBy>` renders it. */
  poweredBy: PoweredBy | null;
}

export type ApiErrorCode =
  | 'invalid_key'
  | 'key_in_url'
  | 'key_revoked'
  | 'org_suspended'
  | 'org_rejected'
  | 'org_not_active'
  | 'rate_limited'
  | 'quota_exceeded'
  | 'not_found'
  | 'server_error'
  | 'network_error'
  | 'timeout'
  | (string & {});
