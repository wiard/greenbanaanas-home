# Handoff

## Wat af is

De opdracht in `opdrachten/uitleg.md` (**Hoe het werkt — uitlegpagina**) is volledig uitgevoerd, lokaal en live gecontroleerd, gecommit en gepusht naar `main`:

- **Uitlegpagina (`site/uitleg.html`)**:
  - Zelfstandige, rustige en toegankelijke Nederlandse pagina in de huisstijl van de site, zonder jargon in de bovenste helft.
  - **1. Opening**: kop *"Hoe het werkt."* met kernzin en korte uitleg waarom regels niet in het AI-brein horen.
  - **2. Het verhaal van de Studio (6 stappen)**: interactieve stappenrij (één stap tegelijk in beeld, te bedienen met knoppen, horizontaal scrollen/swipen en pijltjestoetsen `←`/`→`/`Home`/`End`), elk met eigen SVG-tekening, echte transities uit `/worlds/iridium.json` (stap 2) en live gegevens uit `/dagboek/iridium.json` (stap 6: 7 bladen, World-hash `4b9135f4f7bc`, Merkle-root `39011a108211a45d60f0d4726bfef8b2ee41e1f779d95162e88624047b636702`).
  - **3. De stroom in één tekening**: overzichtelijke links-naar-rechts SVG (`Agent → MCP-server → ALLOW / ASK + mens / BLOCK → Dagboek → Openbare controle`).
  - **4. Probeer het zelf**: browser-oefening voor alle zes transities van `iridium.json` met knop *"Goedkeuren als eigenaar"* / *"Afwijzen"* bij ASK en een mini-dagboek met echte SHA-256-hashes via Web Crypto (`0x00 || canonieke JSON`), duidelijk gemarkeerd als oefening met link naar `/studio.html`.
  - **5. De vier woorden & drie principes**: Namespace, World, Avatar, Transitie + aanroepnotatie + de drie principes.
  - **6. De grondwet**: de zeven regels uit `site/worlds/grondwet.json` in gewone taal, met de opmerking dat een World alleen mag aanscherpen.
  - **7. Rondleiding over de site**: kaarten in leervolgorde (`Veldspel`, `De kaart`, `Bouwgrond`, `Worlds`, `Studio`).
  - **8. Routekaart**: vijf fasen zonder data (fase 0 en 1 gehaald, fase 1 in proefmodus, fase 2 "naar de cloud" als volgende stap / plan).
  - **9. Voor wie meer wil weten**: uitklapbaar techniekblok (MCP, canonieke JSON, SHA-256, RFC 6962-bladen en knooppunten, Merkle-root) met links naar `/worlds/schema.md`, `/worlds/grondwet.json`, `/worlds/iridium.json` en `/dagboek/iridium.json`.
- **Koppelingen op bestaande pagina's**:
  - `site/index.html`: link *"Lees de volledige uitleg"* naar `/uitleg.html` onderaan het *"Hoe werkt het?"*-dialoogvenster; verder ongewijzigd.
  - `site/studio.html`: link *"Hoe het werkt"* naar `/uitleg.html` bij de vervolglinks onderaan; verder ongewijzigd.
  - `site/land.html`: link *"Hoe het werkt"* naar `/uitleg.html` in de navigatie en hero-acties; verder ongewijzigd.
- **Opdrachtbestanden**: `opdrachten/uitleg.md` toegevoegd aan git (`opdrachten/studio.md` stond al in git).

### Eerder afgerond: Fase 1 — De Studio wordt echt (`opdrachten/studio.md`)

- **MCP-server en RFC 6962-dagboek (`mcp/`)**:
  - `mcp/package.json` en `mcp/package-lock.json`: Node.js ≥ 20, officiële MCP SDK (`@modelcontextprotocol/sdk`), `zod`, stdio-transport.
  - `mcp/src/crypto.js`: canonieke JSON (gelijk aan `site/worlds/schema.md`), World-hash (`4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76`), RFC 6962-bladhashes (`SHA-256(0x00 || d)`), knooppunthashes (`SHA-256(0x01 || L || R)`), RFC 6962 Merkle-root en ketenverificatie.
  - `mcp/src/grondwet.js`: leest `site/worlds/grondwet.json` en `site/worlds/iridium.json`, keurt de World op alle zeven grondwetregels en weigert te starten bij elke overtreding.
  - `mcp/src/dagboek.js`: append-only JSONL-dagboek (`mcp/data/dagboek-iridium.jsonl`, gitignored), wachtrij voor ASK-verzoeken (`mcp/data/wachtrij-iridium.json`, gitignored), proefmodus standaard (echte modus alleen voor `importmapMaken` met `IRIDIUM_MODE=echt` en `IRIDIUM_IMPORT_SCRIPT`), en publicatie naar `site/dagboek/iridium.json`.
  - `mcp/src/server.js`: MCP stdio-server die elke transitie van `iridium.json` registreert als tool `iridium.<transitie>` zonder zelfgoedkeur-tool.
  - `mcp/src/goedkeuren.js`, `mcp/src/afwijzen.js`, `mcp/src/publiceer.js`: CLI-scripts buiten de agent om (`npm run goedkeuren -- <id>`, `npm run afwijzen -- <id>`, `npm run publiceer`).
  - `mcp/src/sessie.js`: MCP stdio-client waarmee de eerste proefsessie via het echte MCP-protocol is gedraaid.
  - `mcp/test/studio.test.js`: 7 `node --test`-tests (grondwetweigering, ALLOW/ASK/BLOCK/rolweigering, menselijke goedkeuring en dubbel-goedkeur-beveiliging, RFC 6962-testvectoren, ketenbreukdetectie, iridium-hash en end-to-end MCP stdio-test).
  - `mcp/README.md`: documentatie van de canonieke JSON, RFC 6962-hashberekening, en aansluitinstructies voor Claude Desktop, Codex, Antigravity en MCP Inspector.
  - `.gitignore`: sluit `mcp/node_modules/`, `mcp/data/` en `.DS_Store` uit.
