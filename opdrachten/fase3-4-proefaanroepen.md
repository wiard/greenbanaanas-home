# Opdracht: Proefaanroepen voor wifi, tesla en bitmap (fase 3, taak 4)

## Doel

Nu geven wifi, tesla en bitmap-tools `uitkomst: "niet-beschikbaar"`. Breid `StudioWorldDO` en de MCP-handler uit zodat alle vier Worlds proefaanroepen verwerken volgens hun eigen transities.

Na deze taak schrijft elke tool (ALLOW, ASK, BLOCK) een blad naar het dagboek van zijn eigen World.

## Wat je mag wijzigen

- `cloud/src/studio-do.js` — proefuitvoering per World
- `cloud/src/mcp-handler.js` — rolparameter per World (niet meer alleen `eigenaar`/`agent`)
- `cloud/src/index.js` — `/goedkeuren` per World (optioneel, als tijd: anders taak 5)
- `core/proef.js` — proefomschrijvingen voor wifi, tesla, bitmap
- `cloud/test/cloud.test.js` — tests uitbreiden
- Geen andere bestanden

## Wat je niet mag wijzigen

- Bestanden in `site/worlds/` (geen World-hashes veranderen)
- `core/crypto.js` of `core/grondwet.js`
- Bestaande bladen in iridium

## Eisen

1. **Proefuitvoering per World**: ALLOW-transities van wifi, tesla, bitmap worden uitgevoerd in proefmodus en schrijven een blad. BLOCK-transities geven `uitkomst: "geweigerd"` met een blad. ASK-transities gaan naar de wachtrij van die World.

2. **Rollen per World**:
   - iridium: `eigenaar`, `agent`
   - wifi: `beheerder`, `agent`
   - tesla: `bestuurder`, `agent`
   - bitmap: `eigenaar`, `agent`

   De MCP-handler moet de rolparameter aanpassen aan de World (niet hardcoded `eigenaar`/`agent`).

3. **Proefomschrijvingen**: Voeg proefomschrijvingen toe in `core/proef.js` voor:
   - wifi: `meten`, `kanaalWijzigen`, `firmwareUpdaten`, `fabrieksreset`
   - tesla: `statusLezen`, `verwarmen`, `ladenHerstarten`, `ontgrendelen`, `laatRijden`
   - bitmap: `districtControleren`, `parcelControleren`, `eigenaarOpvragen`, `vestigingControleren`, `claimen`, `verdelen`, `overdragen`

4. **Bitmap-controles**: bitmap-transities melden eerlijk "proef: geen Bitcoin-gegevens geraadpleegd" (geen echte Bitcoin-API).

5. **Tests**: Test per World: één ALLOW (slaagt), één BLOCK (geweigerd + blad), één ASK waar aanwezig (wacht + blad).

## Vaste eisen (uit het plan)

- iridium-bladen ongewijzigd, root `4f48df02579f`
- World-hashes ongewijzigd
- Alle tests in `mcp/` en `cloud/` slagen

## Klaar als

- [ ] `wifi.meten` als agent schrijft een blad naar `/dagboek/wifi.json`
- [ ] `wifi.fabrieksreset` geeft BLOCK met blad
- [ ] `tesla.statusLezen` als agent schrijft een blad
- [ ] `bitmap.parcelControleren` meldt "proef: geen Bitcoin-gegevens geraadpleegd"
- [ ] `npm test` in `cloud/` slaagt

## Oplevering

- Commit op je branch, niet pushen
- Schrijf je verslag in `verslagen/fase3-4-proefaanroepen.md`
