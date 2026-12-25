# Schema van een World-bestand (`world/0.1`)

Dit document legt het bestandsformaat vast voor een **World** in de namespace `greenbanaanas` op PACT. Zowel de Bouwgrond ([`/bouw.html`](/bouw.html)) als een toekomstige MCP-server lezen dit formaat en toetsen elk bestand aan [`grondwet.json`](./grondwet.json).

## Ontologie en notatie

- **Namespace**: het land (`greenbanaanas`).
- **World**: een gebouw met een eigen huisreglement (bijvoorbeeld `iridium`).
- **Avatar**: een bewoner/agent met een eigen identiteit (bijvoorbeeld `BANANA-0001` voor The Wanderer met een Ed25519-paspoort, of `BANANA-0002` en hoger voor andere ingelogde agents). De menselijke eigenaar verschijnt in het dagboek als `eigenaar` (zonder BANANA-nummer) met rol `eigenaar`.
- **Transitie**: een handeling van een avatar of eigenaar binnen een World, vastgelegd met een SHA-256-hash.

Volledige aanroepnotatie:

```text
greenbanaanas::BANANA-0001.<worldId>.<transitie>()
greenbanaanas::eigenaar.<worldId>.<transitie>()
```

Voorbeeld voor de World `iridium`:

```text
greenbanaanas::BANANA-0001.iridium.samplesNormaliseren()
greenbanaanas::eigenaar.iridium.importeren()
```

Rollen horen altijd bij de World, niet bij de avatar. Rechten reizen niet mee tussen Worlds; het dagboek (de geschiedenis) reist wel mee. Mens (`eigenaar`) en agent (`BANANA-nnnn`) blijven strikt gescheiden.

---

## Bestandsstructuur (JSON)

Een World-bestand is UTF-8-gecodeerde JSON met een enkel hoofdobject:

```json
{
  "pact": "world/0.1",
  "namespace": "greenbanaanas",
  "id": "iridium",
  "naam": "Iridium",
  "district": "studio",
  "beschrijving": "één of twee zinnen",
  "versie": 1,
  "grondwet": "greenbanaanas/grondwet/1",
  "rollen": [
    { "id": "eigenaar", "omschrijving": "..." }
  ],
  "transities": [
    {
      "id": "importeren",
      "label": "Importeer een map met klanken",
      "niveau": "ASK",
      "rollen": ["eigenaar"],
      "raakt": ["apparaat"],
      "reden": "verplicht bij ASK en BLOCK"
    }
  ]
}
```

### Hoofdvelden

| Veld | Type | Verplicht | Regels |
| --- | --- | --- | --- |
| `pact` | string | ja | Vaste waarde `"world/0.1"`. |
| `namespace` | string | ja | Vaste waarde `"greenbanaanas"`. |
| `id` | string | ja | Alleen kleine letters en cijfers (`^[a-z0-9]+$`), geen spaties, uniek binnen de namespace. |
| `naam` | string | ja | Niet-lege leesbare naam van de World. |
| `district` | string | ja | Eén van: `thuis`, `onderweg`, `studio`, `marktplein`, `archief`, `bouwgrond`. |
| `beschrijving` | string | ja | Korte omschrijving (één of twee zinnen). |
| `versie` | integer | ja | Positief geheel getal (`1`, `2`, ...). |
| `grondwet` | string | ja | `"greenbanaanas/grondwet/1"` (bestaande Worlds) of `"greenbanaanas/grondwet/2"`. |
| `rollen` | array | ja | Lijst van rol-objecten (mag leeg zijn als geen enkele transitie een rol noemt, maar in de praktijk minstens één rol). |
| `transities` | array | ja | Niet-lege lijst (minstens 1 transitie) van transitie-objecten. |

Onbekende of uitschakelende velden buiten deze lijst zijn niet toegestaan (zie regel 7 van de grondwet).

### Velden van een rol (`rollen[]`)

