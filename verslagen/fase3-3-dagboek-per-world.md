# Fase 3, taak 3 — Eén dagboek per World

Uitgevoerd op branch `codex/fase3-3-dagboek-per-world`. Niet gepusht of gedeployd.

## Implementatie en gebruikersprobleem

Elke World heeft nu een eigen Durable Object, geadresseerd met `idFromName(world.id)`. De constructor vergelijkt de stabiele Object-id met de vier gevalideerde Worlds; dit werkt ook bij herstart zonder beschikbare naam. Iridium houdt dezelfde Object-id en database. De bestaande append-only tabellen en cryptofuncties blijven intact.

MCP-aanroepen, namespace-notities, World-hashes in resultaten, bladen en ondertekende aanroepen gebruiken de gekozen World. Dit voorkomt dat handelingen in wifi, tesla of bitmap in het iridium-dagboek verschijnen of dezelfde limiet verbruiken.

Publieke routes ondersteunen voor alle vier Worlds het dagboek, het verankeringsoverzicht en OTS-downloads. Onbekende Worlds krijgen een duidelijke JSON-fout met HTTP 404. OTS-links en downloadnamen bevatten de eigen World. Cron verwerkt alle vier Worlds onafhankelijk; een mislukking bij één World stopt de andere niet en wordt met World-id gelogd. Lege dagboeken worden niet verankerd.

## Verificatie

- `cd cloud && npm test`: **16/16 geslaagd**.
- `cd mcp && npm test`: **13/13 geslaagd**.
- Cloud-tests controleren lege dagboeken met root `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`, MCP-routering inclusief namespace-transities, aparte SQLite-tabellen en limieten, onbekende routes, eigen OTS-downloads, indiening en upgrade per World en cron bij een falende World.
- Bestaande regressietest bevestigt byte-identieke iridium-bladen #1 en #2, root `4f48df02579f754ca58755f3f053a0471b8585bfbf7c31d2f1de14163b128640` vóór nieuwe bladen en intacte keten na nieuwe bladen.
- Tests bevestigen ongewijzigde World-hashes en grondwethash. `site/worlds/` en `core/` zijn niet gewijzigd.
- Geen pagina's gewijzigd; HTTP-routes zijn via de Worker-testomgeving gecontroleerd. Geen live gegevens gewijzigd.

## Grenzen en vervolg

Alles blijft proefmodus. De goedkeurpagina blijft in deze taak op iridium gericht; World-selectie bij ASK en specifieke proefomschrijvingen volgen in taak 4 van het faseplan. Nieuwe Worlds staan daardoor wel in hun eigen wachtrij, maar worden nog niet via die pagina aangeboden.

## Bestanden

Gewijzigd: `cloud/src/studio-do.js`, `cloud/src/mcp-handler.js`, `cloud/src/index.js`, `cloud/test/cloud.test.js`, `HANDOFF.md`.

Nieuw: `verslagen/fase3-3-dagboek-per-world.md`.

Commit-boodschap: `Geef elke World een eigen dagboek en verankering`.
