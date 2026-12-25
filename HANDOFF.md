# Handoff

## Wat af is

### Fase 2: Naar de cloud (`opdrachten/cloud.md`) — Gehaald (proefmodus)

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
  - `site/studio.html`: kop bijgewerkt naar *Fase 2 · De Studio in de cloud / World iridium*, *Eerlijke status* bijgewerkt naar fase 2 gehaald (OAuth-login van buiten, eerste getoetste transitie, proefmodus; Bitcoin-verankering via OpenTimestamps als volgende stap), twee tabbladen (**Live (cloud)** en **Fase 1 (lokaal gepubliceerd)**), beide met *Verifieer zelf* en *Sabotagetest*.
  - `site/uitleg.html` en `site/land.html`: routekaart bijgewerkt naar Fase 2 = *Gehaald · proefmodus* en Fase 3 als volgende stap.
  - `site/worlds/index.html`: link *Live dagboek* naar `/studio.html` bij `iridium.json`.
  - `site/index.html`: ongewijzigd.

## Status van poort (fase 2) en verankering

- **Poort naar fase 3 (`De eerste agent van buiten`)**: **Gehaald** op 25 dec 2026 16:02:28 CET (`2026-12-25T15:02:28.235Z`).
  - Blad #1 in `https://mcp.greenbanaanas.com/dagboek/iridium.json`:
    - Aanroep: `greenbanaanas::BANANA-0001.iridium.samplesNormaliseren()` (`rol: "agent"`, `niveau: "ALLOW"`, `uitkomst: "uitgevoerd"`, `modus: "proef"`)
    - Bladhash (RFC 6962 `SHA-256(0x00 || canonicalJSON)`): `c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3` (kort: `c3be4ec2a940`)
    - Merkle-root: `c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3`
    - World-hash: `4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76`
    - Zelf geverifieerd tegen `core/crypto.js` en `site/worlds/iridium.json`: geldig, 0 fouten.
- **OpenTimestamps-verankering (volgende stap)**: `verankeringen.json` bevat nog `0` verankeringen. Nu blad #1 in het live dagboek staat, dient de dagelijkse cron-taak (`0 4 * * *` UTC) de Merkle-root in bij de gratis OpenTimestamps-kalenders en upgradet die zodra een Bitcoin-blok de kalender bevestigt.

## Hoe je de cloud-server test en deployt

```bash
cd mcp && npm test         # 7 lokale fase-1-tests (via core/)
cd ../cloud && npm test    # 6 cloud Worker-tests (Vitest + workerd)
npx wrangler deploy        # deployt Worker naar mcp.greenbanaanas.com
```

## Gewijzigde bestanden (fase 2 op Gehaald)

- Gewijzigd: `site/studio.html`, `site/land.html`, `site/uitleg.html`, `HANDOFF.md`

## Volgende stap (verankering & fase 3: bewoners en Thuis)

- Eerste Bitcoin-verankering van de live Merkle-root via OpenTimestamps afwachten en controleren op `https://mcp.greenbanaanas.com/dagboek/iridium/verankeringen.json` en `https://greenbanaanas.com/studio.html`.
- Paspoorten op een Bitcoin-sat koppelen aan bewoners (Avatars).
- Eerste echte apparaat in het district Thuis (bijvoorbeeld `wifi.json` of `iridium.json` in echte modus) veilig aansluiten.
