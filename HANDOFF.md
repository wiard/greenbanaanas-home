# Voor de eigenaar bij terugkomst

Fase 4 is volledig afgerond. Alle taken (0–6) zijn gemerged naar main. Hieronder de twee beslismomenten die op je wachten.

---

## B2: Deploy (doe dit eerst)

De Worker is niet gedeployd (wrangler was uitgelogd). Deploy de nieuwe versie met:

```bash
cd cloud
npx wrangler login
npx wrangler deploy
npx wrangler logout
```

Controleer na deploy:
- `curl -sS https://mcp.greenbanaanas.com/dagboek/iridium.json` → bevat `"grondwet": "greenbanaanas/grondwet/2"` en 29+ tests-waardige servercode
- De verankering van iridium (04:00 UTC ingediend) is nog `in_afwachting` op Bitcoin-bevestiging

---

## B1: Eerste ondertekende handeling van The Wanderer

Na de deploy kun je de eerste echte ondertekende aanroep uitvoeren. Volledige handleiding: `wanderer/LEESMIJ.md`.

**Korte versie:**

1. Zorg dat je Ed25519-privésleutel buiten de repo staat (bijv. `~/.greenbanaanas/wanderer.pem`) met `chmod 600`

2. Genereer de ondertekende aanroep:
   ```bash
   node wanderer/teken.js \
     --sleutel ~/.greenbanaanas/wanderer.pem \
     --world iridium \
     --transitie samplesNormaliseren \
     --notitie "Eerste handeling van The Wanderer zelf"
   ```

3. Kopieer het `argumenten`-object uit de JSON-uitvoer

4. Open claude.ai met de Google Drive en Greenbanaanas MCP connector

5. Geef Claude de instructie:
   ```
   Roep iridium.samplesNormaliseren aan met deze argumenten (neem ze exact over):
   { ... de gekopieerde argumenten ... }
   ```

6. Controleer het dagboek op https://greenbanaanas.com/studio.html:
   - Nieuw blad met niveau `ALLOW`
   - `publiekeSleutelHash` overeenkomend met 001.json
   - Cyaan badge "Ondertekend · Ed25519"

---

# Taak 5 — Handleiding voor de eigenaar (26 december 2026) — afgerond

- Af: `wanderer/LEESMIJ.md` geschreven met alle vijf gevraagde onderdelen (sleutelpad buiten repo + `chmod 600` + nooit delen/committen, exact commando voor `iridium.samplesNormaliseren`, invoer voor Claude in `claude.ai`, verwacht dagboekblad + controle op `studio.html`, en foutopsporing bij geweigerde handtekening), zonder enig sleutelmateriaal.
- Af: `site/uitleg.html` uitgebreid met sectie `#ondertekende-bladen` (wat ondertekende bladen zijn, herkenning via `publiekeSleutelHash` en vindplaats van de publieke sleutel in `https://wanderer.greenbanaanas.com/agents/001.json`) en nette code-afbreking op mobiel.
- Af: `site/studio.html` uitgebreid met korte uitleg (`#ondertekendeUitleg`) en visuele Ed25519-indicator (cyaan badge `Ondertekend · Ed25519` + balk met eerste 12 tekens van `publiekeSleutelHash`, volledige hash in `<details>`, en eerlijke rode weergave bij een geweigerde handtekening).
- Verificatie: headless Chrome (`1280×900` en `390×844`) op `site/uitleg.html` en `site/studio.html` (live én met synthetische ondertekende-bladen-fixture incl. **Verifieer zelf** en **Bewijs voor dit blad**) met **0** console-/runtime-fouten, werkende lokale links/ankers en zonder overflow; `node --test wanderer/teken.test.js` 4/4 geslaagd; World- en grondwethashes ongewijzigd (`iridium 4b9135f4f7bc`, `wifi 50587b897467`, `tesla f2e9f4101e3f`, `bitmap 12f7577249a7`, `grondwet 6d97f853c9e9`); `git diff --check` geslaagd.
- Nieuw: `wanderer/LEESMIJ.md`, `verslagen/taak5-handleiding.md`.
- Gewijzigd: `site/uitleg.html`, `site/studio.html`, `HANDOFF.md`.
- Geen halfaf werk. Branch: `agy/taak5-handleiding`. Lokale commit op expliciet verzoek van de eigenaar; niet gepusht.
- Aangeleverd opdrachtbestand `opdrachten/taak5-handleiding.md` blijft ongewijzigd en buiten de commit.
- Volgende stap: review door Codex en daarna taak 6 (afronding van fase 4 door de dirigent).

---

# Taak 4 — E2E-test (26 december 2026) — afgerond

