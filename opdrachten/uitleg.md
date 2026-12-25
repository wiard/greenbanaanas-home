# Opdracht: Hoe het werkt (uitlegpagina)

Maak `site/uitleg.html`: één pagina die het hele proces van Greenbanaanas uitlegt, zodat iemand zonder technische kennis het echt snapt. Van het idee tot het controleerbare dagboek, aan de hand van één echt voorbeeld: de World iridium.

Lees eerst `AGENTS.md` en `HANDOFF.md`.

## Toestemming van de eigenaar voor deze opdracht

- Je werkt zelfstandig door zonder tussentijds om toestemming te vragen.
- **Uitzondering op AGENTS.md:** voor deze opdracht mag je zelf committen en pushen naar `main`, met duidelijke Nederlandse commit-boodschappen. Push pas als de pagina in een browser is gecontroleerd.
- Wat blijft gelden: geen geheimen, niets buiten deze repo wijzigen, geen force-push, geen geschiedenis herschrijven, geen bestaande pagina's verwijderen.
- Commit ook dit opdrachtbestand en `opdrachten/studio.md` als die nog niet in git staan.

## Bronnen: alleen wat echt bestaat

Haal elk feit uit de repo en verzin niets. Lees daarvoor:

- `site/index.html` (The Wanderer), `site/play.html` (Veldspel), `site/land.html` (de kaart), `site/bouw.html` (Bouwgrond), `site/worlds/` (schema, grondwet, iridium, wifi, tesla), `site/studio.html` en `site/dagboek/iridium.json` (het echte dagboek), `mcp/README.md` (de server).
- Gebruik de echte getallen uit die bestanden: het aantal bladen, de World-hash, de Merkle-root, de transities en hun niveaus. Haal ze bij voorkeur in de browser op uit `site/dagboek/iridium.json` en `site/worlds/iridium.json`, zodat de pagina klopt als het dagboek later groeit.
- Wat nog niet bestaat, heet een plan (fase 2 en verder).
- Geen persoonlijke gegevens. Spreek van "de eigenaar" of "een muzikant".

## Voor wie

Een nieuwsgierige bezoeker die nog nooit van MCP, hashes of PACT heeft gehoord. Na vijf minuten lezen moet die drie dingen kunnen navertellen:

1. Een AI-agent mag in Greenbanaanas alleen doen wat de regels van de plek toestaan, en die regels zitten niet in de AI maar in een server.
2. Sommige dingen moet een mens eerst goedkeuren, en sommige dingen mogen nooit.
3. Alles wordt vastgelegd op een manier die iedereen zelf kan controleren, zonder Greenbanaanas te hoeven vertrouwen.

## Opbouw van de pagina

**1. Opening.** Kop "Hoe het werkt", met één zin: woorden worden handelingen, maar alleen binnen regels die iedereen kan zien. Daaronder een korte alinea over het probleem: AI-agents gaan steeds meer echte dingen doen, en een slim brein kun je ompraten. Daarom horen de regels niet in het brein.

**2. Het verhaal van de Studio**, in zes stappen. Gebruik een stappenrij die je met knoppen of met scrollen doorloopt (één stap tegelijk in beeld, met vorige en volgende, ook met de pijltjestoetsen). Elke stap heeft een korte titel, twee of drie zinnen en een eenvoudige tekening (SVG, eigen ontwerp):

   1. **De wens.** Een muzikant wil dat een AI nieuwe samples op zijn synthesizer zet. Dat is handig, maar één verkeerd vinkje ("Overwrite") wist bestaande klanken voorgoed.
   2. **De regels.** Daarom krijgt die taak een World: iridium. Daarin staat per handeling wat mag: normaliseren en een importmap maken (ALLOW), importeren op het apparaat (ASK), importeren met overschrijven (BLOCK). Toon de echte transities uit `iridium.json`.
   3. **De poortwachter.** Een AI vraagt de MCP-server om een handeling. De server leest de regels en beslist. Het maakt niet uit welke AI het vraagt: het brein is vervangbaar, de regels niet.
   4. **De mens.** Bij ASK wacht de server. Alleen de eigenaar kan goedkeuren, buiten de AI om. Een AI kan zichzelf niet goedkeuren.
   5. **Het dagboek.** Elke handeling, ook een weigering, wordt een blad met een vingerafdruk (hash) die naar het vorige blad verwijst. Verander één letter en de keten breekt.
   6. **Controleren.** Het dagboek staat openbaar op `/studio.html`. Iedereen kan in zijn browser narekenen dat het klopt. Toon de echte Merkle-root.

