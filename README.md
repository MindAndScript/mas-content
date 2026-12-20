<p align="center">
  <a href="https://mindandscript.com/business"><img src=".github/social-preview.png" alt="mas-content: the MAS for Business SDK and starters" width="640"></a>
</p>

# mas-content

[![npm version](https://img.shields.io/npm/v/@mindandscript/content?color=D4145A&label=npm)](https://www.npmjs.com/package/@mindandscript/content)
[![CI](https://github.com/MindAndScript/mas-content/actions/workflows/ci.yml/badge.svg)](https://github.com/MindAndScript/mas-content/actions/workflows/ci.yml)
[![TypeScript types included](https://img.shields.io/npm/types/@mindandscript/content)](https://www.npmjs.com/package/@mindandscript/content)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](https://www.npmjs.com/package/@mindandscript/content?activeTab=dependencies)
[![License: MIT](https://img.shields.io/npm/l/@mindandscript/content)](https://github.com/MindAndScript/mas-content/blob/master/LICENSE)

Everything for building a blog on the **[MAS for Business](https://mindandscript.com/business) Content API**: write posts in your MAS for Business workspace, show them on your own website, and keep the SEO credit.

**[API docs](https://mindandscript.com/developers)** · **[npm package](https://www.npmjs.com/package/@mindandscript/content)** · **[Changelog](packages/content/CHANGELOG.md)** · **[Report a bug](https://github.com/MindAndScript/mas-content/issues/new/choose)**

## In 30 seconds

```bash
npm install @mindandscript/content
```

```ts
import { createClient } from '@mindandscript/content';
import '@mindandscript/content/styles.css';

const mas = createClient({ apiKey: process.env.MAS_API_KEY! });
const post = await mas.posts.get('my-first-post');
// post.html is ready to render; post.seo has the title, description and JSON-LD.
```

Full guide: [`packages/content`](packages/content/README.md).

## What's here

| Folder | What it is |
|---|---|
| [`packages/content`](packages/content) | [`@mindandscript/content`](packages/content/README.md): the API client, post styles, SEO helpers, React components and webhook verification |
| [`starters/nextjs`](starters/nextjs) | A ready-to-deploy Next.js blog: post and tag pages, SEO, sitemap, RSS and webhook updates |
| [`starters`](starters) | More starters; Astro is next |

## Working on this repo

Needs Node 20.3 or later. This is an npm workspaces repo: run everything from the root.

```bash
npm install
```

```bash
npm test
```

```bash
npm run typecheck
```

```bash
npm run build
```

To work on one package only, add `-w packages/content`, for example `npm test -w packages/content`.

## Releasing the SDK

Releases publish from GitHub Actions with npm provenance; nobody publishes from their own machine.

1. In a pull request, set the same version in `packages/content/package.json` and `SDK_VERSION` in `packages/content/src/client.ts`, and move the "Unreleased" notes in `packages/content/CHANGELOG.md` under that version.
2. After it merges, publish a GitHub release tagged `v<version>`, such as `v0.2.0`. Use a tag with a hyphen, such as `v0.2.0-beta.1`, for a prerelease on the `next` tag.
3. The [Release workflow](.github/workflows/release.yml) checks the versions match, runs the tests and publishes.

## Contributing and security

Contributions are welcome: read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## License

[MIT](LICENSE) © MindAndScript
