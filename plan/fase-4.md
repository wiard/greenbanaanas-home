# Plan fase 4: The Wanderer handelt zelf

*Plan, versie 1 (26 december 2026). Uitgevoerd door de harnas volgens CLAUDE.md. De eigenaar is weg; het team werkt zelfstandig tot een beslismoment.*

## Doel

BANANA-0001 (The Wanderer) is gereserveerd maar heeft nog nooit gehandeld. De server accepteert een aanroep als BANANA-0001 alleen met een geldige Ed25519-handtekening, gecontroleerd tegen de publieke sleutel in https://wanderer.greenbanaanas.com/agents/001.json. Aan het eind van fase 4 bestaat er een lokaal, veilig hulpmiddel waarmee The Wanderer een aanroep tekent, is alles getest met wegwerpsleutels, en staat de eerste echte, ondertekende transitie van The Wanderer klaar om door de eigenaar te worden uitgevoerd. Daarnaast worden openstaande opruimpunten afgerond.

## Absolute regels voor deze fase (bovenop CLAUDE.md)

- **Geen enkele AI zoekt, opent, leest, kopieert of noemt de privésleutel van The Wanderer.** Niet zoeken in de thuismap, niet in andere repo's (ook niet in wiard/greenbanaanas), niet in ~/.ssh, ~/Library of waar dan ook. De eigenaar geeft later zelf het pad op aan het hulpmiddel.
- In code, tests, logs, verslagen en berichten komt nooit een echte privésleutel. Tests gebruiken uitsluitend wegwerpsleutels die in de test zelf worden gegenereerd.
- Geen deploy (wrangler is uitgelogd; dat is bewust). Wijzigingen aan cloud/ mogen, maar worden pas live bij beslismoment B2.
- Blad #1 en #2 van iridium en alle bestaande bladen in wifi, tesla en bitmap blijven byte-identiek. World-hashes (iridium 4b9135f4f7bc, wifi 50587b897467, tesla f2e9f4101e3f, bitmap 12f7577249a7) en grondwet (6d97f853c9e9) blijven gelijk.
- Nooit geld, nooit Bitcoin-transacties, nooit een echt apparaat.

## Beslismomenten voor de eigenaar (ASK)

| # | Wanneer | Wat |
|---|---|---|
| B1 | Na taak 5 | De eigenaar voert de eerste echte ondertekende aanroep uit: hij draait het tekenhulpmiddel met zijn eigen sleutelpad en geeft de uitvoer aan Claude in claude.ai, die de aanroep via de connector doet. |
| B2 | Na taak 2 en 6 | Deploy van cloud/ door de eigenaar (`npx wrangler login && npx wrangler deploy && npx wrangler logout`). |

## Taken

