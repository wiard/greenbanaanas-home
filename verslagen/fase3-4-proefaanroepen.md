# Fase 3, taak 4 — Proefaanroepen

## Opgeleverd

Alle vier Worlds verwerken hun eigen ALLOW-, ASK- en BLOCK-transities in proefmodus en schrijven naar hun eigen dagboek. De generieke afhandeling en opslag per World bestonden al uit taak 3 en zijn behouden.

De MCP-handler ontleent de toegestane rolparameter aan `world.rollen`. Een geauthenticeerde eigenaar krijgt standaard de menselijke World-rol: eigenaar bij iridium/bitmap, beheerder bij wifi, bestuurder bij tesla. De eigenaar kan bewust als agent testen. Agents blijven agent, ook als zij de menselijke rol aanvragen. The Wanderer blijft agent; namespace-transities houden hun afzonderlijke grondwetrollen.

Alle gevraagde wifi-, tesla- en bitmap-transities hebben een eigen proefomschrijving. BLOCK-antwoorden en hun bladen bevatten ook deze omschrijving. Bitmap meldt expliciet “proef: geen Bitcoin-gegevens geraadpleegd”. Er worden geen apparaten gewijzigd, Bitcoin-API’s gebruikt of echte meetresultaten verzonnen.

Dit maakt voor de operator duidelijk wat slechts een proef is, welke World het verzoek vastlegt en welke acties op menselijke goedkeuring wachten.

## Verificatie

- `npm ci --prefix cloud` en `npm ci --prefix mcp` installeren de vastgelegde afhankelijkheden.
- `npm test --prefix cloud`: **17/17 geslaagd** (lokale workerd-runtime buiten de sandbox).
- `npm test --prefix mcp`: **13/13 geslaagd**.
- Nieuwe MCP-test doorloopt alle World-transities: ALLOW slaagt bij bevoegde rol, BLOCK weigert met blad, ASK wacht met blad en verzoek in de eigen wachtrij. De publieke `/dagboek/<world>.json`-route wordt na iedere aanroep gecontroleerd.
- Test controleert World-specifieke rolschema’s, standaardrollen van de eigenaar, expliciet testen als agent en geweigerde rolverhoging door agents.
- Alle bitmap-transities worden gecontroleerd op de eerlijke proefmelding, zowel in antwoord als dagboekblad.
- Bestaande regressietests bevestigen byte-identieke iridium-bladen #1/#2 met root `4f48df02579f` en ongewijzigde World-hashes: iridium `4b9135f4f7bc`, wifi `50587b897467`, tesla `f2e9f4101e3f`, bitmap `12f7577249a7`.
- `git diff --check`: geslaagd. Geen sitepagina’s gewijzigd; browsercontrole niet van toepassing.

## Begrenzing en vervolg

De optionele World-keuze op `/goedkeuren` is conform de opdracht doorgeschoven naar taak 5. Wifi- en Tesla-ASK-verzoeken staan wel in hun eigen wachtrij, maar de bestaande goedkeurpagina kiest nog iridium. Geen deploy of push uitgevoerd. Bestaande limiet- en identiteitsweigeringen behouden hun bestaande gedrag.

`npm ci` meldde bestaande afhankelijkheidskwetsbaarheden (cloud: 9, MCP: 1); geen afhankelijkheden of lockfiles aangepast binnen deze opdracht.

## Bestanden

Gewijzigd: `cloud/src/studio-do.js`, `cloud/src/mcp-handler.js`, `core/proef.js`, `cloud/test/cloud.test.js`, `HANDOFF.md`.

Nieuw: `verslagen/fase3-4-proefaanroepen.md`.

Branch: `codex/fase3-4-proefaanroepen`. Commitboodschap: `Voeg World-specifieke proefaanroepen en rollen toe`.
