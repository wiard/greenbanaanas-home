# Opdracht: de kadasterpagina (Bitmap als kadaster)

## Toestemming
Werk deze opdracht volledig af ZONDER om toestemming te vragen en zonder tussendoor te stoppen. Je mag zelf testen, committen en pushen naar main (uitzondering op AGENTS.md, alleen voor deze opdracht). De eigenaar is weg en antwoordt niet; neem bij twijfel de meest voorzichtige keuze en noteer die in HANDOFF.md.

Verboden blijven: geen geheimen of sleutels in repo of berichten, geen force-push, geen geschiedenis herschrijven, geen bestaande pagina's verwijderen, geen DNS-records wijzigen, geen wijziging aan cloud/ of aan de live Worker, geen wijziging aan site/worlds/*.json of grondwet.json (de hashes moeten gelijk blijven), nooit geld bewegen, geen Bitcoin-transacties of inscripties.

## Bron
Lees eerst ontwerp/bitmap-kadaster.md volledig. Dat is het ontwerp van de eigenaar. Volg het; verzin geen extra beweringen. Wat in het ontwerp een voorstel of open vraag is, toon je ook zo.

## Wat er moet komen
1. Een nieuwe pagina site/kadaster.html in de huisstijl van de site (zie index.html, studio.html en home.css: --bg #0b110f, --fg #f4f6ed, --lime #caf880, Georgia-koppen, monospace-eyebrows). Nederlands, zakelijk, geen marketingtaal.
2. Inhoud, in deze volgorde:
   - Het idee in één zin: Bitmap bepaalt wie de grond bezit, Greenbanaanas wat er op die grond mag gebeuren (Kadaster tegenover bestemmingsplan).
   - Bitmap in het kort (district = blok, parcel = transactie, eerste inscriptie wint, non-arbitrary).
   - De vier begrippen: Namespace bitmap, Avatar (identiteit = sat), World op een parcel (veld "perceel"), Transitie in twee lagen (kadaster: Bitcoin is poortwachter en alleen de eigenaar handelt; leven: de Greenbanaanas-server). Gebruik tabellen zoals in het ontwerp.
   - De notatie: 800.736113.bitmap / greenbanaanas::BANANA-0001.iridium.samplesNormaliseren()
   - Een visuele kaart van district 736113.bitmap: een raster van parcels (SVG of CSS-grid), met de negen eigen parcels (800, 821, 844, 858, 867, 868, 871, 876, 888) uitgelicht en de voorgestelde vestiging (800 iridium, 821 wifi, 844 tesla) met labels. Markeer dit duidelijk als VOORSTEL, nog niet gevestigd. Klik op een parcel toont het adres en, als er een World op staat, een link naar /worlds/<world>.json en de korte World-hash.
   - De vijf controlestappen ("if something is claimed, it can be checked") met Bitronaut.
   - De woordbotsing district/wijk als voorstel (niet doorvoeren in grondwet.json).
   - De fasering A tot D als routekaart; alles staat op "Ontwerp", niets op "Gehaald". Vermeld bij C en D dat dit geld kost en alleen door de eigenaar met de hand gebeurt.
   - De open vragen uit het ontwerp, eerlijk.
   - Neem ook deze onderdelen uit het ontwerp letterlijk inhoudelijk mee: de zin over von Neumann (Bitmap als fysieke adresruimte, vaster dan firmware); de twee manieren van vestigen (ondertekend en geïnscribeerd, de bouwvergunning in steen) en dat een nieuwe World-versie een nieuwe hash en dus een nieuwe erkenning is; de leesregel onder de notatie; het citaat van Blockamoto; de tabel met de eerste vestiging op 736113.
   - Controleer aan het eind dat elke kop en elke tabel uit ontwerp/bitmap-kadaster.md op de pagina terugkomt; niets weglaten.
3. Geen externe netwerkaanroepen nodig; houd de pagina statisch. World-hashes mag je live uit /worlds/*.json berekenen zoals worlds/index.html doet, of statisch opnemen (iridium 4b9135f4f7bc, wifi 50587b897467, tesla f2e9f4101e3f).
4. Links: voeg een link naar /kadaster.html toe op land.html, bouw.html, worlds/index.html en uitleg.html (op een passende plek, bestaande inhoud niet weghalen). Op de homepage alleen als het in de bestaande navigatie past.
5. Werk README.md bij met één regel bij de mappen of links (ontwerp/ en kadaster.html), de von Neumann-sectie intact laten. Werk HANDOFF.md bij.
6. Controleer in headless Chrome: kadaster.html laadt zonder consolefouten, op mobiel (390px) en desktop (1280px) leesbaar, alle lokale links werken, parcel-klik werkt. Controleer dat de hashes van iridium, wifi, tesla en grondwet ongewijzigd zijn.
7. Commit de nieuwe pagina en de bijgewerkte bestanden en push naar main (ontwerp/bitmap-kadaster.md staat al op main).

## Oplevering
Kort verslag in je antwoord en in HANDOFF.md: gewijzigde en nieuwe bestanden, testuitslag, commit-hash, en de URL https://greenbanaanas.com/kadaster.html.
