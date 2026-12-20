import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap not-found">
      <h1 className="page-title">Page not found</h1>
      <p>This page does not exist, or the post was taken down.</p>
      <p>
        <Link href="/">See all posts</Link>
      </p>
    </div>
  );
}
