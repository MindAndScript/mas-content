import { rssXml } from '@mindandscript/content/seo';
import { getLatestPosts, getSite, seoOptions } from '@/lib/mas';

/** An RSS feed of the newest posts, at /feed.xml. */
export async function GET() {
  const [{ name, description, url, locale }, posts, seo] = await Promise.all([getSite(), getLatestPosts(), seoOptions()]);
  const xml = rssXml({
    title: name,
    description,
    siteUrl: url,
    feedUrl: `${url}/feed.xml`,
    language: locale,
    posts: posts.slice(0, 20),
    urlFor: seo.urlFor,
  });
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
