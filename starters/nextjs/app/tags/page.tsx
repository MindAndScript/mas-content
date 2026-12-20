import type { Metadata } from 'next';
import Link from 'next/link';
import { getTags, tagPath } from '@/lib/mas';

export const metadata: Metadata = { title: 'Tags', alternates: { canonical: '/tags' } };

export default async function TagsPage() {
  const tags = await getTags();
  return (
    <div className="wrap">
      <h1 className="page-title">Tags</h1>
      {tags.length === 0 ? (
        <p className="empty">No tags yet.</p>
      ) : (
        <ul className="tag-cloud">
          {tags.map((tag) => (
            <li key={tag.name}>
              <Link href={tagPath(tag.name)}>
                {tag.name} <span>{tag.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
