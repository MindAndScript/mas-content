# Changelog

All notable changes to `@mindandscript/content`. Versions follow [semantic versioning](https://semver.org); while the version starts with 0, a minor version may include breaking changes.

## Unreleased

## 0.1.2

Documentation and package details only; no code changes.

- README: badges, links to the API docs, GitHub and changelog, and a Help and feedback section.
- Package details: author and more keywords, so the package is easier to find on npm.

## 0.1.1

- `WebhookEvent` now includes the `ping` event sent by Send test, as `PingWebhookEvent`. Post events are `PostWebhookEvent`; check `event.event` to tell them apart.

## 0.1.0

First release.

- API client for every Content API endpoint, with typed errors, retries and Next.js caching options.
- `styles.css` for post HTML, with light and dark mode and custom properties.
- SEO helpers: Next.js metadata, head tags, JSON-LD, sitemap and RSS.
- React components: `PostContent`, `PostCover`, `TableOfContents`, `JsonLd` and `PoweredBy`.
- Webhook signature verification.
