# Contributing

Thanks for helping improve Amistech Log. Keep changes focused and preserve the simple two-game changelog experience.

## Local setup

1. Install Node.js and npm.
2. Install dependencies with `npm ci`.
3. Create the local D1 schema with `npx wrangler d1 migrations apply amistech-log --local`.
4. Start the Worker with `npx wrangler dev --test-scheduled`.
5. Request `http://localhost:8787/__scheduled` to populate the local database immediately.

The scheduled request calls the real public Steam endpoints but writes to the local D1 database. Do not add production credentials or production data to the repository.

## Before opening a pull request

- Run `npx tsc --noEmit`.
- Run `npx wrangler deploy --dry-run`.
- Review the diff for generated artifacts, secrets, personal information, and unrelated changes.
- Update `docs/ARCHITECTURE.md` or `PROJECT.md` when behavior or operating assumptions change.
- Keep UI text in English and maintain keyboard-accessible tabs and theme controls.

## Data and copy

Use public Steam Community sources and keep a link to the original announcement. Do not copy game assets, logos, screenshots, or unrelated content into the repository. Keep patch notes in D1 at runtime rather than checking scraped announcements into source control.

## Reporting a problem

For a reproducible bug, include the page URL, affected game tab, browser, and steps to reproduce. Do not include access tokens, account details, private URLs, or local machine paths.
