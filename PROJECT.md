# Amistech Log — Project Plan

## Goal

Maintain a small, reliable changelog for My Summer Car (MSC) and My Winter Car (MWC). The public site runs on Cloudflare Workers, with D1 storing synchronized announcements.

## Product

- Two tabs: My Summer Car and My Winter Car
- Newest updates first, with dates, titles, individually formatted change notes, and links to Steam
- Responsive layout, light/dark theme, summer green and winter blue accents
- No accounts, analytics, or user-submitted data

## Sources and synchronization

- Steam's public `ISteamNews/GetNewsForApp` API supplies patch-note entries (`appid` 516750 and 4164420).
- Steam Community sources provide announcement text and original links: RSS for MWC and the announcements page for MSC.
- A Cloudflare Cron Trigger runs hourly (UTC). Entries are upserted into D1 using Steam `gid` as the unique key.
- `/api/msc` and `/api/mwc` return the stored entries. If a sync fails, existing D1 records remain available.
- SteamDB can be used for manual cross-checking; the application does not depend on it.

## Design direction

Patch notes for players: practical, calm, and a little worn; the world is a Finnish garage beside summer roads and winter ice. The interface stays neutral, game colors are restrained accents, and a thin aligned timeline is the signature detail.

## Current status

- [x] Two accessible, keyboard-operable game tabs
- [x] Worker API backed by D1
- [x] Hourly production Cron Trigger
- [x] Local and remote D1 migrations
- [x] Separate line formatting for change notes
- [x] Responsive light/dark themes
- [x] Production deployment and first data sync
- [x] Public production checks: page and both APIs respond successfully
- [ ] Continue monitoring Steam source format changes

Production site: https://amistech-log.spagy.workers.dev/

## Repository and safe operations

- Keep project documentation and source in English.
- Never commit credentials, local database files, `.dev.vars`, or personal machine paths.
- Use a separate D1 database when deploying a fork or a development environment.
- Keep this plan updated after substantial product or deployment changes.

## Further reading

- [README.md](README.md) — setup and deployment
- [CONTRIBUTING.md](CONTRIBUTING.md) — local development and change workflow
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — data flow and component responsibilities