- Af: echte `wanderer/teken.js` → Durable Object E2E-test, naast de eerder afgeronde tijdvenster- en noncecontroles.
- Node-voorbereiding in Vitest genereert een wegwerp Ed25519-sleutelpaar, schrijft naar `/tmp` met gecontroleerde mode 0600, voert de CLI uit via subprocess en ruimt de sleutel in `finally` op. Alleen publieke gegevens en getekende argumenten gaan naar workerd.
- Worker-test mockt het paspoort en controleert ALLOW, publiekeSleutelHash, CLI-vingerafdruk, opgeslagen blad en geldige dagboekketen.
- Verificatie: cloud 29/29, MCP 13/13, CLI 4/4; `git diff --check` geslaagd; geen tijdelijke E2E-mappen over. Geen pagina gewijzigd.
- Gewijzigd in deze aanvulling: `cloud/vitest.config.js`, `cloud/test/cloud.test.js`, `verslagen/taak4-e2e-test.md`, `HANDOFF.md`. Geen nieuwe bestanden.
- Geen halfaf werk. Branch: `codex/taak4-e2e-test`. Lokale commit op expliciet verzoek van de eigenaar; niet pushen/deployen.
- Aangeleverd opdrachtbestand `opdrachten/taak4-e2e-test.md` blijft ongewijzigd en buiten de commit.
- Volgende stap: eigenaar beoordeelt de commit. Lokaal herhalen: `npm test --prefix cloud`, `npm test --prefix mcp`, `node --test wanderer/teken.test.js`.

---

# Taak 3 — Tekenhulpmiddel (26 december 2026)

- Af: lokale Ed25519 CLI, PEM/ruwe seed/base64, rechtencontrole, canonieke aanroep, JSON-uitvoer en publieke vingerafdruk.
- Verificatie: `node wanderer/teken.js --help` en `node --test wanderer/teken.test.js`; 4/4 geslaagd, uitsluitend wegwerpsleutels. Geen pagina gewijzigd.
- Nieuw: `wanderer/teken.js`, `wanderer/teken.test.js`, `verslagen/taak3-tekenhulpmiddel.md`.
- Gewijzigd: `HANDOFF.md`.
- Branch: `codex/taak3-tekenhulpmiddel`; lokale commit op expliciet verzoek van de eigenaar, geen push.
- Half af: niets. Open: aangeleverd `opdrachten/taak3-tekenhulpmiddel.md` blijft ongewijzigd en buiten de commit.
- Volgende stap: eigenaar beoordeelt de lokale commit; zie het verslag voor lokaal verifiëren.

---

# Handoff

## Taak 2 — Notitie-label (26 december 2026)

- Af: nieuwe `dagboekNotitie`-bladen krijgen `modus: "notitie"` in hashinhoud en opslag; andere transities blijven `proef`. Studio toont het eigen notitielabel en licht het verschil toe.
- Verificatie: MCP 13/13, cloud 17/17; historische live bladen #1/#2 byte-identiek, inclusief hash #2 `940bf2482fea…`. Browser op 1280 en 390 pixels: labels correct, geen fouten of overflow, tien lokale links werkend.
- Gewijzigd: `cloud/src/studio-do.js`, `cloud/test/cloud.test.js`, `site/studio.html`, `HANDOFF.md`.
- Nieuw: `verslagen/taak2-notitie-label.md`.
- Geen halfaf werk. Branch: `codex/taak2-notitie-label`; commit op uitdrukkelijk verzoek van de eigenaar, niet pushen of deployen.
- Open: vooraf aanwezig opdrachtbestand `opdrachten/taak2-notitie-label.md` blijft ongewijzigd en ongevolgd buiten de commit.
- Volgende stap: eigenaar beoordeelt de commit; zie het verslag voor lokale verificatie.


## Fase 4: Verankering-status (taak 1)

Verankering per World opgehaald op 26 december 2026:

| World | Verankeringen | Root | Status |
|-------|---------------|------|--------|
| iridium | 1 | `4f48df02579f` | `in_afwachting` — ingediend 04:00 UTC, wacht op Bitcoin-bevestiging |
| wifi | 0 | — | geen bladen, cron slaat over |
| tesla | 0 | — | geen bladen, cron slaat over |
| bitmap | 0 | — | geen bladen, cron slaat over |

De cron van vanochtend (04:00 UTC) heeft de Merkle-root van iridium (2 bladen) ingediend bij OpenTimestamps. De andere drie Worlds hebben geen bladen, dus de cron dient daar niets in. Dit is correct gedrag.

---

## Fase 3 — Gehaald (26 december 2026)

Alle zeven taken voltooid. Vier Worlds draaien live op mcp.greenbanaanas.com:

| World | Bladen | Merkle-root |
|-------|--------|-------------|
| iridium | 2 | `4f48df02579f` |
| wifi | 1 | `feded970b6d1` |
| tesla | 1 | `412b9a8c3fa6` |
| bitmap | 2 | `65ac1a96bad9` |

Elk dagboek is narekenbaar per blad (RFC 6962), draait in proefmodus en erft grondwet versie 2 (`6d97f853c9e9`).

## Fase 3, taak 5 — Pagina's fase 3 (agy) — Gemerged

