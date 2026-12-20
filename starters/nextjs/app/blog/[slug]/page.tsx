import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { toMetadata } from '@mindandscript/content/seo';
import { JsonLd, PostContent, PostCover, TableOfContents } from '@mindandscript/content/react';
import { PostCard } from '@/components/PostList';
import { formatDate, getLatestPosts, getPost, getRelated, seoOptions, tagPath } from '@/lib/mas';

/**
 * The newest posts are built ahead of time. Any other post is built on its
 * first visit, then served as static HTML like the rest.
 */
export async function generateStaticParams() {
  const posts = await getLatestPosts();
  // Next.js needs at least one value to check the route at build time; it answers 404.
  return posts.length > 0 ? posts.map((post) => ({ slug: post.slug })) : [{ slug: 'no-posts-yet' }];
}

export async function generateMetadata({ params }: PageProps<'/blog/[slug]'>): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  return toMetadata(post, await seoOptions());
}

export default async function PostPage({ params }: PageProps<'/blog/[slug]'>) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const [related, seo] = await Promise.all([getRelated(slug), seoOptions()]);
  const showToc = post.toc.filter((entry) => entry.level <= 3).length >= 2;

  return (
    <article className="post">
      <JsonLd post={post} options={seo} />
      <header className="post-header">
        {post.tags.length > 0 && (
          <p className="tags">
            {post.tags.map((tag) => (
              <Link key={tag} href={tagPath(tag)}>
                {tag}
              </Link>
            ))}
          </p>
        )}
        <h1>{post.title}</h1>
        {post.subtitle && <p className="subtitle">{post.subtitle}</p>}
        <p className="meta">
          {post.author?.name && <span>{post.author.name}</span>}
          {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>}
          <span>{post.readingTimeMinutes} min read</span>
        </p>
      </header>

      <PostCover image={post.coverImage} alt={post.title} className="post-cover" sizes="(min-width: 1100px) 1040px, 100vw" />

      <div className={showToc ? 'post-body has-toc' : 'post-body'}>
        {showToc && (
          <aside className="post-toc">
            <TableOfContents toc={post.toc} label="On this page" />
          </aside>
        )}
        <PostContent html={post.html} />
      </div>

      {related.length > 0 && (
        <section className="related wrap" aria-labelledby="related-title">
          <h2 id="related-title">Keep reading</h2>
          <div className="grid">
            {related.map((item) => (
              <PostCard key={item.slug} post={item} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
