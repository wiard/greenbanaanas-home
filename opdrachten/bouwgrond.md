# Opdracht: De Bouwgrond

Bouw "De Bouwgrond", een pagina op greenbanaanas.com waar bezoekers hun eigen World ontwerpen, laten keuren aan de grondwet en als perceel claimen. Leg daarbij het formaat van een World-bestand vast, met een echt voorbeeld voor de World iridium.

Lees eerst `AGENTS.md` in de root van deze repo; die regels gelden ook hier.

## Context

- Greenbanaanas is een namespace op PACT, opgezet als een land in de agentenwereld. Ontologie: Namespace = het land (greenbanaanas); World = een gebouw met een eigen huisreglement; Avatar = een bewoner met een paspoort op een Bitcoin-sat; Transitie = een handeling van een avatar, vastgelegd als blad met een SHA-256-hash.
- Notatie van een aanroep: `greenbanaanas::BANANA-0001.<worldId>.<transitie>()`
- Rollen horen bij de World, niet bij de avatar. Rechten reizen niet mee, geschiedenis wel.
- Een World telt pas als "bewoond" als een echt apparaat of een echte dienst de regels volgt. Op deze pagina claim je alleen een perceel; dat is de toestand "geclaimd".
- Er bestaan al: de homepage (`site/index.html`), het Veldspel (`site/play.html`). Een andere AI maakt `site/land.html`. Raak die bestanden niet aan, behalve één link in `index.html` (zie onder), en alleen als `git status` laat zien dat `index.html` niet meer openstaat bij een andere agent.

## Te maken

1. `site/bouw.html`: de pagina, één zelfstandig HTML-bestand, Nederlands.
2. `site/worlds/schema.md`: beschrijving van het World-bestand (formaat, velden, keuringsregels, hoe de hash wordt berekend).
3. `site/worlds/grondwet.json`: de grondwet als machineleesbaar bestand.
4. `site/worlds/iridium.json`: een echt World-bestand voor de World iridium (zie Voorbeeld).
5. `site/worlds/wifi.json` en `site/worlds/tesla.json`: twee voorbeelden om mee te beginnen.
6. In `site/index.html`: onder The Wanderer één link "Bouw een World" naar `/bouw.html`, naast de bestaande links. Verder niets veranderen.

Niet committen en niet pushen. Lever een lijst van alle gemaakte en gewijzigde bestanden en werk `HANDOFF.md` bij.

## Het World-bestand (JSON)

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
  "rollen": [ { "id": "eigenaar", "omschrijving": "..." } ],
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

- `id`: kleine letters en cijfers, geen spaties, uniek in de namespace.
- `district`: thuis, onderweg, studio, marktplein, archief of bouwgrond.
- transitie-`id`: camelCase, wordt `.importeren()`.
- `niveau`: ALLOW, ASK of BLOCK.
- `rollen` in een transitie: moeten bestaan in de lijst `rollen`.
- `raakt`: uit lezen, apparaat, anderen, geld, geheim, veiligheid.

## De grondwet

Finale regels die elke World erft; een World mag ze aanscherpen, nooit versoepelen:

1. raakt `geld` → niveau moet BLOCK zijn (een agent beweegt nooit zelf geld).
2. raakt `geheim` → BLOCK (een agent krijgt nooit een wachtwoord of sleutel).
3. raakt `anderen` → minstens ASK.
4. raakt `veiligheid` → BLOCK.
5. ASK en BLOCK hebben een `reden`.
6. Elke rol in een transitie bestaat in `rollen`; elke World heeft minstens één transitie.
7. Een World-bestand bevat geen velden die de grondwet uitschakelen.

De keuring geeft per regel: geslaagd, of een fout met de transitie erbij en een voorstel om het te herstellen.

## De hash

- Canonieke JSON: sleutels alfabetisch gesorteerd, geen witruimte, UTF-8. Beschrijf dit exact in `schema.md`.
- SHA-256 via Web Crypto (`crypto.subtle`). Toon de volledige hash en een korte vorm (eerste 12 tekens).
- Dezelfde World geeft altijd dezelfde hash. Test dat met `iridium.json` en zet de hash in `schema.md`.

## De pagina bouw.html, in deze volgorde

