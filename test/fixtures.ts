import type { Post } from '../src/types.js';

export const KEY = `mns_live_abcd1234_${'a'.repeat(64)}`;

export const post: Post = {
  slug: 'hello-world',
  title: 'Hello </script> world',
  subtitle: 'A first post',
  excerpt: 'The excerpt',
  coverImage: { url: 'https://cdn.example.com/cover.jpg', alt: 'Cover', width: 1600, height: 900 },
  author: { name: 'Asha Rao', avatar: null },
  tags: ['NEWS', 'PRODUCT'],
  readingTimeMinutes: 3,
  publishedAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
  canonicalUrl: null,
  html: '<h2 id="intro">Intro</h2><p>Body</p>',
  toc: [
    { id: 'intro', text: 'Intro', level: 2 },
    { id: 'more', text: 'More', level: 3 },
    { id: 'deep', text: 'Deep', level: 4 },
  ],
  seo: {
    metaTitle: 'Hello world | Acme',
    metaDescription: 'A first post',
    ogImage: 'https://cdn.example.com/cover.jpg',
    noindex: false,
    jsonLd: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: 'Hello </script> world' },
  },
};
