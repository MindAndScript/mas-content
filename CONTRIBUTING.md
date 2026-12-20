# Contributing

Thanks for helping improve the MAS for Business SDK and starters.

## Before you start

- **Bugs and ideas:** open an issue first, so we can agree on the approach before you write code.
- **Security problems:** do not open an issue. See [SECURITY.md](SECURITY.md).
- **Never paste an API key** (`mns_live_…`, `mns_test_…`) or a webhook secret (`whsec_…`) in an issue, pull request or test. Use the fake keys already in `packages/content/test/fixtures.ts`.

## Setup

Needs Node 20.3 or later.

```bash
npm install
```

```bash
npm test
```

```bash
npm run typecheck
```

## Pull requests

- Keep each pull request to one change, and add or update tests for it.
- `npm run typecheck`, `npm test` and `npm run build` must pass; CI runs them on Node 20, 22 and 24.
- The SDK has no runtime dependencies. Please keep it that way.
- Update `packages/content/README.md` when you change what the package does, and add a line under "Unreleased" in `packages/content/CHANGELOG.md`.

By contributing you agree that your work is released under the [MIT License](LICENSE).
