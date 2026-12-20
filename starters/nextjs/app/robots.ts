import type { MetadataRoute } from 'next';
import { getSite } from '@/lib/mas';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { url } = await getSite();
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${url}/sitemap.xml`,
  };
}