- Af: World-keuze (`iridium`, `wifi`, `tesla`, `bitmap`, tabs + dropdown + `?world=`) op `site/studio.html` met live dagboek per World, behouden **Verifieer zelf**, sabotagetest en **Bewijs voor dit blad**; links naar alle vier live dagboeken op `site/worlds/index.html`; fase-3-uitleg in Nederlands (`site/uitleg.html`, `#fase3`) en Engels (`site/en.html`, `#phase-3`).
- Codex-reviewfix (`site/studio.html`): bij `kiesWorld()` en bronwissel worden `origineelDagboek`, `actiefDagboek`, `sabotageInfo`, `laatsteVerificatie` en `#timelineList` direct leeggemaakt, de knoppen uitgeschakeld, een expliciete laadstatus getoond tot het nieuwe dagboek gereed of onbereikbaar is, en lopende verificaties (`AbortController` + volgnummer) en eerdere `fetch`-aanroepen direct geannuleerd.
- Verificatie: headless Chrome (`1280×900` en `390×844`) op alle vier gewijzigde pagina's met **0** console-/runtime-fouten, werkende lokale links, geverifieerd live `iridium`-dagboek (2 bladen, root `4f48df02579f`, bewijs per blad geldig), lege fase-3 dagboeken voor `wifi`/`tesla`/`bitmap` (0 bladen, root `e3b0c44298fc`), directe leegmaak-/laadstatus tijdens pending World-wissel, annulering van lopende verificatie/sabotagetest, 404-foutstatus en snelle opeenvolgende World-wissel. Alle World- en grondwethashes ongewijzigd (`6d97f853c9e9`, `4b9135f4f7bc`, `50587b897467`, `f2e9f4101e3f`, `12f7577249a7`).
- Gewijzigd: `site/studio.html`, `site/worlds/index.html`, `site/uitleg.html`, `site/en.html`.
- Nieuw: `verslagen/fase3-5-paginas.md`.
- Commit: `7ffe3da`, gemerged naar `main`.

## Fase 3, taak 4 — Proefaanroepen (Codex) — Gemerged

- Af: World-specifieke MCP-rollen, alle gevraagde proefteksten en expliciete bitmap-proefmelding; ALLOW/ASK/BLOCK naar eigen World-dagboek en wachtrij.
- Tests: cloud 17/17, MCP 13/13; bestaande iridium-bladen/root en alle World-hashes ongewijzigd.
- Gewijzigd: `cloud/src/studio-do.js`, `cloud/src/mcp-handler.js`, `core/proef.js`, `cloud/test/cloud.test.js`.
- Nieuw: `verslagen/fase3-4-proefaanroepen.md`.
- Commit: `1710d4d`, gemerged naar `main`.

## Fase 3, taak 3 — Dagboek per World (Codex) — Gemerged

- Af: Durable Object selecteert zijn gevalideerde World via de stabiele id van `idFromName(world.id)`; eigen SQLite-opslag, MCP-stub, publieke dagboek-/verankeringsroutes en cron per World.
- Tests: cloud 16/16, MCP 13/13; bestaande iridium-bladen #1/#2 byte-identiek met root `4f48df02579f`; World- en grondwethashes ongewijzigd.
- Gewijzigd: `cloud/src/studio-do.js`, `cloud/src/mcp-handler.js`, `cloud/src/index.js`, `cloud/test/cloud.test.js`.
- Nieuw: `verslagen/fase3-3-dagboek-per-world.md`.
- Commit: `3e1327a`, gemerged naar `main`.

## Fase 3, taak 2 — World-lader (Codex) — Gemerged

- Af: vier Worlds bij het laden gekeurd; compatibele iridium-exports; toolregistratie per World en namespace-transities per bevoegde rol via `/mcp`; servernaam `greenbanaanas-mcp`.
- Tests: cloud 11/11, mcp 13/13; vier World-hashes en grondwet-hash ongewijzigd.
- Gewijzigd: `cloud/src/world.js`, `cloud/src/mcp-handler.js`, `cloud/test/cloud.test.js`.
- Nieuw: `verslagen/fase3-2-world-lader.md`.
- Commit: `b665de2`, gemerged naar `main`.

## Wat af is

### Merkle-bewijs per blad (RFC 6962, `opdrachten/bewijs-per-blad.md`) — Afgerond, getest en gepusht naar `main`

- **Commits**: `ff79900` (implementatie), `a82179c` (verslag); gemerged naar `main` als fast-forward.
- **Nieuwe bestanden**: `core/bewijs.js`, `site/bewijs-pad.js`, `mcp/test/bewijs.test.js`, `verslagen/bewijs-per-blad.md`.
- **Gewijzigd**: `site/studio.html` (knop "Bewijs voor dit blad" per blad), `site/uitleg.html` (korte alinea).
- **Implementatie**: `maakBewijs(bladhashes, index)` en `controleerBewijs(bladhash, index, aantal, bewijs, root)` volgens RFC 6962 §2.1.1 PATH en §2.1.2 verificatie; 0x00-bladhash, 0x01-knoophash, splitsing bij grootste macht van 2 < n.
- **CLI**: `node core/bewijs.js <dagboek.json> <volgnummer>` drukt bewijs af als JSON.
- **Tests**: mcp **13/13**, cloud **9/9**; alle posities n=1..17, bitflips, vaste live vector `c3be4ec2a940` / `940bf2482fea` met root `4f48df02579f`.
- **Review**: agy beoordeelde tegen RFC 6962 en opdracht — **goedgekeurd** (cryptografisch correct).
- **Hashes ongewijzigd**: grondwet `6d97f853c9e9`, iridium `4b9135f4f7bc`, wifi `50587b897467`, tesla `f2e9f4101e3f`, bitmap `12f7577249a7`, live root `4f48df02579f`.

### Bitmap wordt een World in Greenbanaanas (`opdrachten/bitmap-world.md`) — Afgerond, getest en gepusht naar `main`

