# Amistech Log

## Cíl

Jednoduchý, minimalistický web s přehledem aktualizací pro **My Summer Car** a **My Winter Car**. Poběží na Cloudflare Workers a zdrojový kód bude v soukromém GitHub repozitáři.

## Podoba webu

- Dvě záložky: **My Summer Car changelog** a **My Winter Car changelog**.
- Aktuality v obráceném chronologickém pořadí.
- Každá položka má datum, název, poznámky k aktualizaci a odkaz na původní oznámení.
- Jednoduchý responzivní vzhled bez zbytečných funkcí.

## Zdroj a synchronizace

- Primární zdroj jsou vývojářem zveřejněné **Steam Community patch notes**, vyfiltrované podle tagu `patchnotes` z veřejného Steam Web API `ISteamNews/GetNewsForApp/v2/`.
- SteamDB může posloužit ke kontrole přehledu, ale web na něm nebude záviset.
- App ID: My Summer Car `516750`; My Winter Car `4164420`.
- Cloudflare Worker bude každou hodinu načítat patch notes a ukládat je do Cloudflare D1. Klíčem pro deduplikaci bude Steam `gid`.
- API webu vrátí uložené záznamy pro zvolenou hru. Zobrazí se celé poznámky, které Steam API poskytne; HTML se před vykreslením bezpečně očistí. Odkaz povede na originální oznámení.
- Veřejná API odpověď může změnit formát nebo být nedostupná; při chybě synchronizace ponechat poslední uložené záznamy.

## Stav MVP

- [x] Základní stránka se dvěma přepínatelnými záložkami.
- [x] Worker API pro seznam aktualit.
- [x] D1 migrace a hodinová synchronizace Steam API.
- [x] Prázdný a chybový stav.
- [ ] Přihlásit Cloudflare účet, vytvořit D1 databázi a doplnit její ID.
- [ ] Nasadit na Cloudflare Workers.

## GitHub a nasazení

- Soukromý repozitář: `Spagy69/AmistechLog`.
- Změny pushovat přes Git; nikdy neukládat přístupové tokeny do repozitáře.
- Cloudflare nasazení provést přes Wrangler po přihlášení k účtu a vytvoření D1 databáze.

## Průběžná údržba plánu

`PROJECT.md` udržovat jako hlavní záznam cíle, stavu a důležitých rozhodnutí. Po každém větším kroku upravit checklist a zaznamenat změněná rozhodnutí.
