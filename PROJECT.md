# Amistech Log

## Cíl

Jednoduchý, minimalistický web s přehledem aktualizací pro **My Summer Car** a **My Winter Car**. Poběží na Cloudflare Workers a zdrojový kód bude v soukromém GitHub repozitáři.

## Podoba webu

- Dvě záložky: **My Summer Car changelog** a **My Winter Car changelog**.
- Aktuality v obráceném chronologickém pořadí.
- Každá položka má datum, název, poznámky k aktualizaci a odkaz na původní oznámení.
- Jednoduchý responzivní vzhled, světlý a tmavý režim.
- Dvě střídmé barevné varianty: letní zelená a zimní modrá; zbytek UI zůstává neutrální.
- Aktualizace jsou vysázené po řádcích; datum, osa a obsah mají vlastní sloupce. Tečka je vycentrovaná na osu.

## Zdroj a synchronizace

- Zdrojem jsou vývojářem zveřejněné **Steam Community patch notes** z veřejného Steam Web API `ISteamNews/GetNewsForApp/v2/`; pro plný text se využívá Steam Community RSS / oznámení.
- SteamDB může posloužit ke kontrole přehledu, ale web na něm nebude záviset.
- App ID: My Summer Car `516750`; My Winter Car `4164420`.
- Cloudflare Worker bude každou hodinu načítat patch notes a ukládat je do Cloudflare D1. Klíčem pro deduplikaci bude Steam `gid`.
- API webu vrátí uložené záznamy pro zvolenou hru. Každá odrážka je samostatný řádek; odkaz vede na originální oznámení.
- Veřejná API odpověď může změnit formát nebo být nedostupná; při chybě synchronizace ponechat poslední uložené záznamy.

## Stav MVP

- [x] Základní stránka se dvěma přepínatelnými záložkami.
- [x] Worker API pro seznam aktualit.
- [x] D1 migrace a hodinová synchronizace Steam API.
- [x] Prázdný a chybový stav.
- [x] Cloudflare účet připojen, D1 databáze vytvořena a migrace aplikována.
- [x] Soukromé GitHub repo `Spagy69/AmistechLog` založeno; první verze pushnuta.
- [x] Předsazovací náhled na localhost se synchronizovanými poznámkami.
- [x] Vzhled doladěn podle Unslop: sans-serif, neutrální plochy, herní barevný akcent, vycentrovaná timeline, tmavý režim.
- [x] Nasadit na Cloudflare Workers po odsouhlasení náhledu.
- [x] Ověřit veřejnou stránku, obě API a první produkční synchronizaci.

## GitHub a nasazení

- Soukromý repozitář: `Spagy69/AmistechLog`.
- Změny pushovat přes Git; nikdy neukládat přístupové tokeny do repozitáře.
- Cloudflare nasazení provést přes Wrangler; účet a D1 už jsou nakonfigurované.
- Náhled před nasazením: `http://127.0.0.1:8787/`.
- Produkční web: `https://amistech-log.spagy.workers.dev/`.
- První synchronizace naplnila D1: MSC 28 položek, MWC 12 položek. Další běhy každou hodinu podle Cron Triggeru `0 * * * *`.

## Průběžná údržba plánu

`PROJECT.md` udržovat jako hlavní záznam cíle, stavu a důležitých rozhodnutí. Po každém větším kroku upravit checklist a zaznamenat změněná rozhodnutí.

Design direction: patch notes pro hráče; věcný, lehce opotřebovaný, přehledný charakter; svět finské garáže a zimních silnic; barva se soustředí do herních akcentů a samotných poznámek; podpisový prvek je tenká timeline s přesně vycentrovanými body.