- **Commit (inhoud, overzichten & opdracht)**: `ed67dee13b8d3f0f39d938d0c136221dfa973d23` (`ed67dee`)
- **Nieuwe World (`site/worlds/bitmap.json`)**:
  - Formaat `world/0.1` binnen de enige Namespace `greenbanaanas`, `id: "bitmap"`, `naam: "Bitmap"`, `district: "archief"`, `versie: 1`, `grondwet: "greenbanaanas/grondwet/2"`.
  - Alleen velden uit `toegestaneVelden` van `grondwet.json` (geen veld `"auteur"`; naamsvermelding van Bitoshi Blockamoto staat in `"beschrijving"`).
  - Rollen: `eigenaar` en `agent`.
  - Zeven transities: vier leescontroles (`districtControleren`, `parcelControleren`, `eigenaarOpvragen`, `vestigingControleren` op `ALLOW`, rollen `["agent", "eigenaar"]`, raakt `["lezen"]`) en drie Bitcoin-stappen (`claimen`, `verdelen`, `overdragen` op `BLOCK`, rollen `[]`, raakt `["geld"]`, met reden dat dit alleen op Bitcoin gebeurt, geld kost en uitsluitend door de eigenaar met de hand wordt gedaan).
  - **Canonieke SHA-256 World-hash van `bitmap.json`**: **`12f7577249a71f455c7d4b88c92b0b7d06ffdc83fa1c987d65e65806de453bdd`** (kort: **`12f7577249a7`**).
  - Goedgekeurd door zowel `core/grondwet.js` (`valideerEnHashWorld`) als `site/bouw.html` (`window.Bouwgrond.keurWorld`).
- **Ontwerpteksten en pagina's**:
  - `ontwerp/bitmap-kadaster.md` & `ontwerp/bitmap-land-registry.md` (versie 0.2): kop gewijzigd naar *World `bitmap`: het kadaster als gebouw* / *World `bitmap`: the registry as a building* (regels komen van Bitcoin, de World leest en controleert ze alleen; von Neumann-analogie behouden); Avatar-sectie uitgebreid met waarom Bitoshi Blockamoto de auteur is en geen Avatar; transitietabel vervangen door de 7 transities van `bitmap.json`; notatie bijgewerkt naar `greenbanaanas::BANANA-0002.bitmap.parcelControleren("800.736113.bitmap")` met leesregel; veld `"perceel"` en voorstel `736113` behouden; open vraag over veld `auteur` (grondwet v3 + deploy) en korte sectie *Later* toegevoegd.
  - `site/kadaster.html` (NL) & `site/bitmap.html` (EN): inhoud volledig gelijkgetrokken met de ontwerpteksten, met live berekende World-hash van `bitmap.json` (`12f7577249a7`) en directe links naar `/worlds/bitmap.json`. Parcelkaart van `736113.bitmap`, pixelavatar van Bitoshi Blockamoto (`/img/bitoshi-blockamoto.png`) en taallinks (`English` / `Nederlands`) zijn behouden.
- **Overzichten en documentatie**:
  - `site/worlds/index.html`: `bitmap.json` toegevoegd als vierde World (`12f7577249a7`, district Archief, 7 transities, link naar `/kadaster.html`).
  - `site/bouw.html`: knop `Bitmap (archief)` toegevoegd bij de voorbeeld-Worlds (`data-preset="bitmap"`), tekst aangepast naar vier voorbeeld-Worlds.
  - `README.md`: één regel bij *Stand van zaken* toegevoegd over de vier Worlds (`iridium`, `wifi`, `tesla`, `bitmap`); von Neumann-sectie onaangeroerd.
- **Voorzichtige keuzes**:
  - `site/worlds/grondwet.json`, `iridium.json`, `wifi.json`, `tesla.json`, `core/`, `mcp/`, `cloud/` en `CLAUDE.md` zijn niet aangeraakt.
  - Geen deploy uitgevoerd, geen geheimen of sleutels geraakt.
- **Testuitslagen**:
  - **`core/grondwet.js` + `core/crypto.js`**: `bitmap.json` goedgekeurd (`12f7577249a7`); alle bestaande hashes ongewijzigd: `iridium` **`4b9135f4f7bc`**, `wifi` **`50587b897467`**, `tesla` **`f2e9f4101e3f`**, `grondwet` **`6d97f853c9e9`**.
  - **`cd mcp && npm test`**: **10 / 10** geslaagd.
  - **`cd cloud && npm test`**: **9 / 9** geslaagd.
  - **Headless Chrome (`1280×900` en `390×844` tegen lokale HTTP-server op `site/`)**:
    - `site/kadaster.html` (`1280/1280`, `390/390`): **0** console-, runtime- of netwerkfouten, alle lokale links en ankers werkend, live World-hash van `bitmap.json` (`12f7577249a7`) en overige Worlds berekend, avatar geladen, parcelkaart en taallink werkend.
    - `site/bitmap.html` (`1280/1280`, `390/390`): **0** fouten, alle lokale links en ankers werkend, live World-hash (`12f7577249a7`) en overige Worlds berekend, avatar geladen, parcelkaart en taallink werkend.
    - `site/worlds/index.html` (`1280/1280`, `390/390`): **0** fouten, alle lokale links werkend, alle vier Worlds + grondwet en hashes aanwezig.
    - `site/bouw.html` (`1280/1280`, `390/390`): **0** fouten, klik op preset `Bitmap` laadt `worlds/bitmap.json` (7 transities), `keurWorld` geeft `geslaagd: true` (0 fouten) en hash `12f7577249a7`.
