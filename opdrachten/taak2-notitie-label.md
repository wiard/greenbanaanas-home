# Taak 2: Notitie-label

## Doel

Een `dagboekNotitie` is een echte handeling, geen proef. Zorg dat nieuwe notitiebladen een eigen label dragen (`"modus": "notitie"` of `"modus": "echt"`), en dat bestaande bladen onveranderd blijven.

## Achtergrond

- Bladen #1 en #2 van iridium zijn proefbladen (`"modus": "proef"`).
- Een `dagboekNotitie` via `/mcp` is geen proef maar een echte handeling van de eigenaar.
- De server moet nieuwe notitiebladen onderscheiden van proefbladen.

## Wat te doen

1. In `cloud/src/studio-do.js`: als de transitie `dagboekNotitie` is, zet `modus` op `"notitie"` (of `"echt"` als dat beter past bij de bestaande code). Proefaanroepen (`proefAanroep: true`) blijven `"modus": "proef"`.
2. In `site/studio.html`: toon het juiste label in de UI. `proef` = "proef", `notitie` = "notitie" of "echt".
3. Schrijf of breid tests uit in `cloud/test/cloud.test.js`:
   - Een nieuwe notitie krijgt `"modus": "notitie"` (of `"echt"`).
   - Blad #2 van het live iridium-dagboek is byte-identiek (hash `940bf2482fea...`).
4. Draai `cd mcp && npm test` en `cd cloud && npm test` — alles moet slagen.

## Wat wel mag

- Bestanden in `cloud/src/`, `cloud/test/`, `site/studio.html` wijzigen.

## Wat niet mag

- Bestaande bladen wijzigen (hashes moeten gelijk blijven).
- World-bestanden of `grondwet.json` wijzigen.
- Deployen.
- Privésleutels zoeken, openen of noemen.

## Klaar als

- Tests bewijzen: nieuwe notitie heeft het nieuwe label.
- Blad #2 van iridium is byte-identiek (geen hashwijziging).
- Alle bestaande tests slagen.

## Oplevering

- Commit op je eigen branch (`codex/taak2-notitie-label`).
- Niet pushen.
- Schrijf je verslag in `verslagen/taak2-notitie-label.md`.
