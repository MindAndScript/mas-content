import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostList } from '@/components/PostList';
import { getPosts, getTags, tagPath } from '@/lib/mas';

export async function generateStaticParams() {
  const tags = await getTags();
  // Next.js needs at least one value to check the route at build time; it answers 404.
  return tags.length > 0 ? tags.map((tag) => ({ tag: tag.name.toLowerCase() })) : [{ tag: 'no-tags-yet' }];
}

/** The tag as stored, or undefined when no post uses it. */
async function findTag(param: string) {
  const wanted = decodeURIComponent(param).toLowerCase();
  return (await getTags()).find((tag) => tag.name.toLowerCase() === wanted);
}

export async function generateMetadata({ params }: PageProps<'/tags/[tag]'>): Promise<Metadata> {
  const tag = await findTag((await params).tag);
  if (!tag) return {};
  return { title: `Posts tagged ${tag.name}`, alternates: { canonical: tagPath(tag.name) } };
}

export default async function TagPage({ params }: PageProps<'/tags/[tag]'>) {
  const tag = await findTag((await params).tag);
  if (!tag) notFound();

  // Up to 50 posts per tag. For more, add pages as app/page/[page] does.
  const { data } = await getPosts(1, tag.name);
  return (
    <div className="wrap">
      <p className="eyebrow">Tag</p>
      <h1 className="page-title">{tag.name}</h1>
      <PostList posts={data} />
    </div>
  );
}
