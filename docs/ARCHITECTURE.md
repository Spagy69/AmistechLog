# Architecture

## Overview

Amistech Log is a static front end and a small Cloudflare Worker API. The Worker serves files from `public/`, reads changelog records from D1, and synchronizes public Steam announcements on a Cron Trigger.

```text
Steam Web API + Steam Community sources
                  │ hourly sync
                  ▼
            Cloudflare Worker ── upsert ──► D1
                  │                         │
                  ├── static assets          └── /api/msc, /api/mwc
                  └─────────────────────────────────────► browser
```

## Data ingestion

`src/index.ts` defines two games and their Steam App IDs. During each scheduled run, it:

1. Requests `ISteamNews/GetNewsForApp/v2/` for each app and keeps entries tagged `patchnotes`.
2. Reads the MWC Steam Community RSS feed or the MSC announcements page for full text and canonical links.
3. Converts source HTML to plain text and stores each entry in D1. Steam `gid` is the primary key, so repeated syncs update existing records rather than duplicating them.

The Cron Trigger is `0 * * * *` (once per hour, UTC). A failed source request does not delete previously stored rows.

## Read path

- `GET /api/msc` returns My Summer Car entries.
- `GET /api/mwc` returns My Winter Car entries.
- Both endpoints return up to 100 newest entries by default and accept a `limit` query parameter.
- Static HTML, CSS, and JavaScript live in `public/`. The browser renders note text with DOM text nodes and links to Steam for the original announcement.

## D1 schema

The migration in `migrations/0001_create_updates.sql` creates the `updates` table and an index on `(game, published_at)`. Records include the game key, Steam `gid`, title, plain-text body, publication time, source URL, and last sync time.

## Local vs production

`wrangler dev` uses local D1 persistence unless remote bindings are deliberately enabled. Apply migrations locally before starting the Worker. Deployment uses the D1 binding in `wrangler.jsonc`; forks should create a separate D1 database and replace its `database_id` before deploying.
