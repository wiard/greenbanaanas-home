# Taak 2 — Notitie-label

Uitgevoerd op branch `codex/taak2-notitie-label`. Niet gedeployd of gepusht.

## Implementatie en UX

Nieuwe bladen voor `dagboekNotitie` krijgen `modus: "notitie"`, zowel in de gehashte bladinhoud als in SQLite. Andere transities blijven `modus: "proef"`. Er bestaat in deze cloudcode geen afzonderlijk veld `proefAanroep`; de bestaande proeftransities blijven ongewijzigd werken. De modus wordt alleen bij het schrijven van nieuwe bladen bepaald; historische bladen worden niet aangepast.

De Studio toont `notitie` als eigen limoengroen label, behoudt `echt` en `proef`, en verduidelijkt de uitleg: eigenaarsnotities zijn echte vastleggingen, terwijl apparaattransities in proefmodus blijven. Zo ziet de bezoeker een eigenaarsnotitie niet langer als een simulatie. De bestaande rolcontrole blijft gelden: een agent wordt nog steeds met BLOCK geweigerd.

## Bestanden

- Gewijzigd: `cloud/src/studio-do.js`, `cloud/test/cloud.test.js`, `site/studio.html`, `HANDOFF.md`.
- Nieuw: `verslagen/taak2-notitie-label.md`.
- Het vooraf aanwezige, niet-gevolgde opdrachtbestand `opdrachten/taak2-notitie-label.md` is ongewijzigd en blijft buiten de commit.

## Verificatie

Na installatie van de vastgelegde afhankelijkheden met `npm ci --no-audit --no-fund`:

- `cd mcp && npm test`: 13/13 geslaagd.
- `cd cloud && npm test`: 17/17 geslaagd. De uitgebreide MCP-integratietest bewijst het label `notitie` in het antwoord en het teruggelezen dagboek. De bestaande World-transitietests bewijzen dat proefbladen `proef` blijven.
- De regressietest vergelijkt de volledige JSON van historische live bladen #1 en #2 voor en na nieuwe aanroepen. Blad #2 blijft byte-identiek met hash `940bf2482feab73f89e5aae1d7b15647e77bc10a20b117df619d3b574a711013`; de resulterende keten verifieert correct.
- Headless Chrome, 1280×900 en 390×900: alle drie moduslabels correct met een lokale browserfixture, geen console- of runtimefouten, geen horizontale overflow, alle tien lokale links HTTP 200. De fixture verandert uitsluitend browserdata om de labels te controleren; geen opgeslagen dagboek gewijzigd.
- `git diff --check`: geslaagd. Geen World-bestanden, grondwet of bestaande dagboekbestanden gewijzigd.

Lokaal herhalen: voer bovenstaande tests uit, start vanuit de repo `python3 -m http.server 8000 --directory site` en open `http://localhost:8000/studio.html`. De lokale bron bevat historische proefbladen. Het nieuwe label verschijnt voor nieuwe cloudnotities na een afzonderlijke toekomstige deploy; deze opdracht voert geen deploy uit.

Commit-boodschap: `fix: onderscheid nieuwe dagboeknotities van proefbladen`.
