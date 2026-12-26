# Taak 3: Tekenhulpmiddel

## Doel

Maak `wanderer/teken.js`, een Node CLI-hulpmiddel (geen externe npm-pakketten) waarmee The Wanderer (BANANA-0001) een MCP-aanroep kan ondertekenen met Ed25519.

## Wat het hulpmiddel moet doen

```
node wanderer/teken.js --sleutel <pad> --world <id> --transitie <id> [--notitie "..."] [--rol agent]
```

1. **Lees de privésleutel** alleen uit het opgegeven pad. Ondersteun PEM-formaat of het formaat dat past bij de publieke sleutel in `https://wanderer.greenbanaanas.com/agents/001.json` (een ruwe 32-byte Ed25519-sleutel, mogelijk base64).
2. **Weiger** als het bestand groepsleesbaar of wereldleesbaar is (Unix: controleer mode bits). Geef een duidelijke waarschuwing met `chmod 600`.
3. **Haal `worldHash`** uit `site/worlds/<world>.json` (bijv. `iridium` → `site/worlds/iridium.json`).
4. **Maak een vers ISO-tijdstip** (UTC, `new Date().toISOString()`) en een willekeurige nonce (bijv. 16 hex bytes).
5. **Bouw de canonieke aanroep** met `maakCanoniekeAanroep` uit `core/crypto.js` — importeer de functie, bouw hem niet na. Namespace is altijd `greenbanaanas`, avatar is `BANANA-0001`.
6. **Teken met Ed25519** (Node `crypto` module) en druk af:
   - De argumenten voor de MCP-tool als JSON: `avatar`, `rol`, `notitie`, `tijdstip`, `nonce`, `handtekening` (base64).
   - De SHA-256-vingerafdruk van de publieke sleutel (hex, 12 tekens) ter controle.
7. **Druk de privésleutel nooit af** en schrijf niets naar bestanden.
8. **`--help`** toont een korte uitleg.

## Tests

Maak `wanderer/teken.test.js` (of voeg toe aan bestaande tests):
- Genereer in de test een wegwerpsleutelpaar.
- Schrijf de privésleutel naar een tijdelijk bestand met mode 0600.
- Roep `teken.js` aan en controleer:
  - Uitvoer bevat geen sleutelmateriaal.
  - `handtekening` is 64 bytes (88 base64-tekens incl. padding).
  - `hashPubliekeSleutel` uit `core/crypto.js` van de gegenereerde publieke sleutel komt overeen met de afgedrukte vingerafdruk.
  - De handtekening is verifieerbaar met de publieke sleutel en de canonieke aanroep.
- Test dat het hulpmiddel weigert als het sleutelbestand groepsleesbaar is (mode 0640).

## Wat wel mag

- Nieuwe map `wanderer/` aanmaken.
- `core/crypto.js` en `site/worlds/*.json` lezen (niet wijzigen).
- Node's ingebouwde `crypto`, `fs`, `path` gebruiken.

## Wat niet mag

- Externe npm-pakketten toevoegen.
- De privésleutel van The Wanderer zoeken, openen of noemen (ook niet in comments).
- Tests met echte sleutels — alleen wegwerpsleutels.
- World-bestanden of `grondwet.json` wijzigen.

## Klaar als

- `node wanderer/teken.js --help` werkt.
- Eenheidstests met wegwerpsleutel slagen.
- Uitvoer bevat geen sleutelmateriaal.

## Oplevering

- Commit op je eigen branch (`codex/taak3-tekenhulpmiddel`).
- Niet pushen.
- Schrijf je verslag in `verslagen/taak3-tekenhulpmiddel.md`.
