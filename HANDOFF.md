# Handoff

## Wat af is

### Fase 2: Naar de cloud (`opdrachten/cloud.md`) — online, wacht op geheimen + eerste externe login (poort)

- **Gedeelde kern (`core/`)**:
  - `core/crypto.js`: canonieke JSON (`site/worlds/schema.md`), World-hash (`4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76`), RFC 6962-bladhashes (`0x00`), knooppunthashes (`0x01`), Merkle-root en ketenverificatie.
  - `core/grondwet.js`: grondwetkeuring tegen `site/worlds/grondwet.json` zonder `fs`-afhankelijkheid, gedeeld tussen `mcp/` en `cloud/`.
  - `core/proef.js`: gedeelde proefmodus-omschrijvingen, notitie-opschoning en aanroepnotatie.
  - `mcp/src/crypto.js` en `mcp/src/grondwet.js` verwijzen nu naar `core/`. Alle 7 lokale tests in `mcp/` slagen.
- **Cloudflare Worker (`cloud/`) — gedeployd op het gratis Workers-abonnement**:
  - Worker-naam: `greenbanaanas-mcp-iridium`
  - Custom Domain: `https://mcp.greenbanaanas.com`
  - KV-namespace: `OAUTH_KV` (`995913ef51be4f3a8cd4dcedfcf1d930`)
  - Durable Object (SQLite): `StudioWorldDO` (append-only `bladen` met SQLite-triggers tegen UPDATE/DELETE, `avatars` met uitsluitend numerieke GitHub-id, `wachtrij`, `rate_limits`, `verankeringen`)
  - Cron Trigger: `0 4 * * *` (dagelijks OpenTimestamps indienen en upgraden via gratis kalenders)
  - Instelling `OWNER_GITHUB_ID`: `900114` (niet-geheim in `cloud/wrangler.jsonc`)
  - `cloud/src/index.js`: OAuth 2.1 via `@cloudflare/workers-oauth-provider@1.5.0` (inclusief `/.well-known/oauth-protected-resource/mcp`, `/.well-known/oauth-authorization-server`, `/authorize`, `/callback`, `/oauth/token`, `/oauth/register`, CIMD), eigenaar-goedkeurpagina `/goedkeuren`, openbare startpagina `/`, live dagboek `/dagboek/iridium.json` (CORS voor `https://greenbanaanas.com`), verankeringen `/dagboek/iridium/verankeringen.json` + `.ots`-download, en dagelijkse OpenTimestamps-cron.
  - `cloud/src/mcp-handler.js`: stateless Streamable HTTP MCP-server (`WebStandardStreamableHTTPServerTransport`) op `/mcp` met de 6 `iridium.*`-tools in proefmodus, zonder zelfgoedkeur-tool en met strikte rolbinding vanuit het OAuth-token.
  - `cloud/src/ots.js`: pure-JS OpenTimestamps (`.ots` v1) client, parser en upgrader voor de gratis openbare kalenders (`a.pool.opentimestamps.org`, `b.pool.opentimestamps.org`, `alice.btc.calendar.opentimestamps.org`).
  - `cloud/test/cloud.test.js`: 6 Vitest Worker-tests (World-hash, 401 + `WWW-Authenticate` + discovery, rollen/ALLOW/ASK/BLOCK/eigenaar-goedkeuren/RFC 6962/privacy, rate limiting, OpenTimestamps indienen + upgraden naar Bitcoin-blok, openbare startpagina) — alle 6 slagen.
- **Live URL's**:
  - MCP-eindpunt (Streamable HTTP): `https://mcp.greenbanaanas.com/mcp`
  - Startpagina MCP-server: `https://mcp.greenbanaanas.com/`
  - Eigenaar-goedkeurpagina: `https://mcp.greenbanaanas.com/goedkeuren`
  - Live dagboek (JSON + CORS): `https://mcp.greenbanaanas.com/dagboek/iridium.json`
  - Verankeringen (JSON + `.ots`): `https://mcp.greenbanaanas.com/dagboek/iridium/verankeringen.json`
  - OAuth discovery: `https://mcp.greenbanaanas.com/.well-known/oauth-protected-resource/mcp` en `https://mcp.greenbanaanas.com/.well-known/oauth-authorization-server`
