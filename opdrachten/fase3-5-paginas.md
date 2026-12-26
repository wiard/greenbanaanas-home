# Opdracht: Pagina's fase 3 (fase 3, taak 5)

## Doel

De site-pagina's bijwerken zodat alle vier Worlds zichtbaar zijn met hun live dagboek, en fase 3 wordt beschreven in de uitleg.

## Wat je mag wijzigen

- `site/studio.html` — World-keuze toevoegen
- `site/worlds/index.html` — links naar live dagboeken
- `site/uitleg.html` — fase 3 beschrijven (Nederlands)
- `site/en.html` — fase 3 beschrijven (Engels)
- Geen andere bestanden

## Wat je niet mag wijzigen

- Bestanden in `site/worlds/*.json`
- `cloud/` of `mcp/` of `core/`
- Geen JavaScript-logica in de pagina's herschrijven tenzij nodig voor de nieuwe functionaliteit

## Eisen

### 1. studio.html — World-keuze

Voeg een keuze toe waarmee de bezoeker een World selecteert. Per World:
- Live dagboek laden van `https://mcp.greenbanaanas.com/dagboek/<world>.json`
- "Verifieer zelf" knop (bestaande functionaliteit behouden)
- "Bewijs per blad" knop (bestaande functionaliteit behouden, werkt al voor iridium)

De standaard World is iridium. De andere Worlds (wifi, tesla, bitmap) zijn nieuw en beginnen met 0 bladen.

### 2. worlds/index.html — links naar live dagboeken

Voeg voor elke World een link naar zijn live dagboek toe:
- iridium → `/studio.html?world=iridium` (of gewoon `/studio.html`)
- wifi → `/studio.html?world=wifi`
- tesla → `/studio.html?world=tesla`
- bitmap → `/studio.html?world=bitmap`

### 3. uitleg.html — fase 3 beschrijven

Voeg een sectie toe die beschrijft:
- Fase 3: de MCP-server bedient nu vier Worlds
- Elk World heeft een eigen dagboek met RFC 6962 Merkle-bewijzen
- De grondwet (versie 2) bepaalt de spelregels voor alle Worlds

### 4. en.html — fase 3 beschrijven (Engels)

Dezelfde informatie als uitleg.html, maar in het Engels.

## Vaste eisen (uit het plan)

- World-hashes ongewijzigd (geen JSON-bestanden wijzigen)
- Bestaande functionaliteit blijft werken (Verifieer zelf, Bewijs per blad voor iridium)

## Klaar als

- [ ] studio.html toont een World-keuze (dropdown of tabs)
- [ ] Bij kiezen van wifi/tesla/bitmap laadt het bijbehorende dagboek (of meldt dat het leeg is)
- [ ] worlds/index.html linkt elke World naar zijn live dagboek
- [ ] uitleg.html beschrijft fase 3 in het Nederlands
- [ ] en.html beschrijft fase 3 in het Engels
- [ ] Headless Chrome (1280/390): geen console-fouten op studio.html

## Oplevering

- Commit op je branch, niet pushen
- Schrijf je verslag in `verslagen/fase3-5-paginas.md`