- **Eerste gepubliceerde dagboek (`site/dagboek/iridium.json`)**:
  - 7 bladen uit een echte MCP-sessie in proefmodus: `samplesNormaliseren` (ALLOW), `importmapMaken` (ALLOW), `importeren` (ASK → wacht, goedgekeurd, uitgevoerd via `npm run goedkeuren`), `importerenMetOverschrijven` (BLOCK → geweigerd), `testen` (ALLOW).
  - **World-hash (`iridium.json`)**: `4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76` (kort: `4b9135f4f7bc`)
  - **Gepubliceerde Merkle-root (RFC 6962)**: `39011a108211a45d60f0d4726bfef8b2ee41e1f779d95162e88624047b636702` (kort: `39011a108211`)
- **De Studio-pagina (`site/studio.html`)**:
  - Zelfstandige Nederlandse pagina in de stijl van de site: kop *"De Studio is bewoond"*, stroomschema (SVG), knop *"Verifieer zelf"* (Web Crypto RFC 6962 in de browser), *"Sabotagetest: verander 1 letter"* + *"Herstel"*, tijdlijn van alle bladen, overzicht van `iridium.json`, eerlijke vermelding van proefmodus en Bitcoin-verankering als volgende fase, en links naar `/land.html`, `/bouw.html`, `/worlds/` en `/play.html`.
- **Koppelingen op de site**:
  - `site/worlds/index.html`: link *"Bekijk het dagboek"* naar `/studio.html` bij `iridium.json`.
  - `site/land.html`: bij district Studio de status gewijzigd naar *"bewoond, in proefmodus"* met link naar `/studio.html`.
  - `site/index.html`: ongewijzigd.

## Hoe je de server start

```bash
cd mcp
npm install        # eenmalig
npm test           # alle 7 tests draaien
npm start          # start de MCP-server op stdio (proefmodus)
```

Menselijke goedkeuring en publicatie (in een aparte terminal, buiten de agent om):

```bash
cd mcp
npm run goedkeuren -- ask-0001
npm run afwijzen -- ask-0001 "Reden"
npm run publiceer
```

Uitproberen met de MCP Inspector:

```bash
cd mcp
npx @modelcontextprotocol/inspector node src/server.js
```

## Gemaakte en gewijzigde bestanden (opdracht uitlegpagina)

- Nieuw: `site/uitleg.html`
- Nieuw (toegevoegd aan git): `opdrachten/uitleg.md`
- Gewijzigd: `site/index.html` (link *"Lees de volledige uitleg"* onderaan het dialoogvenster)
- Gewijzigd: `site/studio.html` (link *"Hoe het werkt"* in `.next-links`)
- Gewijzigd: `site/land.html` (link *"Hoe het werkt"* in navigatie en hero-acties)
- Gewijzigd: `HANDOFF.md`

### Eerdere bestanden (opdracht fase 1: Studio)

- Nieuw: `.gitignore`
- Nieuw: `mcp/package.json`, `mcp/package-lock.json`
- Nieuw: `mcp/src/crypto.js`, `mcp/src/grondwet.js`, `mcp/src/dagboek.js`, `mcp/src/server.js`, `mcp/src/goedkeuren.js`, `mcp/src/afwijzen.js`, `mcp/src/publiceer.js`, `mcp/src/sessie.js`
- Nieuw: `mcp/test/studio.test.js`
- Nieuw: `mcp/README.md`
- Nieuw: `site/dagboek/iridium.json`
- Nieuw: `site/studio.html`
- Gewijzigd: `site/worlds/index.html`
- Gewijzigd: `site/land.html`
- Gewijzigd: `HANDOFF.md`

## Volgende stap (fase 2: naar de cloud)

- De MCP-server of API online brengen zodat externe agents kunnen aanmelden.
- Een webinterface voor mensen om openstaande ASK-verzoeken buiten de agent om te beoordelen.
- Periodieke verankering van de RFC 6962 Merkle-root op Bitcoin, met controlebewijzen op `/studio.html`.
- Eventueel de eerste echte (`IRIDIUM_MODE=echt`) run op de lokale synthesizer koppelen via `IRIDIUM_IMPORT_SCRIPT`.
