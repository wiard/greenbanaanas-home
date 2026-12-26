# Taak 5: Handleiding voor de eigenaar

## Doel

Schrijf `wanderer/LEESMIJ.md` en voeg korte uitleg toe aan `site/uitleg.html` en `site/studio.html` over ondertekende bladen.

## Wat te doen

### 1. wanderer/LEESMIJ.md

Schrijf een handleiding in gewone, heldere taal met:

1. **Waar de sleutel hoort te staan:**
   - Buiten de repo (bijvoorbeeld `~/.greenbanaanas/wanderer.pem`)
   - Bestandsrechten `chmod 600` verplicht
   - Nooit delen, nooit committen

2. **Het exacte commando voor de eerste handeling:**
   - Voorstel: `iridium.samplesNormaliseren` met notitie "Eerste handeling van The Wanderer zelf"
   - Voorbeeld: `node wanderer/teken.js --sleutel ~/.greenbanaanas/wanderer.pem --world iridium --transitie samplesNormaliseren --notitie "Eerste handeling van The Wanderer zelf"`

3. **Hoe de uitvoer aan Claude in claude.ai wordt gegeven:**
   - Open claude.ai met de Google Drive en Greenbanaanas MCP connector
   - Plak de JSON-uitvoer (argumenten) als instructie
   - Claude voert de aanroep uit via de MCP connector

4. **Wat er in het dagboek verschijnt:**
   - Een nieuw blad met niveau `ALLOW`
   - `publiekeSleutelHash` die overeenkomt met de sleutel in 001.json
   - Verificeerbaar via studio.html

5. **Wat te doen als de handtekening wordt geweigerd:**
   - Controleer of de World-id klopt
   - Controleer of het tijdstip vers is (niet ouder dan 10 minuten)
   - Controleer of de nonce nieuw is (niet eerder gebruikt)
   - Controleer of de sleutel overeenkomt met 001.json

### 2. site/uitleg.html

Voeg een korte sectie toe (onder of naast bestaande uitleg) over ondertekende bladen:
- Wat zijn ondertekende bladen?
- Hoe herken je ze? (publiekeSleutelHash in het blad)
- Waar kun je de publieke sleutel vinden?

### 3. site/studio.html

Voeg een korte visuele indicator toe voor ondertekende bladen:
- Toon `publiekeSleutelHash` als die aanwezig is (eerste 12 tekens is genoeg)
- Zorg dat het duidelijk is dat dit blad cryptografisch ondertekend is

## Wat wel mag

- `wanderer/LEESMIJ.md` aanmaken
- `site/uitleg.html` wijzigen
- `site/studio.html` wijzigen

## Wat niet mag

- Sleutelmateriaal (privésleutels, echte publieke sleutels) in de handleiding zetten
- De privésleutel van The Wanderer zoeken, openen of noemen
- World-bestanden of `grondwet.json` wijzigen
- Cloudbestanden wijzigen (geen cloud/src of cloud/test)

## Klaar als

- `wanderer/LEESMIJ.md` bestaat en bevat alle vijf punten
- Handleiding bevat geen sleutelmateriaal
- Headless Chrome toont site/uitleg.html en site/studio.html zonder fouten
- Ondertekende bladen tonen `publiekeSleutelHash` op studio.html

## Oplevering

- Commit op je eigen branch (`agy/taak5-handleiding`).
- Niet pushen.
- Schrijf je verslag in `verslagen/taak5-handleiding.md`.
