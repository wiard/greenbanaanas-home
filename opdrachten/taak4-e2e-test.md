# Taak 4: Eind-tot-eind-test met wegwerpsleutel

## Doel

Maak een E2E-test in `cloud/test/cloud.test.js` die:
1. Een wegwerpsleutel genereert
2. De server laat geloven dat die in 001.json staat
3. Met `wanderer/teken.js` een aanroep tekent
4. Die door de Durable Object laat verwerken

Voeg ook nonce-hergebruik en tijdstip-controles toe aan de server.

## Wat te doen

### 1. E2E-test met teken.js

Voeg een test toe die:
- Een wegwerp Ed25519-sleutelpaar genereert
- De privésleutel schrijft naar een tijdelijk bestand (mode 0600)
- `wanderer/teken.js` aanroept met die sleutel
- De server stubt met de bijbehorende publieke sleutel in 001.json
- De getekende aanroep door de Durable Object laat verwerken
- Controleert: geldige handtekening geeft ALLOW met `publiekeSleutelHash` in het blad

### 2. Nonce en tijdstip controles in de server

In `cloud/src/studio-do.js`:
- Controleer dat `tijdstip` binnen een venster van 10 minuten ligt (niet ouder dan 10 minuten, niet meer dan 1 minuut in de toekomst)
- Controleer dat `nonce` niet hergebruikt wordt (sla op in SQLite per World, verwijder oude nonces na 24 uur)
- Bij fout: BLOCK met duidelijke reden

### 3. Tests voor afwijzing

Voeg tests toe die bewijzen:
- Gewijzigde notitie (na tekening) geeft BLOCK
- Verkeerde world geeft BLOCK
- Oud tijdstip (> 10 min) geeft BLOCK
- Hergebruikte nonce geeft BLOCK

## Wat wel mag

- `cloud/src/studio-do.js` wijzigen
- `cloud/test/cloud.test.js` wijzigen
- Tijdelijke bestanden in /tmp gebruiken (opruimen na test)
- `wanderer/teken.js` importeren of aanroepen

## Wat niet mag

- De privésleutel van The Wanderer zoeken, openen of noemen
- Tests met echte sleutels — alleen wegwerpsleutels
- World-bestanden of `grondwet.json` wijzigen
- Bestaande bladen wijzigen

## Klaar als

- Alle nieuwe tests slagen
- Alle bestaande tests slagen (mcp 13/13, cloud ≥17)
- E2E-test met teken.js is aanwezig

## Oplevering

- Commit op je eigen branch (`codex/taak4-e2e-test`).
- Niet pushen.
- Schrijf je verslag in `verslagen/taak4-e2e-test.md`.