- **Nieuwe en gewijzigde bestanden (`opdrachten/bitmap-world.md`)**:
  - Nieuw: `site/worlds/bitmap.json`, `opdrachten/bitmap-world.md`
  - Gewijzigd: `ontwerp/bitmap-kadaster.md`, `ontwerp/bitmap-land-registry.md`, `site/kadaster.html`, `site/bitmap.html`, `site/worlds/index.html`, `site/bouw.html`, `README.md`, `HANDOFF.md`

### Engelse Bitmap-pagina: Bitmap as land registry (`opdrachten/bitmap-en.md`) — Afgerond, getest en gepusht naar `main`

- **URL**: https://greenbanaanas.com/bitmap.html
- **Commit (inhoud & links)**: `6b2b50f342e3d02e4ecbdb9e82a844a43aa1405f` (`6b2b50f`)
- **Nieuwe pagina (`site/bitmap.html`)**:
  - Volledige Engelse pagina (`lang="en"`) op basis van `ontwerp/bitmap-land-registry.md` in zakelijk Engels, in dezelfde huisstijl als `site/kadaster.html` en met dezelfde interactieve parcelkaart van district `736113.bitmap` (Hood 365, uitsnede 800–899, eigen parcels `800, 821, 844, 858, 867, 868, 871, 876, 888`).
  - Bevat elke kop en elke tabel uit `ontwerp/bitmap-land-registry.md`, inclusief *The idea in one sentence*, *Bitmap in short*, *Bitmap in the four concepts* (met de grondwettabel van `bitmap` en de transitietabel), *Notation*, *Verification* (Bitronaut, 5 stappen), *A clash of words* (voorstel, niet doorgevoerd in `grondwet.json`), *First registry: district 736113* (kaart + tabel, vestiging gemarkeerd als `PROPOSAL`), *What this approach makes possible*, *What it does not do*, *Why this is new* (inclusief *What it is not yet: proven*), *Phases* (tabel A t/m D, alle vier met status `Design`, niets `Achieved`) en *Open questions*.
  - Live World-hashes worden in de browser berekend uit `/worlds/*.json` (met statische fallback `4b9135f4f7bc`, `50587b897467`, `f2e9f4101e3f`).
- **Taallinks en documentatie**:
  - `site/kadaster.html`: zichtbare link `English` naar `/bitmap.html` toegevoegd in navigatie (ook op mobiel zichtbaar) en onderaan de pagina, plus `<link rel="alternate" hreflang="en" href="/bitmap.html">`.
  - `site/bitmap.html`: zichtbare link `Nederlands` naar `/kadaster.html` in navigatie, onder de titel en onderaan de pagina, plus `<link rel="alternate" hreflang="nl" href="/kadaster.html">`.
  - `README.md`: link naar `/bitmap.html` toegevoegd in het links-overzicht en `ontwerp/bitmap-land-registry.md` + `site/bitmap.html` vermeld bij `ontwerp/`. De von Neumann-sectie is volledig intact gebleven.
- **Voorzichtige keuzes**:
  - `site/worlds/*.json`, `site/worlds/grondwet.json` en `cloud/` zijn niet aangeraakt.
  - Het ongevraagde untracked bestand `opdrachten/codex-en.md` dat al in de werkmap stond, is bewust niet meegenomen in de commit.
  - `opdrachten/kadaster.md` stond al gecommit in `d0c892b` en was ongewijzigd.
- **Testuitslag (headless Chrome op `1280px` en `390px` tegen lokale server op `site/` en hashcontrole via `core/crypto.js`)**:
  - `site/bitmap.html` (`1280×900` en `390×844`): `lang="en"`, **0** console-, runtime- of netwerkfouten, geen horizontale overflow (`1280/1280` en `390/390`), alle 27 lokale links en ankers werkend (`HTTP 200` / bestaand element), zichtbare link `Nederlands` naar `/kadaster.html`, alle 4 tabellen en alle koppen uit `ontwerp/bitmap-land-registry.md` aanwezig, alle 4 fasen op `Design` (nergens `Achieved`).
  - Parcel-klik getest op `800`, `821`, `844` (`PROPOSAL · not yet established` + JSON-link + live hash), `858` & `888` (`Own parcel · free`) en `801` (`Other parcel in slice`).
  - `site/kadaster.html` (`1280×900` en `390×844`): `lang="nl"`, **0** fouten, geen horizontale overflow (`1280/1280` en `390/390`), zichtbare link `English` naar `/bitmap.html`, alle 27 lokale links en ankers werkend.
  - Hashes gecontroleerd en ongewijzigd: `iridium` **`4b9135f4f7bc`**, `wifi` **`50587b897467`**, `tesla` **`f2e9f4101e3f`**, `grondwet` **`6d97f853c9e9`**.
- **Nieuwe en gewijzigde bestanden (Engelse Bitmap-pagina)**:
  - Nieuw: `site/bitmap.html`, `ontwerp/bitmap-land-registry.md`, `opdrachten/bitmap-en.md`
  - Gewijzigd: `site/kadaster.html`, `README.md`, `HANDOFF.md`

### Kadasterpagina: Bitmap als kadaster (`opdrachten/kadaster.md`) — Afgerond, getest en gepusht naar `main`

