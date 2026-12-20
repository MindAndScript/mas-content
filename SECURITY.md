# Security policy

## Reporting a vulnerability

Please report security problems privately, never in a public issue:

- **Preferred:** open a private report from this repository's **Security** tab ("Report a vulnerability").
- **Or email** developer@mindandscript.com with the subject "Security report: mas-content".

Include what you found, how to reproduce it, and the package version. We reply within 3 working days and keep you updated until it is fixed. Please give us a reasonable time to release a fix before you share details publicly.

This policy covers the code in this repository, such as the `@mindandscript/content` package and the starters. For problems with the MAS for Business service or the Content API itself, use the same email address.

## Supported versions

Security fixes go into the latest published version of `@mindandscript/content`.

## If your API key or webhook secret leaks

Revoke the key or rotate the webhook secret in your MAS for Business portal straight away, then create a new one. A leaked key cannot be recovered or made safe.
