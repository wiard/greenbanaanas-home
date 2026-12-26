# Plan fase 3: één poortwachter voor alle Worlds

*Plan, versie 1 (26 december 2026). Uitgevoerd door de harnas volgens CLAUDE.md. Status per taak houdt de dirigent hieronder bij.*

## Doel

Nu bedient de server op mcp.greenbanaanas.com één World: iridium (`cloud/src/world.js` laadt alleen iridium.json; de Durable Object heet naar `WORLD.id`). Aan het eind van fase 3 bedient dezelfde server elke World in `site/worlds/` (iridium, wifi, tesla, bitmap), met per World een eigen dagboek, allemaal in proefmodus en allemaal narekenbaar per blad.

## Vaste eisen voor elke taak

- Blad #1 en #2 van iridium blijven byte-identiek; de root van iridium blijft `4f48df02579f754ca58755f3f053a0471b8585bfbf7c31d2f1de14163b128640` tot er nieuwe bladen bij komen.
- De World-hashes blijven gelijk: iridium 4b9135f4f7bc, wifi 50587b897467, tesla f2e9f4101e3f, bitmap 12f7577249a7. De grondwet blijft 6d97f853c9e9.
- Bestaande adressen blijven werken: `https://mcp.greenbanaanas.com/mcp` (de connector van de eigenaar), `/dagboek/iridium.json`, `/goedkeuren`.
- Alle tests in `mcp/` en `cloud/` slagen na elke taak.
- Alles blijft proefmodus: geen echt apparaat, geen Bitcoin-transacties, geen geld.

## Beslismomenten voor de eigenaar (ASK)

| # | Wanneer | Vraag | Voorstel van de dirigent |
|---|---|---|---|
| B1 | Vóór taak 2 | Eén MCP-adres met de tools van alle Worlds (`iridium.x`, `wifi.y`, …), of een adres per World (`/mcp/wifi`)? | Eén adres; de toolnamen beginnen al met de World. |
| B2 | Vóór taak 6 | Deploy naar Cloudflare. | Alleen de eigenaar, na `npx wrangler login`. |

Bij een beslismoment stopt de dirigent, schrijft de vraag en zijn voorstel in HANDOFF.md, en werkt intussen door aan taken die er niet van afhangen.

## Taken

| # | Taak | Bouwer | Beoordelaar | Hangt af van | Klaar als |
|---|---|---|---|---|---|
| 1 | Merkle-bewijs per blad (`opdrachten/bewijs-per-blad.md`) | Codex | agy | | tests voor n = 1 t/m 17 slagen; bewijs voor blad #1 en #2 klopt tegen root 4f48df02579f; knop op studio.html werkt |
| 2 | World-lader: `cloud/src/world.js` laadt alle JSON-bestanden in `site/worlds/` (behalve grondwet.json), keurt elk tegen de grondwet en maakt per World de tools | Codex | agy | B1 | toollijst van iridium is identiek aan nu; wifi, tesla en bitmap verschijnen met juiste namen, niveaus en rollen; een World die de grondwet niet haalt, wordt geweigerd met duidelijke fout |
| 3 | Eén dagboek per World: een Durable Object per `world.id`, `/dagboek/<world>.json` en `/dagboek/<world>/verankeringen.json` | Codex | agy | 2 | iridium-dagboek byte-identiek; nieuwe Worlds beginnen met 0 bladen en lege root e3b0c442…; cron verankert per World |
| 4 | Proefaanroepen voor wifi, tesla en bitmap: elke ALLOW-transitie geeft een proefuitvoering en een blad; BLOCK-transities geven BLOCK en een blad; ASK gaat naar de wachtrij van `/goedkeuren` met de World erbij | Codex | agy | 3 | test per World: één ALLOW, één BLOCK, één ASK (waar aanwezig) met juiste bladen; bitmap-controles melden eerlijk "proef: geen Bitcoin-gegevens geraadpleegd" |
| 5 | Pagina's: studio.html krijgt een keuze per World met live dagboek, Verifieer zelf en Bewijs per blad; worlds/index.html linkt per World naar zijn live dagboek; uitleg.html en en.html beschrijven fase 3 | agy | Codex | 3 | headless Chrome 1280/390: geen fouten; per World laadt het dagboek of een eerlijke melding |
| 6 | Deploy en live controle | **eigenaar** | dirigent | 1 t/m 5, B2 | 401 op /mcp; tools/list toont vier Worlds; `/dagboek/iridium.json` root 4f48df02579f; drie nieuwe dagboeken leeg |
| 7 | Eerste bladen in wifi, tesla en bitmap via de connector, en fase 3 op "Gehaald" | eigenaar + dirigent | | 6 | elk dagboek heeft minstens één blad; roots narekenbaar; HANDOFF en pagina's bijgewerkt |

## Status

| # | Status | Branch | Opmerking |
|---|---|---|---|
| 1 | **gehaald** | main | `a82179c` – mcp 13/13, cloud 9/9, bewijs blad #1/#2 geldig |
| 2 | **gehaald** | main | `b665de2` – 4 Worlds, 26 tools, cloud 11/11, mcp 13/13 |
| 3 | **gehaald** | main | `3e1327a` – per-World dagboek, cloud 16/16, mcp 13/13 |
| 4 | **gehaald** | main | `1710d4d` – World-rollen, proefomschrijvingen, cloud 17/17, mcp 13/13 |
| 5 | **gehaald** | main | `7ffe3da` – World-keuze, live dagboek, fase-3 uitleg |
| 6 | **gehaald** | main | Live: 401 op /mcp, iridium 2 bladen root `4f48df02579f`, wifi/tesla/bitmap 0 bladen |
| 7 | **gehaald** | main | wifi 1 blad `feded970b6d1`, tesla 1 blad `412b9a8c3fa6`, bitmap 2 bladen `65ac1a96bad9` |

## Fase 3 — Gehaald

Alle zeven taken voltooid op 26 december 2026. Vier Worlds draaien live op mcp.greenbanaanas.com met eigen dagboek, RFC 6962 Merkle-bewijzen en grondwet versie 2.

### Beslissingen

| # | Beslissing |
|---|---|
| B1 | **Één MCP-adres** voor alle Worlds (toolnamen beginnen al met de World) |

## Spelregels voor deze fase

- Eén taak per bouwer tegelijk, elk in een eigen worktree. Taken zonder onderlinge afhankelijkheid mogen tegelijk.
- Na twee afgekeurde pogingen op dezelfde taak stopt de dirigent met die taak, schrijft in HANDOFF.md wat er misgaat en gaat verder met een andere taak.
- De dirigent schrijft voor elke taak eerst `opdrachten/fase3-<nr>-<naam>.md` volgens het patroon van `opdrachten/bewijs-per-blad.md`.
- Wat niet in dit plan staat, doet het team niet. Nieuwe ideeën gaan als voorstel naar HANDOFF.md.