- **URL**: https://greenbanaanas.com/kadaster.html
- **Commit (inhoud & links)**: `d0c892b4ffc6580db9fc91e0666bf602da7ad791` (`d0c892b`)
- **Nieuwe pagina (`site/kadaster.html`)**:
  - Volledig gebouwd op basis van `ontwerp/bitmap-kadaster.md` in de bestaande huisstijl (`#0b110f`, `#f4f6ed`, `#caf880`, Georgia-koppen, monospace-eyebrows, responsive voor mobiel en desktop, toetsenbord-bedienbaar, `prefers-reduced-motion`).
  - Bevat in gevraagde volgorde: het idee in één zin (Kadaster tegenover bestemmingsplan), Bitmap in het kort, de vier begrippen (Namespace `bitmap` met tabel, Avatar, World met `"perceel"`, Transitie in twee lagen met tabel), de notatie `800.736113.bitmap / greenbanaanas::BANANA-0001.iridium.samplesNormaliseren()`, de interactieve parcelkaart van district `736113.bitmap` (Hood 365, uitsnede 800–899 met de negen eigen parcels `800, 821, 844, 858, 867, 868, 871, 876, 888` uitgelicht en voorgestelde vestiging `800 iridium`, `821 wifi`, `844 tesla` duidelijk als `VOORSTEL · nog niet gevestigd`), de vijf controlestappen met Bitronaut, het voorstel rond de woordbotsing `district`/`wijk` (niet doorgevoerd in `grondwet.json`), fasering A t/m D als routekaart (alle vier op `Ontwerp`, bij C en D vermeld dat dit geld kost en alleen door de eigenaar met de hand gebeurt), en de vier open vragen.
  - Statische pagina zonder externe netwerkaanroepen; korte World-hashes worden live berekend uit `/worlds/*.json` (met statische fallback `4b9135f4f7bc`, `50587b897467`, `f2e9f4101e3f`).
- **Links en documentatie**:
  - Links naar `/kadaster.html` toegevoegd op `site/land.html`, `site/bouw.html`, `site/worlds/index.html` en `site/uitleg.html` (zonder bestaande inhoud weg te halen).
  - `README.md` bijgewerkt met één extra regel voor `ontwerp/` en `site/kadaster.html`; de von Neumann-sectie is volledig intact gelaten.
- **Voorzichtige keuzes (bij twijfel)**:
  - `site/index.html` is bewust niet gewijzigd: de bestaande navigatie op de homepage bevat al 6 links (ook `studio.html` en `uitleg.html` staan daar niet direct in).
  - `site/worlds/*.json` en `site/worlds/grondwet.json` zijn niet aangeraakt; alle hashes zijn ongewijzigd gebleven.
  - De visuele kaart toont uitsnede `800–899` van blok `736113` en verwijst expliciet naar open vraag 4 (of 800 t/m 888 binnen het aantal transacties van blok 736113 vallen).
  - `opdrachten/kadaster.md` is meegecommit, gelijk aan eerdere opdrachtbestanden in `opdrachten/`.
- **Testuitslag (headless Chrome tegen lokale server op `site/` en hashcontrole via `core/crypto.js`)**:
  - `site/kadaster.html` op desktop (`1280px`) en mobiel (`390px`): **0** console-, runtime- of netwerkfouten, geen horizontale overflow (`scrollWidth === innerWidth`).
  - Live World-hashes berekend en geverifieerd: `iridium` **`4b9135f4f7bc`**, `wifi` **`50587b897467`**, `tesla` **`f2e9f4101e3f`**, `grondwet` **`6d97f853c9e9`** (alle vier ongewijzigd).
  - Alle 25 lokale links en ankers op `kadaster.html` geverifieerd (`HTTP 200` / bestaand element).
  - Parcel-klik getest op `800`, `821`, `844` (tonen adres, `VOORSTEL`-badge, link naar `/worlds/<world>.json` en korte hash), `858` & `888` (vrij eigen parcel) en `801` (overig parcel in uitsnede).
  - `land.html`, `bouw.html`, `worlds/` en `uitleg.html` op `1280px` en `390px`: **0** fouten, zichtbare en werkende link naar `/kadaster.html`, geen horizontale overflow.
- **Nieuwe en gewijzigde bestanden (kadasterpagina)**:
  - Nieuw: `site/kadaster.html`, `opdrachten/kadaster.md`
  - Gewijzigd: `site/land.html`, `site/bouw.html`, `site/worlds/index.html`, `site/uitleg.html`, `README.md`, `HANDOFF.md`

### Fase 2c: De eigenaarsnotitie naar de grondwet (`opdrachten/fase2c.md`) — Code, tests, browsercontrole en push afgerond; Worker-deploy wacht op `wrangler login`

