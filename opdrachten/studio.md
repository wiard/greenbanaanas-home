# Opdracht: De Studio wordt echt (fase 1)

Maak van de World iridium de eerste bewoonde World van Greenbanaanas. Bouw een MCP-server die `site/worlds/iridium.json` leest, bij elke aanroep de grondwet en de World-regels afdwingt, en elke transitie vastlegt in een dagboek met RFC 6962-hashes. Publiceer het dagboek op de website, met een pagina waar iedereen in de browser zelf kan nagaan dat de keten klopt.

Lees eerst `AGENTS.md`, `HANDOFF.md`, `site/worlds/schema.md` en `site/worlds/grondwet.json`.

## Toestemming van de eigenaar voor deze opdracht

- Je werkt zelfstandig door zonder tussentijds om toestemming te vragen.
- **Uitzondering op AGENTS.md:** voor deze opdracht mag je zelf committen en pushen naar `main`. Commit in logische stappen met duidelijke Nederlandse commit-boodschappen. Push pas als alle tests slagen en de pagina in een browser is gecontroleerd.
- Wat blijft gelden: geen geheimen of sleutels in de repo, niets buiten deze repo wijzigen, geen force-push, geen geschiedenis herschrijven, geen bestaande pagina's verwijderen.
- Stop en meld het in plaats van door te gaan als iets onomkeerbaar of buiten deze opdracht zou zijn.

## Waarom

De routekaart op `/land.html` zegt: fase 1 "Studio wordt echt", met als poort "eerste transitie via de server". Tot nu toe beslist alleen het Veldspel in de browser. In deze fase beslist voor het eerst een server, en het bewijs daarvan staat openbaar en controleerbaar online.

## Deel 1: de MCP-server (`mcp/`)

Map `mcp/` in de root van de repo. GitHub Pages publiceert alleen `site/`, dus de servercode komt niet online als pagina, wel in de repo.

- Node.js (versie 20 of hoger), de officiële MCP TypeScript-SDK `@modelcontextprotocol/sdk`, transport via stdio. Zo min mogelijk andere afhankelijkheden.
- Namespace `greenbanaanas`. De server leest bij het starten `site/worlds/grondwet.json` en `site/worlds/iridium.json`, berekent de World-hash precies zoals `schema.md` voorschrijft, en weigert te starten als het World-bestand de keuring niet doorstaat.
- **Elke transitie van iridium is een tool**, met de naam `iridium.<transitie>` (of `iridium_<transitie>` als de SDK geen punt toestaat). De beschrijving van de tool noemt het label, het niveau en de reden.
- Elke aanroep geeft de avatar mee (standaard `BANANA-0001`) en een rol. De server controleert of die rol de transitie mag aanroepen.
- **ALLOW:** wordt uitgevoerd. **ASK:** wordt niet uitgevoerd maar komt in een wachtrij met een id; het antwoord zegt dat een mens moet goedkeuren. **BLOCK:** wordt geweigerd. Ook geweigerde en wachtende aanroepen komen in het dagboek.
- **Goedkeuren** gebeurt door een mens, buiten de agent om: `npm run goedkeuren -- <id>` (en `npm run afwijzen -- <id>`). Goedkeuren voert de transitie uit en schrijft zowel de goedkeuring als de uitvoering als blad in het dagboek. Er is geen tool waarmee een agent zichzelf kan goedkeuren.
- **Uitvoering:** standaard in **proefmodus**: de server beschrijft wat er zou gebeuren en legt dat vast, zonder bestanden buiten de repo aan te raken. Met een omgevingsvariabele `IRIDIUM_IMPORT_SCRIPT` (pad naar `iridium-import.py`) en `IRIDIUM_MODE=echt` mag `importmapMaken` dat script echt aanroepen. Elk blad vermeldt of het proef of echt was. Raak in deze opdracht zelf niets buiten de repo aan; test alleen in proefmodus.

### Het dagboek

- Append-only, één regel JSON per blad, in `mcp/data/dagboek-iridium.jsonl` (die map staat in `.gitignore`).
- Elk blad bevat minstens: volgnummer, tijd (ISO 8601), namespace, avatar, rol, world, World-hash, transitie, de volledige aanroep `greenbanaanas::<avatar>.iridium.<transitie>()`, niveau, uitkomst (uitgevoerd / wacht / goedgekeurd / afgewezen / geweigerd), modus (proef / echt), de hash van het vorige blad, en de eigen hash.
- Bladhash volgens RFC 6962: SHA-256 over `0x00` + de canonieke JSON van het blad zonder het veld `hash`. Knooppunten: SHA-256 over `0x01` + links + rechts. Merkle-root volgens RFC 6962 (splitsen bij de grootste macht van 2 kleiner dan n).
- `npm run publiceer` schrijft `site/dagboek/iridium.json` met: de World-hash, het aantal bladen, de Merkle-root, de tijd van publicatie, en alle bladen. Geen persoonlijke gegevens of paden van de eigenaar in de gepubliceerde bladen.
- Leg in `mcp/README.md` vast welke canonieke JSON en hashberekening je gebruikt, zodat iemand anders het onafhankelijk kan narekenen.

