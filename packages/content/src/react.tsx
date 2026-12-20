import type { CSSProperties, ElementType, HTMLAttributes } from 'react';
import { jsonLd as buildJsonLd, jsonLdScript, type SeoOptions } from './seo.js';
import type { CoverImage, Organization, Post, PoweredBy as PoweredByLink, TocEntry } from './types.js';

/**
 * React components for posts from the Content API. None use hooks or browser
 * APIs, so they render in React Server Components and in static builds.
 * Import the styles once: `import '@mindandscript/content/styles.css'`.
 */

type DivProps = Omit<HTMLAttributes<HTMLElement>, 'dangerouslySetInnerHTML' | 'children'>;

export interface PostContentProps extends DivProps {
  /** `post.html`. It is sanitised by the API before it is stored. */
  html: string | undefined;
  /** The wrapping element. Default `div`; use `article` when nothing else on the page is. */
  as?: ElementType;
}

/** The post body, inside `.mns-content` so the stylesheet applies. */
export function PostContent({ html, as: Tag = 'div', className, ...rest }: PostContentProps) {
  return <Tag {...rest} className={className ? `mns-content ${className}` : 'mns-content'} dangerouslySetInnerHTML={{ __html: html ?? '' }} />;
}

export interface TableOfContentsProps extends DivProps {
  toc: TocEntry[];
  /** Headings shallower than this are left out. Default 2. */
  minLevel?: number;
  /** Headings deeper than this are left out. Default 3. */
  maxLevel?: number;
  /** Accessible name of the nav. Default "Contents". */
  label?: string;
}

/** Links to the post's headings. Renders nothing when fewer than two headings qualify. */
export function TableOfContents({ toc, minLevel = 2, maxLevel = 3, label = 'Contents', className, ...rest }: TableOfContentsProps) {
  const entries = toc.filter((e) => e.level >= minLevel && e.level <= maxLevel);
  if (entries.length < 2) return null;
  return (
    <nav {...rest} aria-label={label} className={className ? `mns-toc ${className}` : 'mns-toc'}>
      <ol>
        {entries.map((e) => (
          <li key={e.id} data-level={e.level} style={{ '--mns-toc-depth': e.level - minLevel } as CSSProperties}>
            <a href={`#${e.id}`}>{e.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export interface JsonLdProps {
  /** A post, to embed its BlogPosting data, or any JSON-LD object. */
  post?: Post;
  data?: unknown;
  options?: SeoOptions;
}

/** A safely escaped `<script type="application/ld+json">`. */
export function JsonLd({ post, data, options }: JsonLdProps) {
  const value = post ? buildJsonLd(post, options) : data;
  if (value === undefined) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(value) }} />;
}

export interface PostCoverProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  image: CoverImage | null;
  /** Fallback alt text, usually the post title. */
  alt?: string;
  /**
   * The cover is usually the largest thing on screen, so by default it loads
   * eagerly with high priority. Set false for covers below the fold.
   */
  priority?: boolean;
  sizes?: string;
}

/** The cover image with its width and height set, so the page does not shift as it loads. */
export function PostCover({ image, alt, priority = true, sizes, className, ...rest }: PostCoverProps) {
  if (!image?.url) return null;
  return (
    <figure {...rest} className={className ? `mns-cover ${className}` : 'mns-cover'}>
      <img
        src={image.url}
        alt={image.alt || alt || ''}
        {...(image.width ? { width: image.width } : {})}
        {...(image.height ? { height: image.height } : {})}
        {...(sizes ? { sizes } : {})}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
      />
    </figure>
  );
}

export interface PoweredByProps extends DivProps {
  /** `org.poweredBy` from `client.org()`, or the whole org. Renders nothing when null. */
  link: PoweredByLink | Organization | null | undefined;
}

/**
 * The Powered-by link your plan may require on pages that show posts.
 * It is `nofollow`: a link every site must show as a condition of use should
 * not pass search ranking credit, under Google's link guidelines.
 */
export function PoweredBy({ link, className, ...rest }: PoweredByProps) {
  const value = link && 'poweredBy' in link ? link.poweredBy : link;
  if (!value) return null;
  return (
    <p {...rest} className={className ? `mns-powered-by ${className}` : 'mns-powered-by'}>
      <a href={value.url} target="_blank" rel="nofollow noopener">
        {value.text}
      </a>
    </p>
  );
}
