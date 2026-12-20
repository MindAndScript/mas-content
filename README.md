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

Releases publish from GitHub Actions with npm provenance; nobody publishes from their own machine.

1. In a pull request, set the same version in `packages/content/package.json` and `SDK_VERSION` in `packages/content/src/client.ts`, and move the "Unreleased" notes in `packages/content/CHANGELOG.md` under that version.
2. After it merges, publish a GitHub release tagged `v<version>`, such as `v0.2.0`. Use a tag with a hyphen, such as `v0.2.0-beta.1`, for a prerelease on the `next` tag.
3. The [Release workflow](.github/workflows/release.yml) checks the versions match, runs the tests and publishes.

## Security

See [SECURITY.md](SECURITY.md). Contributions: [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
