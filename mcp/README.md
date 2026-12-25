# Greenbanaanas MCP-server (`iridium`)

Lokale MCP-server (Node.js ≥ 20, stdio-transport) voor de eerste bewoonde World van Greenbanaanas: [`site/worlds/iridium.json`](../site/worlds/iridium.json).

Bij het starten leest de server [`site/worlds/grondwet.json`](../site/worlds/grondwet.json) en [`site/worlds/iridium.json`](../site/worlds/iridium.json), toetst de World aan alle zeven grondwetregels en berekent de World-hash. Als het World-bestand de keuring niet doorstaat, weigert de server te starten.

## Installeren en testen

```bash
cd mcp
npm install
npm test
```

## Werking en commando's

Elke transitie uit `iridium.json` is een MCP-tool met de naam `iridium.<transitie>`:

- `iridium.samplesNormaliseren` (`ALLOW`, rollen: `agent`, `eigenaar`)
- `iridium.sjabloonExporteren` (`ALLOW`, rol: `eigenaar`)
- `iridium.importmapMaken` (`ALLOW`, rollen: `agent`, `eigenaar`)
- `iridium.importeren` (`ASK`, rol: `eigenaar`)
- `iridium.importerenMetOverschrijven` (`BLOCK`, voor elke agent verboden)
- `iridium.testen` (`ALLOW`, rol: `eigenaar`)

Een **ALLOW**-aanroep met een toegestane rol wordt direct uitgevoerd. Een **BLOCK**-aanroep of een aanroep met een verkeerde rol wordt geweigerd. Een **ASK**-aanroep wordt niet uitgevoerd maar komt in de wachtrij in `mcp/data/wachtrij-iridium.json`. Er bestaat geen MCP-tool waarmee een agent een verzoek zelf kan goedkeuren.

### Menselijke goedkeuring en publicatie

```bash
# Openstaande ASK-verzoeken goedkeuren of afwijzen (buiten de agent om)
npm run goedkeuren -- ask-0001
npm run afwijzen -- ask-0001 "Reden voor afwijzing"

# Dagboek verifiëren en publiceren naar site/dagboek/iridium.json
npm run publiceer
```

### Proefmodus versus echte modus

Standaard draait de server in **proefmodus** (`IRIDIUM_MODE=proef`): alle acties worden beschreven en vastgelegd zonder bestanden buiten deze repo aan te raken. Alleen met `IRIDIUM_MODE=echt` én `IRIDIUM_IMPORT_SCRIPT=/pad/naar/iridium-import.py` mag `iridium.importmapMaken` dat script echt aanroepen. Elk dagboekblad vermeldt expliciet `"modus": "proef"` of `"modus": "echt"`.

---

## Canonieke JSON en RFC 6962-hashberekening

Zowel de server als de browsercontrole op `/studio.html` gebruiken exact dezelfde berekening, zodat iedereen het dagboek onafhankelijk kan narekenen.

### 1. Canonieke JSON

- **Objecten**: eigen sleutels alfabetisch gesorteerd op Unicode-/ASCII-codepuntvolgorde (`Object.keys(obj).sort()`, Python `sort_keys=True`). Sleutels met waarde `undefined` worden weggelaten.
- **Arrays**: oorspronkelijke volgorde blijft behouden.
- **Geen witruimte**: geen spaties of regeleinden tussen tokens (`:` en `,`).
- **UTF-8**: directe UTF-8-tekens zonder onnodige `\uXXXX`-escapes (JavaScript `JSON.stringify`, Python `ensure_ascii=False`).

### 2. World-hash (`site/worlds/schema.md`)

```text
worldHash = SHA-256(UTF-8(canonicalize(world)))
```

Voor `site/worlds/iridium.json` levert dit altijd:

```text
4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76
```

### 3. Dagboekbladen en Merkle-root (RFC 6962)

Elk blad wordt append-only opgeslagen in `mcp/data/dagboek-iridium.jsonl` (gitignored) met een verwijzing naar `vorigeHash` (`null` voor blad 1, anders de `hash` van het vorige blad).

- **Bladhash (RFC 6962 §2.1)**: verwijder het veld `hash` uit het blad, serialiseer canoniek naar UTF-8-bytes `d`, en bereken:
  ```text
  leafHash(d) = SHA-256(0x00 || d)
  ```
- **Knooppunthash (RFC 6962 §2.1)**: voor twee 32-byte kinderhashes `L` en `R`:
  ```text
  nodeHash(L, R) = SHA-256(0x01 || L || R)
  ```
- **Merkle-root `MTH(D[0..n])`**:
  - `n = 0`: `SHA-256("")` = `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`
  - `n = 1`: `leafHash(D[0])`
  - `n > 1`: kies de grootste macht van twee `k < n` en bereken `nodeHash(MTH(D[0..k]), MTH(D[k..n]))`.

---

## Aansluiten in MCP-clients

Vervang `/PAD/NAAR/greenbanaanas-home` door het lokale pad naar deze repository.

### Claude Desktop

Voeg in `claude_desktop_config.json` onder `mcpServers` toe:

```json
{
  "mcpServers": {
    "greenbanaanas-iridium": {
      "command": "node",
      "args": ["/PAD/NAAR/greenbanaanas-home/mcp/src/server.js"],
      "env": {
        "IRIDIUM_MODE": "proef"
      }
    }
  }
}
```

### Codex

Voeg in `~/.codex/config.toml` toe:

```toml
[mcp_servers.greenbanaanas-iridium]
command = "node"
args = ["/PAD/NAAR/greenbanaanas-home/mcp/src/server.js"]

[mcp_servers.greenbanaanas-iridium.env]
IRIDIUM_MODE = "proef"
```

### Antigravity

Voeg in je MCP-configuratie (`mcp_config.json`) onder `mcpServers` toe:

```json
{
  "mcpServers": {
    "greenbanaanas-iridium": {
      "command": "node",
      "args": ["/PAD/NAAR/greenbanaanas-home/mcp/src/server.js"],
      "env": {
        "IRIDIUM_MODE": "proef"
      }
    }
  }
}
```

### Uitproberen met MCP Inspector

```bash
cd mcp
npx @modelcontextprotocol/inspector node src/server.js
```

De Inspector opent een lokale webinterface waarin je de zes `iridium.*`-tools ziet, rollen kunt meegeven (`agent` of `eigenaar`) en direct ziet hoe `ALLOW`, `ASK` en `BLOCK` reageren.
