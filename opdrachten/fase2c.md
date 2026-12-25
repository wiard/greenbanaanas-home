# Opdracht fase 2c: de eigenaarsnotitie naar de grondwet

## Toestemming
Werk deze opdracht volledig af ZONDER om toestemming te vragen. Je mag zelf testen, deployen met wrangler, committen en pushen naar main (uitzondering op AGENTS.md, alleen voor deze opdracht). De eigenaar is weg en antwoordt niet; neem bij twijfel de meest voorzichtige keuze en noteer die in HANDOFF.md.

Verboden blijven: geen geheimen of sleutels in repo of berichten, geen force-push, geen geschiedenis herschrijven, geen bestaande dagboekbladen wijzigen, geen bestaande pagina's verwijderen, geen bestaande DNS-records wijzigen, binnen het gratis Workers-abonnement blijven, nooit geld bewegen.

## Aanleiding
Elk blad belooft: aan dit blad zie je welke regels golden. Blad #2 (greenbanaanas::eigenaar.iridium.dagboekNotitie(), bladhash 940bf2482fea) verwijst naar iridium.json (hash 4b9135f4f7bc), maar daarin staat dagboekNotitie niet: de transitie staat alleen in de servercode (cloud/src/studio-do.js). Een buitenstaander kan dus niet uit de gepubliceerde regels nagaan of de stap mocht. Rechtzetten is een recht van de eigenaar in het hele land, niet van een gebouw, dus het hoort in de grondwet.

## Wat er moet gebeuren
1. Voeg aan site/worlds/grondwet.json een onderdeel toe voor namespace-transities die in elke World gelden, met dagboekNotitie: rol alleen eigenaar, niveau ALLOW, raakt alleen het dagboek, maximaal 500 tekens, wijzigt nooit bestaande bladen. Verhoog de versie van de grondwet. Geen van de 7 bestaande regels mag versoepeld worden.
2. Haal de hardgecodeerde dagboekNotitie uit cloud/src/studio-do.js en laad hem uit de grondwet. Zelfde gedrag als nu: alleen een OAuth-sessie met rol eigenaar ziet en mag de tool; de Durable Object controleert de rol opnieuw; weigeringen worden als blad vastgelegd. Geen schrijfroute buiten OAuth.
3. Nieuwe bladen bevatten naast worldHash ook grondwetHash (SHA-256 over canonieke JSON van grondwet.json). Bestaande bladen #1 en #2 blijven byte-identiek; verificatie (core, studio.html, uitleg.html) moet bladen zonder grondwetHash blijven accepteren en dat eerlijk tonen als "van vóór grondwetHash".
4. De worldHash van iridium, wifi en tesla mag NIET veranderen (controleer: iridium 4b9135f4f7bc, wifi 50587b897467, tesla f2e9f4101e3f). bouw.html moet bestaande Worlds nog steeds goedkeuren tegen de nieuwe grondwet.
5. Maak mcp/ (lokaal) consistent met dezelfde grondwet-transitie.
6. Tests: dagboekNotitie komt uit de grondwet; agent krijgt BLOCK plus blad; nieuw blad bevat grondwetHash; blad #1 en #2 blijven byte-identiek; World-hashes ongewijzigd; bouw.html-validatie van de drie Worlds slaagt.
7. Toon op studio.html de grondwetHash bij nieuwe bladen. Werk schema.md, uitleg.html, README.md (alleen waar nodig, de von Neumann-sectie intact laten: grondwet = vaste firmware) en HANDOFF.md bij.
8. Draai alle tests in mcp/ en cloud/, deploy, controleer live (401 op /mcp, dagboek nog geldig met root 4f48df02579f, tool-lijst als eigenaar), commit en push.

Schrijf zelf GEEN nieuw dagboekblad; dat doet de eigenaar later via de connector.

## Oplevering
Kort verslag in HANDOFF.md en in je antwoord: wat gewijzigd is, nieuwe grondwet-versie en grondwetHash, testuitslagen, deploy-versie, commit-hash, bevestiging dat de drie World-hashes en de root 4f48df02579f ongewijzigd zijn.
