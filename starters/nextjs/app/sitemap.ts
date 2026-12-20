import type { MetadataRoute } from 'next';
import { sitemapUrls } from '@mindandscript/content/seo';
import { getSite, getSitemap, getTags, seoOptions, tagPath } from '@/lib/mas';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ url }, entries, tags, seo] = await Promise.all([getSite(), getSitemap(), getTags(), seoOptions()]);
  const latest = entries.map((entry) => entry.updatedAt).sort().at(-1);
  return [
    { url: `${url}/`, ...(latest ? { lastModified: latest } : {}) },
    { url: `${url}/tags` },
    ...tags.map((tag) => ({ url: url + tagPath(tag.name) })),
    ...sitemapUrls(entries, seo),
  ];
}