- **Grondwet versie 2 (`site/worlds/grondwet.json`)**:
  - Verhoogd naar versie **`2`** (`id: "greenbanaanas/grondwet/2"`).
  - Canonieke SHA-256 `grondwetHash`: **`6d97f853c9e9315ec66df8bf6db56a7d6251fee3cb17555c5f5295e2069cdabb`** (kort: **`6d97f853c9e9`**).
  - Nieuw onderdeel `namespaceTransities` met **`dagboekNotitie`**: `rollen: ["eigenaar"]`, `niveau: "ALLOW"`, `raakt: ["dagboek"]`, `maxLengte: 500`, `notitieVerplicht: true`, `wijzigtBestaandeBladen: false`.
  - Geen van de 7 bestaande regels is versoepeld. Regel 7 (`grondwet-intact`) accepteert nu `toegestaneGrondwetten: ["greenbanaanas/grondwet/1", "greenbanaanas/grondwet/2"]` (met `vereisteGrondwet: "greenbanaanas/grondwet/1"` behouden voor oudere lezers) en weigert elke World die een gereserveerde namespace-transitie uit de grondwet probeert te overschrijven.
  - **Drie World-hashes volledig ongewijzigd** en alle drie goedgekeurd tegen grondwet versie 2 (ook in `site/bouw.html`):
    - `iridium`: **`4b9135f4f7bc`** (`4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76`)
    - `wifi`: **`50587b897467`** (`50587b897467f78b94ea40c23e16443a924fad765e1a0a547eaf182ff5cb39ca`)
    - `tesla`: **`f2e9f4101e3f`** (`f2e9f4101e3fbb31543108cd66fb8e4ec85bfaaeb9a608efbef12bfbeccdaed2`)
- **Gedeelde kern (`core/crypto.js`, `core/grondwet.js`)**:
  - `hashGrondwet(grondwet)` toegevoegd (zelfde canonieke JSON + SHA-256 als `hashWorld`).
  - `haalNamespaceTransities(grondwet)` en `vindTransitieInWorldOfGrondwet(world, grondwet, transitieId)` toegevoegd; `valideerEnHashWorld` geeft nu ook `grondwetHash` terug.
  - `verifieerDagboek` accepteert bladen met én zonder `grondwetHash` en rapporteert oudere bladen eerlijk als `"van vóór grondwetHash"` (`aantalZonderGrondwetHash`, `grondwetStatus`).
- **Cloud MCP-server (`cloud/src/world.js`, `cloud/src/studio-do.js`, `cloud/src/mcp-handler.js`, `cloud/src/ui.js`)**:
  - Hardgecodeerde `EIGENAAR_DAGBOEK_NOTITIE_TRANSITIE` verwijderd uit `cloud/src/studio-do.js`; `dagboekNotitie` wordt nu rechtstreeks uit `grondwet.json` geladen in zowel `StudioWorldDO` als `mcp-handler.js`.
  - Alleen een OAuth-sessie met rol `eigenaar` ziet `iridium.dagboekNotitie` in `tools/list`; `StudioWorldDO` controleert de rol opnieuw en legt een poging door een agent vast als **`BLOCK`** (`uitkomst: "geweigerd"`) plus nieuw blad. Geen schrijfroute buiten OAuth.
  - Optionele kolom `grondwet_hash` via `ALTER TABLE` op `bladen` zonder bestaande bladen #1 en #2 aan te raken (beide blijven byte-identiek zonder `grondwetHash`); alle nieuwe bladen bevatten zowel `worldHash` als `grondwetHash`.
  - `haalDagboek()` vermeldt op hoofdniveau `grondwet: "greenbanaanas/grondwet/2"` en `grondwetHash`, en laat `grondwetHash` weg op oude bladen waar `grondwet_hash` `NULL` is.
- **Lokale MCP-server (`mcp/src/crypto.js`, `mcp/src/grondwet.js`, `mcp/src/dagboek.js`, `mcp/src/server.js`)**:
  - Consistent gemaakt met `grondwet.json` versie 2: laadt `dagboekNotitie` uit `grondwet.namespaceTransities`, geeft een agent `BLOCK` + blad, schrijft `grondwetHash` op nieuwe bladen en publiceert `grondwet` + `grondwetHash` op dagboekniveau.
- **Site en documentatie**:
  - `site/studio.html`: toont `grondwetHash` bij nieuwe bladen (in meta en uitklapbare details) en `"van vóór grondwetHash"` bij oudere bladen; accepteert oudere bladen tijdens browser-verificatie en meldt dit eerlijk in de statusbalk.
  - `site/bouw.html`: fallback-grondwet en `keurWorld` (regel 7) bijgewerkt naar versie 2; keurt `iridium`, `wifi` en `tesla` goed tegen `grondwet.json` versie 2 en blokkeert overschrijven van namespace-transities.
  - `site/uitleg.html`: secties Grondwet, Fase 2 en Techniek bijgewerkt met versie 2, `dagboekNotitie` en `grondwetHash`; oefenketen legt `grondwetHash` vast en toont oudere bladen als `"van vóór grondwetHash"`.
  - `site/worlds/schema.md` & `site/worlds/index.html`: `namespaceTransities`, `grondwet.json` versie 2 (hash `6d97f853c9e9`) en `grondwetHash` op bladen gedocumenteerd.
  - `README.md`: alleen één korte regel in *Stand van zaken* toegevoegd; de volledige von Neumann-sectie is onaangeroerd gelaten.

## Testuitslagen en controles (fase 2c)