**3. De stroom in één tekening.** Eén overzichtelijke SVG van links naar rechts: Agent → MCP-server (leest World + grondwet) → ALLOW / ASK (mens keurt goed) / BLOCK → Dagboek → Openbare controle. Met korte labels en een zin eronder.

**4. Probeer het zelf.** Een kleine interactieve demo in de pagina zelf. De bezoeker kiest een van de zes iridium-transities, en de pagina laat zien wat de server zou doen: uitgevoerd, wacht op een mens (met een knop "Goedkeuren als eigenaar") of geweigerd. Elke keuze voegt een blad toe aan een mini-dagboek met een echte SHA-256-hash (Web Crypto) die naar het vorige blad verwijst. Zeg duidelijk dat dit een oefening in de browser is en dat het echte dagboek op `/studio.html` staat.

**5. De vier woorden.** Namespace, World, Avatar, Transitie, elk in één zin en met een beeld uit het verhaal: Greenbanaanas is het land, iridium is het gebouw met eigen regels, BANANA-0001 is de bewoner, "importeren" is een handeling. Daarna de drie principes: identiteit is van de reiziger, regels zijn van de plek, het brein is vervangbaar.

**6. De grondwet.** De zeven regels uit `grondwet.json` in gewone taal, met de opmerking dat een World ze wel strenger mag maken, maar nooit soepeler.

**7. Rondleiding over de site.** Een rij kaarten in de volgorde waarin je de site het best leert kennen, elk met één zin en een link: Veldspel (oefenen), De kaart (het land), Bouwgrond (zelf een World ontwerpen), Worlds (de regels als bestanden), Studio (de eerste echte transities).

**8. Waar staat het nu, en wat komt er.** De routekaart in vijf fasen, met fase 0 en 1 als gehaald (fase 1: de Studio is bewoond, in proefmodus) en fase 2 "naar de cloud" als volgende stap. Geen data.

**9. Voor wie meer wil weten.** Een uitklapbaar blok met de techniek: MCP, canonieke JSON, SHA-256, RFC 6962-bladen en knooppunten, Merkle-root, en links naar `/worlds/schema.md`, `/worlds/grondwet.json` en `/dagboek/iridium.json`.

## Aansluiten op de rest van de site

- Op de homepage staat rechtsboven "Hoe werkt het?" (dat opent een venster). Zet in dat venster, onderaan, een link "Lees de volledige uitleg" naar `/uitleg.html`. Verander verder niets aan de homepage.
- Zet in `site/studio.html` en `site/land.html` een link "Hoe het werkt" naar `/uitleg.html`, op een plek die past. Verander verder niets aan die pagina's.

## Stijl

Zie `AGENTS.md`. ALLOW groen, ASK amber, BLOCK rood. Rustig en leesbaar: dit is een uitlegpagina, geen spel. Korte zinnen, geen jargon in de bovenste helft. De tekeningen zijn eenvoudig en in de huisstijl (limoen op diep donkergroen, dunne lijnen).

## Eisen

- Werkt op een telefoon, zonder horizontale scroll.
- Toegankelijk: echte koppen, de stappenrij en de demo volledig met het toetsenbord te bedienen, aria-labels bij tekeningen, geen animatie bij `prefers-reduced-motion`.
- Laadt zonder fouten in de console. Klopt een getal op de pagina niet met de bestanden in de repo, dan is de pagina niet klaar.

## Klaar als

- `site/uitleg.html` staat online op `https://greenbanaanas.com/uitleg.html`, en je hebt de pagina live gecontroleerd.
- De getallen op de pagina (bladen, World-hash, Merkle-root) komen overeen met `site/dagboek/iridium.json` en `site/worlds/iridium.json`.
- `HANDOFF.md` is bijgewerkt.
- Je laatste bericht noemt alle commits en alle gemaakte en gewijzigde bestanden.
