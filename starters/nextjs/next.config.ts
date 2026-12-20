import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The current Next.js caching model: data is cached with 'use cache' in lib/mas.ts,
  // and every page is prerendered (see `ensureStatic` in app/layout.tsx).
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