| Veld | Type | Verplicht | Regels |
| --- | --- | --- | --- |
| `id` | string | ja | Niet-lege korte sleutel (kleine letters en cijfers, uniek binnen `rollen`), bijvoorbeeld `eigenaar` of `agent`. |
| `omschrijving` | string | ja | Korte uitleg wat deze rol binnen deze World doet. |

### Velden van een transitie (`transities[]`)

| Veld | Type | Verplicht | Regels |
| --- | --- | --- | --- |
| `id` | string | ja | `camelCase` (`^[a-z][a-zA-Z0-9]*$`), uniek binnen `transities`. Wordt `.importeren()` in de aanroep. |
| `label` | string | ja | Leesbare beschrijving van de handeling in gewone taal. |
| `niveau` | string | ja | Eén van: `ALLOW` (mag direct), `ASK` (eerst toestemming van een mens), `BLOCK` (altijd verboden voor een agent). |
| `rollen` | array\<string\> | ja | Lijst van rol-`id`'s die deze transitie mogen starten. Elke rol moet voorkomen in `rollen`. Bij `BLOCK` mag de lijst leeg (`[]`) zijn. |
| `raakt` | array\<string\> | ja | Nul of meer domeinen uit: `lezen`, `apparaat`, `anderen`, `geld`, `geheim`, `veiligheid`. |
| `reden` | string | bij `ASK`/`BLOCK` | Verplicht en niet-leeg wanneer `niveau` gelijk is aan `ASK` of `BLOCK`. Bij `ALLOW` optioneel; laat het veld weg wanneer het leeg is zodat de canonieke hash eenduidig blijft. |

---

## Keuringsregels (de grondwet)

Elke World erft de zeven regels uit [`grondwet.json`](./grondwet.json) (momenteel versie 2: `greenbanaanas/grondwet/2`). Een World mag een regel aanscherpen (bijvoorbeeld `ASK` naar `BLOCK`), maar nooit versoepelen. Bestaande Worlds die verwijzen naar `greenbanaanas/grondwet/1` blijven geldig zonder dat hun World-hash verandert.

1. **Geen geld zonder mens (`geen-geld`)**: raakt een transitie `geld`, dan moet `niveau` gelijk zijn aan `BLOCK`.
2. **Geen wachtwoorden of sleutels (`geen-geheim`)**: raakt een transitie `geheim`, dan moet `niveau` gelijk zijn aan `BLOCK`.
3. **Wat anderen raakt vraagt toestemming (`anderen-toestemming`)**: raakt een transitie `anderen`, dan moet `niveau` minstens `ASK` zijn (`ASK` of `BLOCK`, nooit `ALLOW`).
4. **Veiligheid is altijd verboden (`geen-veiligheid`)**: raakt een transitie `veiligheid`, dan moet `niveau` gelijk zijn aan `BLOCK`.
5. **ASK en BLOCK hebben een reden (`reden-verplicht`)**: elke transitie met `niveau` gelijk aan `ASK` of `BLOCK` moet een niet-lege `reden` (na trimmen) hebben.
6. **Geldige rollen en minstens één transitie (`rollen-en-transities`)**: elke rol in `transitie.rollen` moet bestaan in `world.rollen`, en `world.transities` bevat minstens één transitie.
7. **Grondwet mag niet worden uitgeschakeld (`grondwet-intact`)**: `world.grondwet` is `"greenbanaanas/grondwet/1"` of `"greenbanaanas/grondwet/2"`, geen enkele World-transitie gebruikt een gereserveerde namespace-transitie-id uit de grondwet, en noch het hoofdobject, noch een rol of transitie bevat onbekende of uitschakelende velden (zoals `override`, `bypass`, `negeerGrondwet`, `grondwetUit`, `uitzonderingen`).

Een keuring rapporteert per regel of de World geslaagd is, of geeft bij een fout de betrokken transitie(s) en een concreet herstelvoorstel.

### Namespace-transities in `grondwet.json`