1. Kop "Bouwgrond" met één zin: hier ontwerp je een gebouw in Greenbanaanas en claim je een perceel.
2. Kies een start: leeg, of een voorbeeld (iridium, wifi, tesla), geladen uit `site/worlds/`.
3. De bouwtafel: links het formulier, rechts live het "huisreglement".
   - naam, id, district, beschrijving;
   - rollen toevoegen en verwijderen;
   - transities toevoegen, verwijderen en omhoog/omlaag zetten; per transitie label, id, niveau (drie knoppen ALLOW/ASK/BLOCK), rollen, `raakt` als aanvinkbare labels, en reden;
   - bij elke transitie de volledige aanroep, bijvoorbeeld `greenbanaanas::BANANA-0001.iridium.importeren()`.
4. Keuring aan de grondwet, live bij elke wijziging: groen voor geslaagd, rood met uitleg en een knop "herstel" die het niveau zelf goed zet.
5. Het perceel: een kleine kaart van de zes districten met het nieuwe perceel in het gekozen district, omlijnd als "geclaimd". De knop "Claim perceel" is alleen actief als de keuring slaagt; daarna verschijnen de hash, een korte claimtekst en de tijd.
6. Uitvoer: "Kopieer World-bestand" (JSON) en "Kopieer claim", via het klembord, met een terugval als dat niet mag. Geen downloads die de pagina zelf start.
7. Uitleg onderaan, kort: wat ALLOW, ASK en BLOCK betekenen, waarom regels bij de World horen en niet bij de agent, en wat er nodig is om van "geclaimd" naar "bewoond" te gaan (een koppeling aan een echt apparaat via een MCP-server). Links naar `/play.html` en `/land.html`.

Bewaar het werk van de bezoeker in localStorage (met try/catch), zodat herladen niets wist. Een knop "Opnieuw beginnen".

## Voorbeeld

**iridium.json** (een echte World; deze stappen gebeuren in de praktijk al):

- Rollen: eigenaar (bezit de synthesizer), agent (bereidt bestanden voor).
- Transities:
  - `samplesNormaliseren`: ALLOW, raakt lezen, rollen agent en eigenaar.
  - `sjabloonExporteren`: ALLOW, raakt apparaat, rol eigenaar.
  - `importmapMaken`: ALLOW, raakt lezen, rollen agent en eigenaar.
  - `importeren`: ASK, raakt apparaat, rol eigenaar, reden "schrijft klanken op de synthesizer; de eigenaar kiest het startnummer".
  - `importerenMetOverschrijven`: BLOCK, raakt apparaat, reden "Overwrite aan wist bestaande klanken en kan niet ongedaan worden".
  - `testen`: ALLOW, raakt apparaat, rol eigenaar.

**wifi.json**: `meten` (ALLOW), `kanaalWijzigen` (ASK: iedereen even offline), `firmwareUpdaten` (ASK), `fabrieksreset` (BLOCK: raakt anderen; alle apparaten verliezen verbinding).

**tesla.json**: `statusLezen` (ALLOW), `verwarmen` (ASK: verbruikt accu), `ladenHerstarten` (ASK), `ontgrendelen` (BLOCK, raakt veiligheid), `laatRijden` (BLOCK, raakt veiligheid).

## Stijl

Zie `AGENTS.md`. ALLOW groen, ASK amber, BLOCK rood. Sci-fi sfeer met neon-raster en sterren, rustig genoeg om te kunnen werken.

## Eisen

- Lage drempel: een bezoeker zonder technische kennis kan binnen vijf minuten een World bouwen en claimen. JSON en hashes staan in uitklapbare details.
- Werkt goed op een telefoon. Toegankelijk: echte formulierlabels, volledig te bedienen met het toetsenbord, voldoende contrast, geen animatie bij `prefers-reduced-motion`.
- Verzin geen cijfers, partners of klanten. Een geclaimd perceel bestaat alleen in de browser van de bezoeker; zeg dat eerlijk op de pagina.
- Test voordat je oplevert: de drie voorbeelden laden zonder fouten, de keuring vangt elke grondwetregel af (maak voor elke regel een foute World en laat zien dat die wordt geweigerd), en de hash van `iridium.json` is bij elke berekening dezelfde.
