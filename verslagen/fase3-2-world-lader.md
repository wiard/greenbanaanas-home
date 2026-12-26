# Fase 3, taak 2 — World-lader

Uitvoerder: Codex. Branch: `codex/fase3-2-world-lader`. Niet gepusht.

## Implementatie

- `cloud/src/world.js`: expliciete imports van iridium, wifi, tesla en bitmap. Alle vier worden bij module-initialisatie via `laadWorld` met `valideerEnHashWorld` gekeurd. Een afkeuring stopt het laden en vermeldt bestandsnaam en reden. `WORLDS` bevat per World het gevalideerde object, World-hash, grondwet en grondwet-hash. Alle bestaande exports blijven compatibel en verwijzen waar nodig naar iridium.
- `cloud/src/mcp-handler.js`: registreert per World dezelfde toolstructuur met naam `<world.id>.<transitie.id>`, niveaus en rollen uit de World. Namespace-transities worden per World alleen aan bevoegde sessies aangeboden. Eén adres `/mcp`, servernaam `greenbanaanas-mcp`. Bestaande iridium-tools en hun invoerschema's blijven behouden.
- De stub blijft uitsluitend iridium bedienen. Nieuwe Worlds geven bij aanroepen `isError: true` met `uitkomst: niet-beschikbaar`, zonder stub-aanroep of dagboekmutatie. Dit voorkomt dat een namespace-transitie zoals `wifi.dagboekNotitie` in het iridium-dagboek terechtkomt. Uitvoering en eigen dagboeken volgen in taken 3 en 4.
- `cloud/test/cloud.test.js`: tests voor vier vaste hashes, grondwet-hash, afkeuring van corrupte World met bestandsnaam en reden, toolnamen/niveaus/rollen voor beide sessierollen, namespace-transities, servernaam en afscherming van nieuwe Worlds. De bestaande expliciete lijst van zes iridium-tools blijft gecontroleerd.

## UX

De connector ontdekt alle vier Worlds via één adres. Nieuwe tools melden eerlijk dat uitvoering nog ontbreekt; bestaande iridium-aanroepen blijven werken.

## Verificatie

- `cd cloud && npm test`: **11/11 geslaagd**.
- `cd mcp && npm test`: **13/13 geslaagd**.
- `git diff --check`: geslaagd.
- World-hashes ongewijzigd: iridium `4b9135f4f7bc`, wifi `50587b897467`, tesla `f2e9f4101e3f`, bitmap `12f7577249a7`; grondwet `6d97f853c9e9`.
- Geen pagina's gewijzigd; browsercontrole niet van toepassing. Geen deploy uitgevoerd.
- Afhankelijkheden lokaal met `npm ci` geïnstalleerd; geen package- of lockfiles gewijzigd.

## Bestanden en overdracht

Gewijzigd: `cloud/src/world.js`, `cloud/src/mcp-handler.js`, `cloud/test/cloud.test.js`, `HANDOFF.md`.
Nieuw: `verslagen/fase3-2-world-lader.md`.

De codewijzigingen blijven binnen de drie toegestane bestanden. Het verslag is expliciet gevraagd; HANDOFF is bijgewerkt volgens de repo-overdrachtsregels. Geen andere bestanden gewijzigd.

Volgende stap: beoordeling en daarna taak 3 (per-World Durable Objects en dagboeken). Commitboodschap: `Laad en registreer alle Worlds via één MCP-server`.