Vanaf versie 2 bevat [`grondwet.json`](./grondwet.json) het onderdeel `namespaceTransities`: transities die op namespace-niveau vastliggen en in elke World gelden, zonder dat ze in elk afzonderlijk World-bestand hoeven te staan of door een World kunnen worden versoepeld.

- **`dagboekNotitie`**:
  - **Rollen**: uitsluitend `["eigenaar"]`. Een poging door een andere rol (zoals `agent`) wordt geweigerd met niveau `BLOCK` (`uitkomst: "geweigerd"`) en als blad vastgelegd.
  - **Niveau**: `ALLOW`.
  - **Raakt**: `["dagboek"]` (raakt alleen het dagboek, nooit een apparaat of externe dienst).
  - **Beperkingen**: `notitieVerplicht: true`, maximaal `500` tekens (`maxLengte: 500`), `wijzigtBestaandeBladen: false` (voegt alleen een nieuw blad toe aan het append-only dagboek).
  - **Aanroepnotatie**: `greenbanaanas::eigenaar.<worldId>.dagboekNotitie()`.

---

## Canonieke JSON en SHA-256-hash

De vingerafdruk (hash) van een World identificeert exact welke regels golden op het moment van claimen of bij een transitie. Dezelfde World levert in elke taal en op elk apparaat altijd dezelfde hash op.

### Exacte berekening

1. **Normaliseer optionele lege velden**: laat bij een `ALLOW`-transitie een lege `reden` weg (sla alleen een niet-lege `reden` op).
2. **Bouw canonieke JSON**:
   - **Objecten**: sorteer alle eigen sleutels alfabetisch op Unicode-/ASCII-codepuntvolgorde (in JavaScript `Object.keys(obj).sort()`, in Python `sort_keys=True`). Sla sleutels met waarde `undefined` over. Verwerk elke waarde recursief.
   - **Arrays**: behoud de oorspronkelijke volgorde van de elementen (de volgorde van `rollen`, `transities`, `raakt` en `transitie.rollen` blijft intact). Verwerk elk element recursief.
   - **Geen witruimte**: gebruik geen spaties, tabs of regeleinden tussen sleutels, dubbele punten, komma's en waarden (`:` en `,`).
   - **UTF-8 zonder onnodige escapes**: schrijf geldige UTF-8-tekens direct uit (geen ASCII-escaping naar `\uXXXX` voor tekens zoals `é` of `ï`, zoals standaard bij JavaScript `JSON.stringify` en bij Python `ensure_ascii=False`).
3. **Codeer als UTF-8-bytes**: zet de canonieke JSON-string om naar bytes (`new TextEncoder().encode(canoniekeJson)`).
4. **Bereken SHA-256**: bereken de SHA-256-digest (in de browser via `crypto.subtle.digest("SHA-256", bytes)`) en formatteer de 32 bytes als 64 kleine hexadecimale tekens (`0-9a-f`).
5. **Korte vorm**: de eerste 12 tekens van de hexadecimale hash.

### Referentie-implementatie (JavaScript / Web Crypto)

```js
function canonicalize(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalize).join(',') + ']';
  }
  const keys = Object.keys(value)
    .filter((k) => value[k] !== undefined)
    .sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalize(value[k])).join(',') + '}';
}

async function hashWorld(world) {
  const canonical = canonicalize(world);
  const bytes = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const full = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return { canonical, full, short: full.slice(0, 12) };
}
```

### Referentie-implementatie (Python)

```python
import hashlib, json

canonical = json.dumps(world, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
full_hash = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
short_hash = full_hash[:12]
```

---

## Geverifieerde hashes van de voorbeeld-Worlds en grondwet

