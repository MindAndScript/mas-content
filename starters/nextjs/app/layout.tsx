import type { Metadata } from 'next';
import Link from 'next/link';
import { PoweredBy } from '@mindandscript/content/react';
import '@mindandscript/content/styles.css';
import './globals.css';
import { getSite } from '@/lib/mas';

/**
 * Every page is prerendered and served as static HTML. The build fails if a
 * change would make a page render on each request.
 */
export const ensureStatic = 'navigation';

export async function generateMetadata(): Promise<Metadata> {
  const { name, description, url, locale } = await getSite();
  return {
    metadataBase: new URL(url),
    title: { default: name, template: `%s | ${name}` },
    description,
    openGraph: { siteName: name, locale: locale.replace('-', '_'), type: 'website' },
    alternates: { types: { 'application/rss+xml': [{ url: '/feed.xml', title: name }] } },
  };
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const { name, locale, org } = await getSite();
  return (
    <html lang={locale}>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <header className="site-header">
          <div className="wrap">
            <Link href="/" className="brand">
              {org.logo && <img src={org.logo} alt="" width={28} height={28} />}
              {name}
            </Link>
            <nav aria-label="Site">
              <Link href="/">Posts</Link>
              <Link href="/tags">Tags</Link>
              <a href="/feed.xml">RSS</a>
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <div className="wrap">
            <p>{name}</p>
            <PoweredBy link={org} />
          </div>
        </footer>
      </body>
    </html>
  );
}
