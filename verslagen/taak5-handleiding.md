# Taak 5 — Handleiding voor de eigenaar

Datum: 26 december 2026. Branch: `agy/taak5-handleiding`. Lokaal gecommit op expliciet verzoek van de eigenaar; niet gepusht of gedeployd.

## Status

**Afgerond.** De handleiding voor de eigenaar staat klaar in `wanderer/LEESMIJ.md`, en zowel `site/uitleg.html` als `site/studio.html` leggen nu kort uit hoe ondertekende bladen werken en maken cryptografisch ondertekende bladen visueel herkenbaar.

## Wat is gedaan

### 1. `wanderer/LEESMIJ.md` (nieuw)

Een stap-voor-stap handleiding in gewone, heldere taal met alle vijf gevraagde onderdelen:

1. **Waar de sleutel hoort te staan:** buiten de repository (bijvoorbeeld `~/.greenbanaanas/wanderer.pem`), met `chmod 700` op de map en verplicht `chmod 600` op het sleutelbestand (wat `wanderer/teken.js` vóór het lezen afdwingt), en de harde regel om de sleutel nooit te delen of te committen.
2. **Het exacte commando voor de eerste handeling:** `iridium.samplesNormaliseren` met notitie `"Eerste handeling van The Wanderer zelf"`, inclusief het exacte `node wanderer/teken.js`-commando en een schematische uitleg van de JSON-uitvoer (`argumenten` + 12-tekens `vingerafdruk`) met uitsluitend plaatshouders en zonder sleutelmateriaal.
3. **De uitvoer aan Claude in `claude.ai` geven:** instructie voor `claude.ai` met de Google Drive- en Greenbanaanas MCP-connector, inclusief voorbeeldprompt en waarschuwing om na het ondertekenen geen enkel teken meer te wijzigen en nooit het sleutelbestand zelf te plakken.
4. **Wat er in het dagboek verschijnt:** een nieuw blad in `iridium` met `avatar: "BANANA-0001"`, `rol: "agent"`, `niveau: "ALLOW"`, `uitkomst: "uitgevoerd"`, `modus: "proef"` en `publiekeSleutelHash` passend bij `https://wanderer.greenbanaanas.com/agents/001.json`, direct narekenbaar op `studio.html`.
5. **Wat te doen als de handtekening wordt geweigerd:** concrete controlelijst langs de vier oorzaken (World-id/inhoud, vers tijdstip binnen 10 minuten / max. 1 minuut vooruit, eenmalige nonce per World, en sleutelvergelijking met `001.json`), plus herstel van `chmod 600` bij lokale rechtenfouten.

De handleiding bevat geen privésleutels, geen echte publieke sleutels en geen sleutelhashes. De privésleutel van The Wanderer is nergens gezocht, geopend of genoemd.

### 2. `site/uitleg.html` (gewijzigd)

- Nieuwe sectie `#ondertekende-bladen` (*Ondertekende bladen*) toegevoegd in de bestaande huisstijl (drie `.principle`-kaarten) met antwoorden op:
  - wat ondertekende bladen zijn (Ed25519-handtekening met vers tijdstip en eenmalige nonce, zonder extra rechten);
  - hoe je ze herkent (`publiekeSleutelHash` in het blad, 12-tekens markering op `/studio.html`, volledige 64 tekens in de bladgegevens);
  - waar je de publieke sleutel vindt (`https://wanderer.greenbanaanas.com/agents/001.json`).
- `.principle code { overflow-wrap: anywhere }` toegevoegd zodat lange paden zoals `wanderer.greenbanaanas.com/agents/001.json` netjes afbreken op smalle mobiele schermen.

### 3. `site/studio.html` (gewijzigd)