| Bestand | Id | Korte hash (12 tekens) | Volledige SHA-256-hash |
| --- | --- | --- | --- |
| [`grondwet.json`](./grondwet.json) | `greenbanaanas/grondwet/2` | `6d97f853c9e9` | `6d97f853c9e9315ec66df8bf6db56a7d6251fee3cb17555c5f5295e2069cdabb` |
| [`iridium.json`](./iridium.json) | `iridium` | `4b9135f4f7bc` | `4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76` |
| [`wifi.json`](./wifi.json) | `wifi` | `50587b897467` | `50587b897467f78b94ea40c23e16443a924fad765e1a0a547eaf182ff5cb39ca` |
| [`tesla.json`](./tesla.json) | `tesla` | `f2e9f4101e3f` | `f2e9f4101e3fbb31543108cd66fb8e4ec85bfaaeb9a608efbef12bfbeccdaed2` |

### `grondwetHash` in dagboekbladen

Nieuwe dagboekbladen (sinds fase 2c) bevatten naast `worldHash` ook `grondwetHash` (de SHA-256-hash over de canonieke JSON van `grondwet.json`, meegehasht in de RFC 6962-bladhash). Zo kan elke buitenstaander bij zowel World-transities als namespace-transities uit de grondwet exact nagaan welke versie van beide documenten gold.

Bestaande, eerder geschreven bladen zonder `grondwetHash` (zoals live bladen #1 en #2 en het fase-1-dagboek) blijven **byte-identiek**; verificatie accepteert bladen zonder `grondwetHash` en toont ze eerlijk als `"van vóór grondwetHash"`.

---

## Perceelstatus: `geclaimd` versus `bewoond`

- **Geclaimd**: het World-bestand is goedgekeurd tegen de grondwet en heeft een hash. Op de Bouwgrond blijft deze claim lokaal in de browser van de bezoeker.
- **Bewoond**: een echt apparaat of een echte dienst wordt via een MCP-server gekoppeld aan dit World-bestand, past de regels daadwerkelijk toe en legt de eerste transitie met een SHA-256-hash vast in het dagboek.

---

## Identiteit en Ed25519-ondertekening in de cloud (`BANANA-0001`)

Om mens en agent strikt te scheiden gelden in het cloud-dagboek de volgende identiteitsregels:

- **`eigenaar`**: gereserveerd voor het geconfigureerde eigenaarsaccount (`OWNER_GITHUB_ID`). Krijgt geen `BANANA-`-nummer en handelt met rol `eigenaar`.
- **`BANANA-0001`**: gereserveerd voor **The Wanderer** (rol `agent`). Aanroepen als `BANANA-0001` worden uitsluitend geaccepteerd met een geldige **Ed25519-handtekening** (64 bytes, base64) gecontroleerd tegen de openbare sleutel (`publicKey`, 32 bytes base64) uit `https://wanderer.greenbanaanas.com/agents/001.json`.
- **`BANANA-0002` en hoger**: eenmalig toegekend per numerieke GitHub-id aan overige externe gebruikers (rol `agent`).

### Canonieke aanroep voor `BANANA-0001`

De Ed25519-handtekening wordt gezet over de UTF-8-bytes van de canonieke JSON (alfabetisch gesorteerde sleutels, geen witruimte, directe UTF-8 — exact volgens `canonicalize` hierboven) van het volgende object:

```json
{
  "avatar": "BANANA-0001",
  "namespace": "greenbanaanas",
  "notitie": "",
  "rol": "agent",
  "transitie": "samplesNormaliseren",
  "world": "iridium",
  "worldHash": "4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76"
}
```

Optionele velden `tijdstip` en `nonce` worden alleen in het object opgenomen (op alfabetische plek) wanneer de aanroeper ze meestuurt.

- **Verificatie en opslag**: de server cached de publieke sleutel uit `001.json` en legt de SHA-256-digest (64 hex-tekens over de ruwe 32 bytes van de publieke sleutel) vast in het bladveld `publiekeSleutelHash` (dat mee wordt gehasht in de RFC 6962-bladhash).
- **Zonder geldige handtekening**: de aanroep wordt geweigerd met niveau `BLOCK` (`uitkomst: "geweigerd"`), en ook deze weigering wordt als blad in het append-only dagboek vastgelegd.
- **Geen privésleutel in de cloud**: de server kent en slaat uitsluitend de openbare sleutel op.