### Tests (`node --test`)

- Grondwet: een World die een finale regel versoepelt, laat de server niet starten.
- ALLOW wordt uitgevoerd, ASK komt in de wachtrij, BLOCK wordt geweigerd, en een rol die iets niet mag, wordt geweigerd. Alles komt in het dagboek.
- Goedkeuren voert een wachtende transitie uit; dubbel goedkeuren kan niet.
- RFC 6962: test de lege boom (`e3b0c442…b855`), het blad van een lege invoer (`6e340b9c…3a1d`) en een boom van drie bladen tegen een eigen, onafhankelijke berekening.
- Een gewijzigd blad breekt de keten, en de controle wijst het juiste blad aan.
- De hash van `iridium.json` is `4b9135f4f7bc…`, gelijk aan `schema.md`.

### Aansluiten

Beschrijf in `mcp/README.md` hoe je de server aansluit in Claude Desktop, Codex en Antigravity (stdio-configuratie met het pad naar `mcp/`), en hoe je met de MCP Inspector (`npx @modelcontextprotocol/inspector`) de tools uitprobeert.

## Deel 2: de eerste echte transities

Draai de server en doe via MCP (met de Inspector of een klein testprogramma dat als MCP-client werkt, niet door de functies direct aan te roepen) een korte, echte sessie in proefmodus:

1. `samplesNormaliseren` (ALLOW)
2. `importmapMaken` (ALLOW)
3. `importeren` (ASK), daarna `npm run goedkeuren`
4. `importerenMetOverschrijven` (BLOCK)
5. `testen` (ALLOW)

Publiceer het dagboek met `npm run publiceer`. Dit zijn de eerste bladen van een bewoonde World. Verzin er niets bij.

## Deel 3: de Studio-pagina (`site/studio.html`)

Een zelfstandige pagina in de stijl van de site (zie `AGENTS.md`), Nederlands.

1. Kop: "De Studio is bewoond", met één zin: hier staan de eerste transities die niet een browser, maar een server heeft beoordeeld.
2. Een tijdlijn van alle bladen uit `site/dagboek/iridium.json`: tijd, aanroep, niveau als gekleurd label (ALLOW groen, ASK amber, BLOCK rood), uitkomst, proef of echt, en de korte hash. Een ASK met goedkeuring is zichtbaar als twee stappen.
3. **Verifieer zelf.** Een knop die in de browser, met Web Crypto, elk blad opnieuw hasht, de keten controleert en de Merkle-root opnieuw berekent, en het resultaat naast de gepubliceerde root toont. Leg in twee zinnen uit dat dit werkt zonder Greenbanaanas te vertrouwen.
4. **Sabotagetest.** Een knop die in de browser één letter van een blad verandert (alleen lokaal, niet op de server) en laat zien welk blad breekt en dat de root niet meer klopt. Daarna "Herstel".
5. De World: naam, World-hash met link naar `/worlds/iridium.json`, en de zes transities met hun niveau.
6. Hoe dit werkt, kort en zonder jargon bovenaan: agent, server, regels van de World, mens die goedkeurt, dagboek. Een eenvoudige tekening (SVG) van die stroom.
7. Eerlijk: zeg dat de transities in proefmodus zijn uitgevoerd (zolang dat zo is) en dat verankering op Bitcoin een volgende fase is.
8. Links naar `/land.html`, `/bouw.html`, `/worlds/` en `/play.html`.

Werkt op een telefoon, toegankelijk, geen animatie bij `prefers-reduced-motion`.

## Deel 4: aansluiten op de rest van de site

- `site/worlds/index.html`: bij iridium een link "Bekijk het dagboek" naar `/studio.html`.
- `site/land.html`: bij het district Studio een link naar `/studio.html`. Verander alleen die plek. Staat de Studio daar als "gepland", maak er dan "bewoond, in proefmodus" van.
- De homepage verander je niet.

## Klaar als

- Alle tests slagen (`npm test` in `mcp/`).
- `site/studio.html` laadt zonder fouten in de console, de verificatie in de browser geeft dezelfde root als de server, en de sabotagetest breekt het juiste blad.
- Alles is gecommit en gepusht, en na publicatie door GitHub Pages controleer je `https://greenbanaanas.com/studio.html` live.
- `HANDOFF.md` is bijgewerkt: wat er is gebouwd, hoe je de server start, de Merkle-root van het gepubliceerde dagboek, en wat de volgende stap is (fase 2: naar de cloud).
- Je laatste bericht noemt alle commits, alle gemaakte en gewijzigde bestanden, en de gepubliceerde Merkle-root.