- Korte toelichting (`#ondertekendeUitleg`) boven de tijdlijn toegevoegd over ondertekende bladen, met directe link naar `/uitleg.html#ondertekende-bladen` en `https://wanderer.greenbanaanas.com/agents/001.json`.
- Visuele indicator op elk blad met `publiekeSleutelHash` toegevoegd:
  - Cyaan badge `Ondertekend · Ed25519` in `.leaf-tags` en opvallende `.leaf-signed`-balk met schild-icoon, tekst *Cryptografisch ondertekend (Ed25519)* en `publiekeSleutelHash` (eerste 12 tekens; volledige hash als tooltip en onder *Volledige bladhash en ketenverwijzing*).
  - Eerlijke onderscheiding: als een `BLOCK`-blad een geweigerde of ontbrekende handtekening vastlegt, toont de indicator rood `Handtekening geweigerd` / *Ed25519-handtekening geweigerd* met de getoetste `publiekeSleutelHash`, in plaats van ten onrechte te claimen dat de handtekening geldig was.
  - `.leaf-meta` veilig opgebouwd met DOM-nodes (`textContent`) in plaats van `innerHTML`-interpolatie, inclusief `publiekeSleutelHash` (12 tekens).

## Verificatie

- **Headless Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, via CDP op lokale HTTP-server voor `site/`):**
  - `site/uitleg.html` op `1280×900` en `390×844`: **0** console- of runtime-fouten, alle 11 lokale links (`HTTP 200`) en ankers werkend, sectie `#ondertekende-bladen` met 3 kaarten, `publiekeSleutelHash` en `001.json` zichtbaar.
  - `site/studio.html` (live dagboek `iridium`, 2 bladen) op `1280×900` en `390×844`: **0** console- of runtime-fouten, geen horizontale overflow (`1280/1280` en `390/390`), alle 7 lokale links (`HTTP 200`) en ankers werkend, uitlegkader `#ondertekendeUitleg` zichtbaar.
  - `site/studio.html` met synthetisch ondertekend testdagboek (3 bladen: niet-ondertekend blad #1, geldig ondertekend `BANANA-0001`-blad #2 met synthetische `publiekeSleutelHash`, en geweigerde-handtekening-blad #3) op `1280×900` en `390×844`:
    - blad #1 toont geen ondertekeningsbalk;
    - blad #2 toont badge `Ondertekend · Ed25519`, cyaan balk met *Cryptografisch ondertekend (Ed25519)* en de eerste 12 tekens van `publiekeSleutelHash`, volledige hash in `<details>`, en zowel **Verifieer zelf** (`Geverifieerd`, 3/3 bladen) als **Bewijs voor dit blad** (`Geldig`) slagen;
    - blad #3 toont eerlijk de rode balk `Ed25519-handtekening geweigerd` en badge `Handtekening geweigerd`;
    - **0** console- of runtime-fouten, geen horizontale overflow (`1280/1280` en `390/390`).
- **Sleutelmateriaal-controle op `wanderer/LEESMIJ.md`:** geen `-----BEGIN`-blokken, geen 64-tekens hashes, geen sleutelmateriaal.
- **Ongewijzigde bestanden & hashes:**
  - `iridium`: `4b9135f4f7bc`, `wifi`: `50587b897467`, `tesla`: `f2e9f4101e3f`, `bitmap`: `12f7577249a7`, `grondwet`: `6d97f853c9e9`.
  - Geen World-bestanden, `grondwet.json` of `cloud/`-bestanden gewijzigd.
- **CLI-tests & diff-check:**
  - `node --test wanderer/teken.test.js`: **4/4 geslaagd**.
  - `git diff --check`: geslaagd.

## Gemaakte en gewijzigde bestanden

- Nieuw: `wanderer/LEESMIJ.md`
- Nieuw: `verslagen/taak5-handleiding.md`
- Gewijzigd: `site/uitleg.html`, `site/studio.html`, `HANDOFF.md`
- Buiten de commit gelaten (ongewijzigd opdrachtbestand): `opdrachten/taak5-handleiding.md`
