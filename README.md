# mas-content

Everything for building a blog on the **MAS for Business Content API**.

| Folder | What it is |
|---|---|
| [`packages/content`](packages/content) | [`@mindandscript/content`](packages/content/README.md): the API client, post styles, SEO helpers, React components and webhook verification |
| [`starters`](starters) | Ready-to-deploy Next.js and Astro blogs (coming soon) |

API reference: https://mindandscript.com/developers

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

Bump `version` in `packages/content/package.json` (and `SDK_VERSION` in `src/client.ts`), then publish from the package folder:

```bash
npm publish -w packages/content
```

`prepublishOnly` runs the typecheck, tests and build first.

## License

MIT