- **`cd mcp && npm test`**: **10 / 10** tests geslaagd (inclusief ongewijzigde World-hashes voor `iridium`/`wifi`/`tesla`, `dagboekNotitie` uit grondwet v2, agent -> `BLOCK` + blad, `bouw.html` `keurWorld`-validatie op alle drie Worlds, verificatie van byte-identieke live bladen #1 en #2 zonder `grondwetHash` met root `4f48df02579f`, en stdio end-to-end MCP-test).
- **`cd cloud && npm test`**: **9 / 9** Vitest Worker-tests geslaagd (inclusief alle drie World-hashes, `dagboekNotitie` uit grondwet v2, eigenaar ziet tool / agent ziet tool niet, agent krijgt `BLOCK` + blad, nieuwe bladen bevatten `grondwetHash`, en live bladen #1 en #2 blijven byte-identiek met root `4f48df02579f`).
- **Browsercontrole (headless Chrome tegen lokale server op `site/`)**:
  - `bouw.html`, `studio.html`, `uitleg.html`, `worlds/`: **0** console- of runtime-fouten.
  - `bouw.html` keurt `iridium` (`4b9135f4f7bc`), `wifi` (`50587b897467`) en `tesla` (`f2e9f4101e3f`) goed tegen `grondwet.json` versie 2.
  - `studio.html` verifieert het live dagboek (2 bladen, root `4f48df02579f`, geldig, toont `"van vóór grondwetHash"`).
- **Worker-bundelcontrole**: `cd cloud && npx wrangler deploy --dry-run` geslaagd (`1218.54 KiB / gzip 238.96 KiB`, alle bindings intact).

## Deploy-status en openstaande stap (Wrangler-authenticatie)

- **Blokkade bij live Worker-deploy**: `npx wrangler whoami` meldt `You are not authenticated. Please run wrangler login.` (`~/Library/Preferences/.wrangler/config/` is leeg sinds 25 dec 16:37). Daarom kon de nieuwe Worker-versie **nog niet** gedeployd worden zonder interactieve Cloudflare-login van de eigenaar.
- **Huidige live deploy-versie op `mcp.greenbanaanas.com`**: nog fase 2b (`1fd3f47f-0dad-4e6b-9130-80050e71a4b6`).
- **Live eindpunten gecontroleerd (geen nieuw blad geschreven)**:
  - `POST https://mcp.greenbanaanas.com/mcp` zonder token → **`HTTP/2 401`** met `WWW-Authenticate: Bearer ... resource_metadata="https://mcp.greenbanaanas.com/.well-known/oauth-protected-resource/mcp"`.
  - `GET https://mcp.greenbanaanas.com/dagboek/iridium.json` → **geldig** volgens `core/crypto.js` (`aantalBladen: 2`, bladen #1 `c3be4ec2a940` en #2 `940bf2482fea` ongewijzigd, Merkle-root ongewijzigd **`4f48df02579f754ca58755f3f053a0471b8585bfbf7c31d2f1de14163b128640`**).
- **Actie voor de eigenaar zodra terug**:
  1. Log in en deploy de Worker:
     ```bash
     cd cloud && npx wrangler login && npx wrangler deploy
     ```
  2. Controleer na deploy:
     - `curl -sS -i -X POST https://mcp.greenbanaanas.com/mcp -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'` → `401`
     - `curl -sS https://mcp.greenbanaanas.com/dagboek/iridium.json` → bevat nu `"grondwet": "greenbanaanas/grondwet/2"` en `"grondwetHash": "6d97f853c9e9315ec66df8bf6db56a7d6251fee3cb17555c5f5295e2069cdabb"`, met ongewijzigde root `4f48df02579f754ca58755f3f053a0471b8585bfbf7c31d2f1de14163b128640` en ongewijzigde bladen #1 en #2.
     - Open de MCP-connector als eigenaar: `iridium.dagboekNotitie` staat in de tool-lijst (uit `grondwet.json`), en elk nieuw blad krijgt naast `worldHash` ook `grondwetHash`.

## Hoe je test en deployt

```bash
cd mcp && npm test         # 10 lokale tests (via core/)
cd ../cloud && npm test    # 9 cloud Worker-tests (Vitest + workerd)
npx wrangler deploy        # deployt Worker naar mcp.greenbanaanas.com (vereist wrangler login)
```

## Gewijzigde en nieuwe bestanden (fase 2c)

- Nieuw (opdracht): `opdrachten/fase2c.md`
- Gewijzigd: `site/worlds/grondwet.json`, `core/crypto.js`, `core/grondwet.js`, `cloud/src/world.js`, `cloud/src/studio-do.js`, `cloud/src/mcp-handler.js`, `cloud/src/ui.js`, `cloud/test/cloud.test.js`, `mcp/src/crypto.js`, `mcp/src/grondwet.js`, `mcp/src/dagboek.js`, `mcp/src/server.js`, `mcp/test/studio.test.js`, `site/bouw.html`, `site/studio.html`, `site/uitleg.html`, `site/worlds/schema.md`, `site/worlds/index.html`, `README.md`, `HANDOFF.md`

## Volgende stap

- Eigenaar voert `cd cloud && npx wrangler login && npx wrangler deploy` uit om de fase-2c-Worker live te zetten.
- Eerste Bitcoin-verankering van de live Merkle-root via OpenTimestamps afwachten en controleren op `https://mcp.greenbanaanas.com/dagboek/iridium/verankeringen.json` en `https://greenbanaanas.com/studio.html`.
- Fase 3: paspoorten op een Bitcoin-sat koppelen aan bewoners (Avatars) en eerste echte apparaat in het district Thuis veilig aansluiten.
