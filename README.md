# Amistech Log

Minimalistický přehled patch notes pro My Summer Car a My Winter Car. Aktualizace se synchronizují z veřejného Steam Web API a Steam Community RSS a ukládají do Cloudflare D1. Stránka i API běží na Cloudflare Workers.

## Lokální spuštění

```sh
npm install
npx wrangler d1 migrations apply amistech-log --local
npm run dev
```

Produkční synchronizace běží každou hodinu.

## Cloudflare nasazení

1. Přihlásit Wrangler příkazem `npx wrangler login`.
2. Vytvořit D1 databázi: `npx wrangler d1 create amistech-log`.
3. Zkopírovat vrácené `database_id` do `wrangler.jsonc` místo `REPLACE_WITH_D1_DATABASE_ID`.
4. Použít migrace: `npm run db:remote`.
5. Nasadit Worker: `npm run deploy`.

## Zdroje

- My Summer Car — Steam App ID `516750`
- My Winter Car — Steam App ID `4164420`
- Zobrazují se položky Steam Community s tagem `patchnotes`. Odkaz u každé položky vede na původní oznámení.

Soukromý zdrojový repozitář: [Spagy69/AmistechLog](https://github.com/Spagy69/AmistechLog).

Design direction adapted with Unslop by Damir Sokolovsky, licensed under CC BY 4.0.
