import type { Metadata } from 'next';
import { PostList, homePageHref } from '@/components/PostList';
import { getPosts, getSite } from '@/lib/mas';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function Home() {
  const [{ name, description }, { data, pagination }] = await Promise.all([getSite(), getPosts(1)]);
  return (
    <div className="wrap">
      <section className="intro">
        <h1>{name}</h1>
        {description && <p>{description}</p>}
      </section>
      <PostList posts={data} pagination={pagination} pageHref={homePageHref} />
    </div>
  );
}