| # | Taak | Bouwer | Beoordelaar | Hangt af van | Klaar als |
|---|---|---|---|---|---|
| 0 | **Opruimen harnas:** werk in CLAUDE.md de secties "agy aanroepen" en "Codex aanroepen" bij met hoe je ze werkelijk aanroept (incl. tijdslimieten). Voortaan wordt elke beoordeling bewaard als `verslagen/<taak>-review.md`. | dirigent zelf | | | CLAUDE.md bijgewerkt; regel staat erin |
| 1 | **Verankering nakijken:** haal per World `https://mcp.greenbanaanas.com/dagboek/<world>/verankeringen.json` op en noteer in HANDOFF.md of de cron van vanochtend (04:00 UTC) de root van iridium heeft ingediend bij OpenTimestamps, met status. Is er niets ingediend: zoek in cloud/src/ots.js en de cron-code uit waarom, en beschrijf de oorzaak en een voorstel. Niets deployen. | dirigent zelf | | | bevinding en eventuele oorzaak staan in HANDOFF.md |
| 2 | **Notitie-label:** een `dagboekNotitie` is een echte handeling, geen proef. Laat nieuwe notitiebladen `"modus": "echt"` (of een passend eigen label zoals `"notitie"`) dragen; bestaande bladen blijven onveranderd. Toon het juiste label op studio.html. | Codex | agy | | tests bewijzen: nieuwe notitie heeft het nieuwe label, blad #2 van iridium is byte-identiek |
| 3 | **Tekenhulpmiddel** `wanderer/teken.js` (Node, geen externe pakketten): `node wanderer/teken.js --sleutel <pad> --world <id> --transitie <id> [--notitie "..."] [--rol agent]`. Het leest de privésleutel alleen uit het opgegeven pad (PEM of de vorm die past bij 001.json), haalt worldHash uit site/worlds/<world>.json, maakt een vers ISO-tijdstip en een willekeurige nonce, bouwt de canonieke aanroep met **exact** `maakCanoniekeAanroep` uit core/crypto.js (importeren, niet nabouwen), tekent met Ed25519 en drukt af: de argumenten voor de MCP-tool als JSON (`avatar`, `rol`, `notitie`, `tijdstip`, `nonce`, `handtekening`) plus de SHA-256 van de publieke sleutel ter controle. Het drukt de privésleutel nooit af en schrijft niets weg. Weigert als het bestand groepsleesbaar of wereldleesbaar is (waarschuwing met `chmod 600`). | Codex | agy | | eenheidstests met wegwerpsleutel; uitvoer bevat geen sleutelmateriaal; `--help` werkt |
| 4 | **Eind-tot-eind-test met wegwerpsleutel:** test in cloud/ die een wegwerpsleutel genereert, de server laat geloven dat die in 001.json staat (zoals de bestaande fase-2b-tests), met teken.js een aanroep tekent en die door de Durable Object laat verwerken: geldige handtekening geeft ALLOW met `publiekeSleutelHash` in het blad; gewijzigde notitie, verkeerde world, oud tijdstip of hergebruikte nonce geeft BLOCK met blad. Als de server nonce-hergebruik of verouderde tijdstippen nog niet weigert: voeg dat toe (tijdvenster bijvoorbeeld 10 minuten, nonce eenmalig per World), met tests. | Codex | agy | 3 | alle nieuwe tests slagen; bestaande tests slagen |
| 5 | **Handleiding voor de eigenaar:** `wanderer/LEESMIJ.md` in gewone taal: waar de sleutel hoort te staan (buiten de repo, `chmod 600`), het exacte commando voor de eerste handeling (voorstel: `iridium.samplesNormaliseren` met notitie "Eerste handeling van The Wanderer zelf"), hoe de uitvoer aan Claude in claude.ai wordt gegeven, wat er in het dagboek verschijnt, en wat te doen als de handtekening wordt geweigerd. Plus een korte sectie op uitleg.html en studio.html over ondertekende bladen. | agy | Codex | 3, 4 | headless Chrome zonder fouten; handleiding bevat geen sleutelmateriaal |
| 6 | **Afronden:** plan en HANDOFF.md bijwerken; in HANDOFF.md bovenaan een blok "Voor de eigenaar bij terugkomst" met precies wat hij moet doen voor B2 (deploy) en B1 (eerste ondertekende handeling), in die volgorde. | dirigent | | 0 t/m 5 | blok staat bovenaan HANDOFF.md |

## Status

| # | Status | Branch | Opmerking |
|---|---|---|---|
| 0 | klaar | main | CLAUDE.md bijgewerkt met agy/codex aanroep |
| 1 | klaar | main | iridium 1 verankering, in_afwachting |
| 2 | klaar | main | 4329882 gemerged, agy goedgekeurd |
| 3 | klaar | main | 943aec4 gemerged, agy goedgekeurd |
| 4 | klaar | main | 79cb52f gemerged, agy goedgekeurd |
| 5 | klaar | main | 7fed244 gemerged, Codex goedgekeurd |
| 6 | klaar | main | HANDOFF.md bijgewerkt met eigenaarinstructies |

## Spelregels

Zoals in fase 3: één taak per bouwer tegelijk in een eigen worktree; onafhankelijke taken (0, 1, 2, 3) mogen tegelijk; na twee afgekeurde pogingen stoppen met die taak en noteren; wat niet in dit plan staat, gebeurt niet. Bij twijfel over iets wat met sleutels te maken heeft: niet doen, noteren in HANDOFF.md.
