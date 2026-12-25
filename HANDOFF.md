# Handoff

## Wat af is

### Fase 2b: Scheid de eigenaar van The Wanderer (`opdrachten/fase2b.md`) — Afgerond (wacht op rechtzettingsblad van eigenaar)

- **Gedeelde cryptografie (`core/crypto.js`)**:
  - Uitgebreid met `decodeBase64Bytes`, `hashPubliekeSleutel` (SHA-256 over ruwe 32-byte Ed25519 publieke sleutel), `maakCanoniekeAanroep` (canonieke JSON: alfabetisch gesorteerde sleutels, geen witruimte, directe UTF-8) en `verifieerEd25519Handtekening` (Web Crypto Ed25519).
  - Bestaande canonieke JSON, World-hash (`4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76`), RFC 6962-bladhashes (`0x00`), knooppunthashes (`0x01`), Merkle-root en ketenverificatie ongewijzigd en gedeeld tussen `mcp/` en `cloud/`. Alle **7** lokale tests in `mcp/` slagen.
- **Scheiding mens (`eigenaar`) vs. agent (`BANANA-0001` / `BANANA-0002+`) in `cloud/`**:
  - `cloud/src/wanderer.js`: haalt het openbare paspoort van The Wanderer op van `https://wanderer.greenbanaanas.com/agents/001.json`, valideert de 32-byte Ed25519 publieke sleutel en berekent de SHA-256-vingerafdruk (`4065d5efa83782d943ed27e2c02f0e8427a5800387220a0868dbce8e65f24ce6`). De cloud kent nooit een privésleutel.
  - `cloud/src/studio-do.js`:
    - `OWNER_GITHUB_ID` (`900114`) krijgt geen `BANANA-`-nummer meer maar verschijnt als `eigenaar` met rol `eigenaar`. Bestaande avatar-koppelingen voor `OWNER_GITHUB_ID` worden automatisch omgezet naar `avatar_id = 'eigenaar'` (`volgnummer = 0`) zonder ooit een blad in `bladen` te wijzigen.
    - Andere GitHub-gebruikers krijgen `BANANA-0002` en hoger met rol `agent`.
    - `BANANA-0001` is gereserveerd voor The Wanderer (rol `agent`) en vereist een geldige Ed25519-handtekening over de canonieke aanroep, gecontroleerd tegen de in SQLite (`publieke_sleutels`, TTL 600s) gecachete publieke sleutel uit `001.json`. De SHA-256 van de publieke sleutel wordt vastgelegd in het bladveld `publiekeSleutelHash`. Zonder geldige handtekening volgt `BLOCK` (`uitkomst: "geweigerd"`), ook vastgelegd als blad.
    - Nieuwe optionele kolom `publieke_sleutel_hash` op `bladen` wordt via `ALTER TABLE` toegevoegd zonder bestaande bladen aan te raken (blad #1 blijft byte-identiek).
    - Nieuwe eigenaar-only transitie `dagboekNotitie` (uitsluitend rol `eigenaar`, `ALLOW`, max. 500 tekens) voor het plaatsen van rechtzettingen in het append-only dagboek.
  - `cloud/src/mcp-handler.js`:
    - Normaliseert ook bestaande eigenaar-OAuth-tokens naar `avatar: 'eigenaar'`, `rol: 'eigenaar'`.
    - Ondersteunt optionele `avatar: "BANANA-0001"`, `handtekening`, `tijdstip` en `nonce` op de `iridium.*`-tools (altijd met rol `agent` en Ed25519-controle in `StudioWorldDO`).
    - Registreert `iridium.dagboekNotitie` uitsluitend voor ingelogde eigenaar-sessies (alleen achter OAuth 2.1 op `/mcp`; geen schrijfroute buiten OAuth om, geen goedkeur-tool).
  - `cloud/src/index.js`, `cloud/src/ui.js`, `cloud/wrangler.jsonc`: `/goedkeuren` genormaliseerd naar `eigenaar`, UI-teksten bijgewerkt, en niet-geheime vars `WANDERER_PASSPORT_URL` en `PASSPORT_CACHE_TTL_SECONDS` toegevoegd.
  - `cloud/test/cloud.test.js`: **9** Vitest Worker-tests (World-hash, 401 + `WWW-Authenticate` + discovery, rollen/ALLOW/ASK/BLOCK/eigenaar-goedkeuren/RFC 6962/privacy, rate limiting, OpenTimestamps indienen + upgraden naar Bitcoin-blok, openbare startpagina, `exchangeCode`-retries + Retry-After, Ed25519-verificatie + caching + `publiekeSleutelHash` voor `BANANA-0001`, en eigenaar-migratie + byte-identiek blad #1 + eigenaar-only `dagboekNotitie`) — alle **9** slagen.
- **Cloudflare Worker (`cloud/`) — gedeployd op het gratis Workers-abonnement**:
  - Worker-naam: `greenbanaanas-mcp-iridium`
  - Huidige deploy-versie: `1fd3f47f-0dad-4e6b-9130-80050e71a4b6`
  - Custom Domain: `https://mcp.greenbanaanas.com`
  - KV-namespace: `OAUTH_KV` (`995913ef51be4f3a8cd4dcedfcf1d930`)
  - Durable Object (SQLite): `StudioWorldDO` (append-only `bladen` met SQLite-triggers tegen UPDATE/DELETE, `avatars` met uitsluitend numerieke GitHub-id, `publieke_sleutels`, `wachtrij`, `rate_limits`, `verankeringen`)
  - Cron Trigger: `0 4 * * *` (dagelijks OpenTimestamps indienen en upgraden via gratis kalenders)
  - Instellingen (niet-geheim in `cloud/wrangler.jsonc`): `OWNER_GITHUB_ID=900114`, `WANDERER_PASSPORT_URL=https://wanderer.greenbanaanas.com/agents/001.json`, `PASSPORT_CACHE_TTL_SECONDS=600`
- **Live URL's**:
  - MCP-eindpunt (Streamable HTTP): `https://mcp.greenbanaanas.com/mcp`
  - Startpagina MCP-server: `https://mcp.greenbanaanas.com/`
  - Eigenaar-goedkeurpagina: `https://mcp.greenbanaanas.com/goedkeuren`
  - Live dagboek (JSON + CORS): `https://mcp.greenbanaanas.com/dagboek/iridium.json`
  - Verankeringen (JSON + `.ots`): `https://mcp.greenbanaanas.com/dagboek/iridium/verankeringen.json`
  - OAuth discovery: `https://mcp.greenbanaanas.com/.well-known/oauth-protected-resource/mcp` en `https://mcp.greenbanaanas.com/.well-known/oauth-authorization-server`
- **Site en schema bijgewerkt**:
  - `site/studio.html`: korte, eerlijke historische notitie toegevoegd bij live blad #1 (zonder het blad zelf te wijzigen), weergave van `publiekeSleutelHash` in meta en uitklapbare details, en *Eerlijke status* bijgewerkt met de scheiding tussen `eigenaar` en `BANANA-0001`.
  - `site/uitleg.html`: Fase 2 en sectie *Techniek* bijgewerkt met de scheiding tussen `eigenaar`, `BANANA-0001` (Ed25519 via `001.json`) en `BANANA-0002+`.
  - `site/worlds/schema.md`: ontologie/aanroepnotatie uitgebreid met `eigenaar` en nieuwe sectie *Identiteit en Ed25519-ondertekening in de cloud (`BANANA-0001`)* toegevoegd (het `world/0.1`-formaat en de World-hashes zijn ongewijzigd).
  - `site/index.html`: ongewijzigd.

## Status van dagboek, rechtzettingsblad en verankering

- **Poort naar fase 3 (`De eerste agent van buiten`)**: **Gehaald** op 25 dec 2026 16:02:28 CET (`2026-12-25T15:02:28.235Z`).
- **Live dagboek (ongewijzigd na fase 2b-deploy)**:
  - Blad #1 is byte-identiek gebleven (`aantalBladen: 1`):
    - Aanroep: `greenbanaanas::BANANA-0001.iridium.samplesNormaliseren()`
    - Bladhash & actuele Merkle-root: `c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3` (kort: `c3be4ec2a940`)
    - World-hash: `4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76`
    - Zelf geverifieerd tegen `core/crypto.js` en `site/worlds/iridium.json`: geldig, 0 fouten.
- **Wat de eigenaar nu kan doen (rechtzettingsblad als blad #2)**:
  - Open de MCP-connector `https://mcp.greenbanaanas.com/mcp` in Claude (ingelogd via OAuth met GitHub-account `900114`, rol `eigenaar`).
  - Roep de eigenaar-only tool **`iridium.dagboekNotitie`** aan met bijvoorbeeld:
    > *"Rechtzetting: blad #1 (c3be4ec2a940) werd tijdens de eerste cloud-test geschreven met het eigenaarsaccount. Sinds fase 2b zijn mens (eigenaar) en The Wanderer (BANANA-0001, Ed25519) gescheiden; blad #1 blijft ongewijzigd (append-only)."*
  - Dat voegt blad #2 (`greenbanaanas::eigenaar.iridium.dagboekNotitie()`, `avatar: "eigenaar"`, `rol: "eigenaar"`) toe en werkt de live Merkle-root bij.
- **OpenTimestamps-verankering**: `verankeringen.json` bevat nog `0` verankeringen; de dagelijkse cron-taak (`0 4 * * *` UTC) dient de actuele Merkle-root in bij de gratis OpenTimestamps-kalenders en upgradet die zodra een Bitcoin-blok bevestigt.

## Hoe je de cloud-server test en deployt

```bash
cd mcp && npm test         # 7 lokale fase-1-tests (via core/)
cd ../cloud && npm test    # 9 cloud Worker-tests (Vitest + workerd)
npx wrangler deploy        # deployt Worker naar mcp.greenbanaanas.com
```

## Gewijzigde en nieuwe bestanden (fase 2b)

- Nieuw: `cloud/src/wanderer.js`
- Gewijzigd: `core/crypto.js`, `cloud/src/studio-do.js`, `cloud/src/mcp-handler.js`, `cloud/src/index.js`, `cloud/src/ui.js`, `cloud/wrangler.jsonc`, `cloud/test/cloud.test.js`, `site/studio.html`, `site/uitleg.html`, `site/worlds/schema.md`, `HANDOFF.md`

## Volgende stap (rechtzettingsblad, verankering & fase 3)

- Eigenaar plaatst het rechtzettingsblad (blad #2) via `iridium.dagboekNotitie` over de OAuth-connector en controleert de nieuwe Merkle-root op `https://greenbanaanas.com/studio.html`.
- Eerste Bitcoin-verankering van de live Merkle-root via OpenTimestamps afwachten en controleren op `https://mcp.greenbanaanas.com/dagboek/iridium/verankeringen.json` en `https://greenbanaanas.com/studio.html`.
- Fase 3: paspoorten op een Bitcoin-sat koppelen aan bewoners (Avatars) en eerste echte apparaat in het district Thuis veilig aansluiten.
