# Fase 3, taak 5 — Pagina's fase 3

## Opgeleverd

De vier aangewezen site-pagina's zijn bijgewerkt zodat alle vier Worlds (`iridium`, `wifi`, `tesla` en `bitmap`) zichtbaar zijn met hun eigen live dagboek, en fase 3 in het Nederlands en Engels wordt beschreven:

- **`site/studio.html`**:
  - World-keuze toegevoegd met tabbladen in de kop (`Iridium · Studio`, `Wifi · Thuis`, `Tesla · Onderweg`, `Bitmap · Archief`, inclusief pijltoetsen) en een gesynchroniseerde dropdown bij de verificatie-sectie. Ondersteunt `?world=<id>` in de URL en werkt de URL bij bij wisselen; standaard is `iridium`.
  - Laadt per World het live dagboek van `https://mcp.greenbanaanas.com/dagboek/<world>.json`, de OpenTimestamps-verankeringen van `/dagboek/<world>/verankeringen.json` en het bijbehorende regelbestand `/worlds/<world>.json` met canonieke SHA-256-hash.
  - Behoudt alle bestaande functionaliteit: **Verifieer zelf** (inclusief verificatie van een leeg 0-bladen dagboek met lege RFC 6962 Merkle-root `e3b0c44298fc`), **Sabotagetest** + herstel (uitgeschakeld bij 0 bladen), **Bewijs voor dit blad** per blad via `site/bewijs-pad.js`, en het tabblad `Fase 1 (lokaal gepubliceerd)` voor `iridium`.
  - Toont bij 0 bladen een duidelijke lege status in de tijdlijn, en bij een nog niet bereikbaar dagboek (vóór uitrol van taak 6) een eerlijke melding zonder vastlopen.
  - **Reviewfix World-wissel**: bij `kiesWorld()` en bronwissel worden `origineelDagboek`, `actiefDagboek`, `sabotageInfo`, `laatsteVerificatie` en de tijdlijn direct leeggemaakt, worden de verificatie-, sabotage- en herstelknoppen direct uitgeschakeld met duidelijke laadstatus tot het nieuwe dagboek geladen (of onbereikbaar) is, en worden lopende verificaties (inclusief sabotagetest, herstel en blad-bewijs) en eerdere `fetch`-verzoeken geannuleerd.
  - Mobiele overflow op `390px` door lange URL's in `#sourceJsonLink` en `#timelineTag` opgelost (`390/390px`).
- **`site/worlds/index.html`**:
  - Links naar elk live dagboek toegevoegd: `/studio.html?world=iridium`, `/studio.html?world=wifi`, `/studio.html?world=tesla` en `/studio.html?world=bitmap`. Alle hashes en bestaande links zijn behouden.
- **`site/uitleg.html`**:
  - Nieuwe sectie `#fase3` toegevoegd die fase 3 beschrijft: één MCP-server voor vier Worlds (`iridium`, `wifi`, `tesla`, `bitmap`), elk een eigen dagboek met RFC 6962 Merkle-bewijzen per blad, en grondwet versie 2 (`6d97f853c9e9`) voor alle Worlds. Ook de rondleiding, routekaart (`In uitvoering · proefmodus`) en techniek-uitleg zijn gelijkgetrokken. Bestaande JavaScript ongewijzigd.
- **`site/en.html`**:
  - Nieuwe Engelse sectie `#phase-3` met dezelfde informatie over fase 3, plus bijgewerkte links en statusoverzicht (`In progress · dry run`, zonder fase 3 al als `Achieved` te claimen vóór live deploy). Bestaande JavaScript ongewijzigd.

## Verificatie

- **Headless Chrome (`1280×900` en `390×844` tegen lokale HTTP-server op `site/`)**:
  - `site/studio.html`: **0** console-, runtime- of lokale HTTP-fouten (`1280/1280px` en `390/390px`, 19 lokale links OK).
  - Live `iridium`-interactie: **Verifieer zelf** geeft `Geverifieerd` (`2 van 2 bladen`, root `4f48df02579f`), **Bewijs voor dit blad** geeft `Geldig` voor zowel blad #1 als blad #2, **Sabotagetest** detecteert ketenbreuk en herstel keert terug naar `Geverifieerd`, en het tabblad **Fase 1** verifieert 7 van 7 bladen.
  - World-keuze `?world=wifi`, `?world=tesla`, `?world=bitmap` (`1280×900` en `390×844`, met onderschept leeg fase-3 dagboek `aantalBladen: 0`, root `e3b0c44298fc`): **0** fouten, juiste World-hashes (`50587b897467`, `f2e9f4101e3f`, `12f7577249a7`), lege status zichtbaar, `Verifieer zelf` slaagt op de lege RFC 6962-root, `Sabotagetest` uitgeschakeld en `Fase 1`-tab verborgen.
  - `site/worlds/index.html`: **0** fouten (`1280/1280px`, `390/390px`), alle vier live dagboek-links en hashes aanwezig en werkend.
  - `site/uitleg.html` en `site/en.html`: **0** fouten (`1280×900` en `390×844`), alle lokale links en ankers werkend, secties `#fase3` en `#phase-3` aanwezig met alle gevraagde onderdelen.
- **Hashes (`core/crypto.js`)**: ongewijzigd — `grondwet` `6d97f853c9e9`, `iridium` `4b9135f4f7bc`, `wifi` `50587b897467`, `tesla` `f2e9f4101e3f`, `bitmap` `12f7577249a7`. Geen enkel bestand in `site/worlds/*.json`, `cloud/`, `mcp/` of `core/` is gewijzigd.
- **`git diff --check`**: geslaagd.

## Begrenzing en vervolg

- Op `https://mcp.greenbanaanas.com` staat op dit moment nog de fase-2c-Worker live (`iridium.json` geeft `200`, `wifi.json`/`tesla.json`/`bitmap.json` geven nog `404` totdat de eigenaar taak 6 deployt). Zodra taak 6 is uitgerold laden de drie nieuwe Worlds rechtstreeks hun eigen lege live dagboek zonder extra site-aanpassing.
- `node_modules` is niet geïnstalleerd in deze worktree; er zijn geen bestanden in `cloud/`, `mcp/` of `core/` aangeraakt. De losse RFC 6962-bewijstests zonder externe afhankelijkheden (`mcp/test/bewijs.test.js`) slaagden 3/3.
- Geen push of deploy uitgevoerd.

## Bestanden

- Gewijzigd: `site/studio.html`, `site/worlds/index.html`, `site/uitleg.html`, `site/en.html`, `HANDOFF.md`.
- Nieuw: `verslagen/fase3-5-paginas.md`.
- Branch: `agy/fase3-5-paginas`. Commitboodschap: `Werk site-pagina's bij voor fase 3 (vier Worlds)`.
