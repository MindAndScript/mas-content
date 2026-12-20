import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { PostList, homePageHref } from '@/components/PostList';
import { getPosts } from '@/lib/mas';

/** Pages 2 and on of the post list. Page 1 is the home page. */
export async function generateStaticParams() {
  const { pagination } = await getPosts(1);
  const pages = Array.from({ length: pagination.pages - 1 }, (_, i) => ({ page: String(i + 2) }));
  // Next.js needs at least one value to check the route at build time; it answers 404.
  return pages.length > 0 ? pages : [{ page: '2' }];
}

export async function generateMetadata({ params }: PageProps<'/page/[page]'>): Promise<Metadata> {
  const { page } = await params;
  return { title: `Posts, page ${page}`, alternates: { canonical: `/page/${page}` } };
}

export default async function PostsPage({ params }: PageProps<'/page/[page]'>) {
  const page = Number((await params).page);
  if (page === 1) permanentRedirect('/');
  if (!Number.isInteger(page) || page < 1) notFound();

  const { data, pagination } = await getPosts(page);
  if (data.length === 0) notFound();

  return (
    <div className="wrap">
      <h1 className="page-title">Posts, page {page}</h1>
      <PostList posts={data} pagination={pagination} pageHref={homePageHref} />
    </div>
  );
}
