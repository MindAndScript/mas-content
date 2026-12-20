import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { JsonLd, PostContent, PostCover, PoweredBy, TableOfContents } from '../src/react.js';
import { post } from './fixtures.js';

describe('React components', () => {
  it('wraps the body in .mns-content', () => {
    const html = renderToStaticMarkup(<PostContent html={post.html} as="article" className="prose" />);
    expect(html).toBe('<article class="mns-content prose"><h2 id="intro">Intro</h2><p>Body</p></article>');
  });

  it('links headings within the chosen levels', () => {
    const html = renderToStaticMarkup(<TableOfContents toc={post.toc} />);
    expect(html).toContain('aria-label="Contents"');
    expect(html).toContain('href="#intro"');
    expect(html).toContain('href="#more"');
    expect(html).not.toContain('#deep');
    expect(renderToStaticMarkup(<TableOfContents toc={post.toc.slice(0, 1)} />)).toBe('');
  });

  it('embeds escaped JSON-LD', () => {
    const html = renderToStaticMarkup(<JsonLd post={post} />);
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(html).toContain('\\u003c/script\\u003e');
  });

  it('gives the cover its size and loading priority', () => {
    const html = renderToStaticMarkup(<PostCover image={post.coverImage} alt={post.title} />);
    expect(html).toContain('width="1600"');
    expect(html).toContain('height="900"');
    expect(html).toContain('fetchPriority="high"');
    expect(html).toContain('alt="Cover"');
    expect(renderToStaticMarkup(<PostCover image={null} />)).toBe('');
  });

  it('renders the Powered-by link from an org or a link, and nothing when off', () => {
    const link = { text: 'Powered by MindAndScript', url: 'https://mindandscript.com/business' };
    const html = renderToStaticMarkup(<PoweredBy link={link} />);
    expect(html).toContain('href="https://mindandscript.com/business"');
    expect(html).toContain('rel="nofollow noopener"');
    expect(renderToStaticMarkup(<PoweredBy link={{ name: 'A', slug: 'a', logo: null, website: '', poweredBy: link }} />)).toContain('Powered by');
    expect(renderToStaticMarkup(<PoweredBy link={null} />)).toBe('');
  });
});