- **Site bijgewerkt**:
  - `site/studio.html`: twee tabbladen (**Live (cloud)** en **Fase 1 (lokaal gepubliceerd)**), beide met *Verifieer zelf* en *Sabotagetest*, plus OpenTimestamps-verankeringen bij Live en nette foutmelding als Live niet laadt.
  - `site/uitleg.html` en `site/land.html`: routekaart bijgewerkt naar Fase 2 = *Bezig* (met MCP-URL op `uitleg.html`).
  - `site/worlds/index.html`: link *Live dagboek* naar `/studio.html` bij `iridium.json`.
  - `site/index.html`: ongewijzigd.

## Status van poort (fase 2) en verankering

- **Poort naar fase 3 (`De eerste agent van buiten`)**: **nog niet gehaald**. De server staat live en geeft zonder token correct `401` + `WWW-Authenticate` + discovery-metadata, maar de eigenaar moet nog de drie Cloudflare-geheimen instellen en de eerste login + proefaanroep (`iridium.samplesNormaliseren` als `agent`) uitvoeren.
- **OpenTimestamps-verankering**: code, cron-trigger (`0 4 * * *`), opslag en `.ots`-download zijn live en getest. Omdat het live dagboek nog `0` bladen bevat, is er nog geen eerste root ingediend; zodra het eerste blad er staat, dient de dagelijkse cron-taak de Merkle-root in.

## Wat de eigenaar nog moet doen

### 1. GitHub OAuth App (als nog niet gedaan) en geheimen instellen
Maak op **github.com → Settings → Developer settings → OAuth Apps** de productie-app aan met callback `https://mcp.greenbanaanas.com/callback`, en stel de drie geheimen in vanuit je eigen terminal:

```bash
cd ~/greenbanaanas-home/cloud
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
# Genereer eerst een willekeurige sleutel met: openssl rand -hex 32
npx wrangler secret put COOKIE_ENCRYPTION_KEY
```

### 2. Eerste login en aanroep als externe agent (poort fase 2)

**In Claude (`claude.ai`):**
1. Ga naar **Instellingen → Connectors → Aangepaste connector toevoegen**.
2. Vul als URL in: `https://mcp.greenbanaanas.com/mcp`.
3. Rond de OAuth-login met GitHub af (je krijgt avatar `BANANA-0001`).
4. Vraag Claude om `iridium.samplesNormaliseren` aan te roepen met `rol: "agent"`.

**Of met de MCP Inspector:**
```bash
npx @modelcontextprotocol/inspector
```
Kies transport **Streamable HTTP**, URL `https://mcp.greenbanaanas.com/mcp`, doorloop OAuth met GitHub en roep `iridium.samplesNormaliseren` aan met `rol: "agent"`.

Controleer daarna `https://greenbanaanas.com/studio.html` (tabblad **Live (cloud)**) en klik op **Verifieer zelf**. Zodra dat eerste blad er staat, is de poort van fase 2 gehaald (en kunnen `site/uitleg.html` en `site/land.html` voor fase 2 op *Gehaald* worden gezet).

## Hoe je de cloud-server test en deployt

```bash
cd mcp && npm test         # 7 lokale fase-1-tests (via core/)
cd ../cloud && npm test    # 6 cloud Worker-tests (Vitest + workerd)
npx wrangler deploy        # deployt Worker naar mcp.greenbanaanas.com
```

## Gemaakte en gewijzigde bestanden (opdracht fase 2: Naar de cloud)

- Nieuw: `core/crypto.js`, `core/grondwet.js`, `core/proef.js`
- Nieuw: `cloud/package.json`, `cloud/package-lock.json`, `cloud/wrangler.jsonc`, `cloud/vitest.config.js`
- Nieuw: `cloud/src/world.js`, `cloud/src/studio-do.js`, `cloud/src/mcp-handler.js`, `cloud/src/ots.js`, `cloud/src/auth-cookie.js`, `cloud/src/ui.js`, `cloud/src/index.js`
- Nieuw: `cloud/test/cloud.test.js`
- Toegevoegd aan git: `opdrachten/cloud.md`
- Gewijzigd: `.gitignore`, `mcp/src/crypto.js`, `mcp/src/grondwet.js`, `site/studio.html`, `site/uitleg.html`, `site/land.html`, `site/worlds/index.html`, `HANDOFF.md`

## Volgende stap (fase 3: bewoners en Thuis)

- Na het halen van de fase-2-poort (eerste externe login + blad in live dagboek + eerste OpenTimestamps-bevestiging): fase 2 op `uitleg.html` en `land.html` op *Gehaald* zetten.
- Paspoorten op een Bitcoin-sat koppelen aan bewoners (Avatars).
- Eerste echte apparaat in het district Thuis (bijvoorbeeld `wifi.json` of `iridium.json` in echte modus) veilig aansluiten.
