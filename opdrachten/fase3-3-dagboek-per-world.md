# Opdracht: Eén dagboek per World (fase 3, taak 3)

## Doel

Nu bedient de Durable Object `StudioWorldDO` alleen de World iridium (hardcoded `WORLD` en `WORLD_HASH`). Breid dit uit zodat elke World zijn eigen dagboek, wachtrij, verankeringen en rate-limiting krijgt.

Na deze taak heeft elke World (iridium, wifi, tesla, bitmap) een eigen Durable Object-instantie met een leeg dagboek (behalve iridium, die bestaande bladen behoudt).

## Wat je mag wijzigen

- `cloud/src/studio-do.js` — de Durable Object
- `cloud/src/mcp-handler.js` — stub per World in plaats van alleen iridium
- `cloud/src/index.js` — routes voor `/dagboek/<world>.json` en `/dagboek/<world>/verankeringen.json`
- `cloud/test/cloud.test.js` — tests uitbreiden voor meerdere dagboeken
- Geen andere bestanden

## Wat je niet mag wijzigen

- Bestanden in `site/worlds/` (geen World-hashes veranderen)
- `core/` (cryptofuncties blijven hetzelfde)
- Bestaande bladen in iridium (byte-identiek houden)

## Eisen

1. **World als parameter**: `StudioWorldDO` ontvangt de World-id (bijv. `iridium`, `wifi`) bij instantiatie via `idFromName(world.id)`. De constructor laadt de bijbehorende World uit de gevalideerde set in `world.js`.

2. **Per-World dagboek**: Elke World heeft een eigen SQLite-database met bladen, avatars, wachtrij, rate_limits, verankeringen en publieke_sleutels. Geen data-overlap tussen Worlds.

3. **Routes**:
   - `/dagboek/iridium.json` → iridium-dagboek (bestaande route, blijft werken)
   - `/dagboek/wifi.json`, `/dagboek/tesla.json`, `/dagboek/bitmap.json` → nieuwe dagboeken
   - `/dagboek/<world>/verankeringen.json` → verankeringen per World
   - `/dagboek/<world>/verankeringen/<id>.ots` → OTS-bewijs per World
   - Onbekende World → 404 met duidelijke fout

4. **MCP-handler**: De stub voor een World wordt bepaald door de World-id uit de transitie. Elke toolaanroep gaat naar de juiste Durable Object.

5. **Nieuwe Worlds beginnen leeg**: wifi, tesla en bitmap hebben 0 bladen en een lege root (`e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` — SHA-256 van leeg).

6. **Cron verankert per World**: De bestaande cron-job verankert nu per World apart. Roots per World zijn onafhankelijk.

## Vaste eisen (uit het plan)

- Blad #1 en #2 van iridium byte-identiek; root blijft `4f48df02579f` tot nieuwe bladen
- World-hashes ongewijzigd
- Alle tests in `mcp/` en `cloud/` slagen

## Klaar als

- [ ] `/dagboek/iridium.json` geeft hetzelfde resultaat als vóór de wijziging
- [ ] `/dagboek/wifi.json`, `/dagboek/tesla.json`, `/dagboek/bitmap.json` geven lege dagboeken met root `e3b0c442...`
- [ ] Toolaanroepen op wifi, tesla, bitmap schrijven naar hun eigen dagboek, niet naar iridium
- [ ] `npm test` in `cloud/` slaagt

## Oplevering

- Commit op je branch, niet pushen
- Schrijf je verslag in `verslagen/fase3-3-dagboek-per-world.md`
