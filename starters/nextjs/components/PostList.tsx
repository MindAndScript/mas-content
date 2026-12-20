import Link from 'next/link';
import type { Pagination, PostSummary } from '@mindandscript/content';
import { formatDate, postPath, tagPath } from '@/lib/mas';

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <article className="card">
      {post.coverImage && (
        <Link href={postPath(post.slug)} className="card-cover" tabIndex={-1} aria-hidden>
          <img
            src={post.coverImage.url}
            alt=""
            width={post.coverImage.width}
            height={post.coverImage.height}
            loading="lazy"
            decoding="async"
          />
        </Link>
      )}
      {post.tags.length > 0 && (
        <p className="tags">
          {post.tags.slice(0, 2).map((tag) => (
            <Link key={tag} href={tagPath(tag)}>
              {tag}
            </Link>
          ))}
        </p>
      )}
      <h2>
        <Link href={postPath(post.slug)}>{post.title}</Link>
      </h2>
      <p className="excerpt">{post.excerpt}</p>
      <p className="meta">
        {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>}
        <span>{post.readingTimeMinutes} min read</span>
      </p>
    </article>
  );
}

/** A grid of posts, with links to newer and older pages under it. */
export function PostList({
  posts,
  pagination,
  pageHref,
}: {
  posts: PostSummary[];
  pagination?: Pagination;
  pageHref?: (page: number) => string;
}) {
  if (posts.length === 0) return <p className="empty">No posts yet.</p>;
  const { page = 1, pages = 1 } = pagination ?? {};
  return (
    <>
      <div className="grid">
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} />
        ))}
      </div>
      {pageHref && pages > 1 && (
        <nav className="pager" aria-label="Pages">
          {page > 1 ? <Link href={pageHref(page - 1)} rel="prev">← Newer posts</Link> : <span />}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages ? <Link href={pageHref(page + 1)} rel="next">Older posts →</Link> : <span />}
        </nav>
      )}
    </>
  );
}

/** Page 1 lives at /, the rest at /page/2 and on. */
export const homePageHref = (page: number) => (page === 1 ? '/' : `/page/${page}`);
