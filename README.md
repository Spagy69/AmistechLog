# Amistech Log

An unofficial, lightweight changelog for [My Summer Car](https://store.steampowered.com/app/516750/My_Summer_Car/) and [My Winter Car](https://store.steampowered.com/app/4164420/My_Winter_Car/). Browse each game's Steam Community patch notes in one place, with light and dark themes.

**Live site:** [amistech-log.spagy.workers.dev](https://amistech-log.spagy.workers.dev/)

This is a fan project and is not affiliated with or endorsed by Amistech Games or Valve. Original announcements remain on Steam.

## Features

- Separate tabs for My Summer Car and My Winter Car
- Patch notes shown in reverse chronological order, with each change on its own line
- A responsive timeline with a game-specific accent color
- A light/dark theme switch that remembers the selected theme in the browser
- Hourly synchronization to Cloudflare D1, served by a Cloudflare Worker

## Data sources

The Worker reads public patch-note entries from Steam's `ISteamNews/GetNewsForApp` API. It uses the My Winter Car Steam Community RSS feed and the My Summer Car Steam Community announcements page to retrieve announcement text and original links. SteamDB is not required.

The two Steam App IDs are `516750` (My Summer Car) and `4164420` (My Winter Car). The site stores synced entries in D1 and links back to their original Steam announcements.

## Run locally

Requirements: Node.js and npm.

```sh
npm ci
npx wrangler d1 migrations apply amistech-log --local
npx wrangler dev --test-scheduled
```

Wrangler prints the local address, normally `http://localhost:8787`. To run the scheduled sync against the local database immediately, request `http://localhost:8787/__scheduled` while the dev server is running. The scheduled handler fetches public Steam data and writes it to the selected D1 database.

## Deploy your own copy

You need a Cloudflare account and Wrangler authentication. In your fork or clone:

1. Authenticate with `npx wrangler login`.
2. Create a D1 database with `npx wrangler d1 create amistech-log`.
3. Replace `d1_databases[0].database_id` in `wrangler.jsonc` with the ID returned for **your** database.
4. Apply the schema with `npx wrangler d1 migrations apply amistech-log --remote`.
5. Deploy with `npm run deploy`.

The Worker is configured to sync hourly using a UTC Cron Trigger. The deployment will receive its own `workers.dev` address unless you configure a custom domain.

## Development checks

```sh
npx tsc --noEmit
npx wrangler deploy --dry-run
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the local workflow and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for implementation details.

## Design attribution

The visual direction is adapted with [Unslop by Damir Sokolovsky](https://github.com/heydamir/unslop), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
