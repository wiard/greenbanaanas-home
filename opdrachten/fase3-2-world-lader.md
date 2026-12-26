# Opdracht: World-lader voor alle Worlds (fase 3, taak 2)

## Doel

`cloud/src/world.js` laadt nu alleen `iridium.json`. Breid dit uit zodat alle World-bestanden in `site/worlds/` (behalve `grondwet.json` en `schema.md`) worden geladen, gekeurd tegen de grondwet, en beschikbaar gemaakt voor de MCP-handler.

Na deze taak registreert de MCP-server tools voor iridium, wifi, tesla én bitmap.

## Wat je mag wijzigen

- `cloud/src/world.js` — de World-lader
- `cloud/src/mcp-handler.js` — toolregistratie per World
- `cloud/test/cloud.test.js` — tests uitbreiden voor meerdere Worlds
- Geen andere bestanden

## Wat je niet mag wijzigen

- Bestanden in `site/worlds/` (geen World-hashes veranderen)
- `core/` (cryptofuncties blijven hetzelfde)
- Bestaande toolnamen van iridium moeten identiek blijven

## Eisen

1. **Laden en keuren**: Importeer `wifi.json`, `tesla.json` en `bitmap.json` naast `iridium.json`. Valideer elke World bij het laden met `valideerEnHashWorld`. Als een World de keuring niet haalt, gooi een duidelijke fout met bestandsnaam en reden.

2. **Export**: Exporteer een array of object met alle gevalideerde Worlds, zodat `mcp-handler.js` tools kan registreren per World. Houd de bestaande exports (`GRONDWET`, `GRONDWET_HASH`, `WORLD`, `WORLD_HASH`, `VERWACHTE_IRIDIUM_HASH`) compatibel.

3. **Toolregistratie**: In `mcp-handler.js`, registreer tools voor elke World. Toolnamen blijven `<world.id>.<transitie.id>` (bijv. `wifi.iotApparaat`). Namespace-transities (zoals `dagboekNotitie`) worden per World geregistreerd.

4. **Eén MCP-adres**: Alle tools komen op `/mcp` (beslissing B1). De servernaam wordt `greenbanaanas-mcp` (niet per World).

5. **Bestaande adressen**: `/mcp` blijft werken; de stub naar `STUDIO_WORLD` blijft voorlopig alleen iridium bedienen (taak 3 voegt per-World stubs toe).

## Vaste eisen (uit het plan)

- World-hashes ongewijzigd: iridium `4b9135f4f7bc`, wifi `50587b897467`, tesla `f2e9f4101e3f`, bitmap `12f7577249a7`
- Grondwet ongewijzigd: `6d97f853c9e9`
- Alle tests in `mcp/` en `cloud/` slagen

## Klaar als

- [ ] Toollijst van iridium is identiek aan vóór deze wijziging
- [ ] wifi, tesla en bitmap verschijnen in de toollijst met juiste namen, niveaus en rollen
- [ ] Een corrupte World (testgeval) wordt geweigerd met duidelijke fout
- [ ] `npm test` in `cloud/` slaagt

## Oplevering

- Commit op je branch, niet pushen
- Schrijf je verslag in `verslagen/fase3-2-world-lader.md`
