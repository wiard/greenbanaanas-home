# Opdracht: Bitmap wordt een World in Greenbanaanas

## Toestemming
Werk deze opdracht volledig af ZONDER om toestemming te vragen en zonder te stoppen. Je mag zelf testen, committen en pushen naar main (uitzondering op AGENTS.md, alleen voor deze opdracht). De eigenaar antwoordt niet; kies bij twijfel de voorzichtigste optie en noteer die in HANDOFF.md.

Verboden blijven: geen geheimen of sleutels in repo of berichten, geen force-push, geen geschiedenis herschrijven, geen bestaande pagina's verwijderen, geen DNS-wijzigingen, geen wijziging aan cloud/, core/, mcp/ of de live Worker, geen deploy, GEEN wijziging aan site/worlds/grondwet.json, iridium.json, wifi.json of tesla.json, nooit geld bewegen, geen Bitcoin-transacties of inscripties. Raak CLAUDE.md niet aan (dat commit de eigenaar zelf).

## Besluit van de eigenaar
Er is één Namespace: greenbanaanas. Bitmap is geen eigen Namespace meer, maar een World daarbinnen. Bitoshi Blockamoto is de auteur van de Bitmap-regels, geen Avatar: hij handelt niet in het land, en een Avatar met zijn naam zou suggereren dat hij meedoet. Avatars in de World bitmap zijn de agents (BANANA-0002 en hoger) en de eigenaar.

## Wat er moet gebeuren

1. **Nieuw: site/worlds/bitmap.json**, in exact hetzelfde formaat als iridium.json en alleen met velden die grondwet.json toestaat (toegestaneVelden). Dus GEEN veld "auteur": zet de naamsvermelding in "beschrijving", bijvoorbeeld: "Controleer districten en parcels volgens de Bitmap-theorie van Bitoshi Blockamoto. Claimen, verdelen en overdragen gebeuren alleen op Bitcoin, door de eigenaar zelf."
   - pact "world/0.1", namespace "greenbanaanas", id "bitmap", naam "Bitmap", district "archief", versie 1, grondwet zoals de huidige grondwet heet.
   - rollen: eigenaar (bezit district en parcels en handelt op Bitcoin alleen met de hand) en agent (controleert, verandert niets).
   - transities:
     - districtControleren: ALLOW, rollen agent en eigenaar, raakt lezen. Label: is {hoogte}.bitmap de eerste geldige inscriptie?
     - parcelControleren: ALLOW, agent en eigenaar, lezen. Is {n}.{hoogte}.bitmap een geldig kind van het district?
     - eigenaarOpvragen: ALLOW, agent en eigenaar, lezen. Wie beheert nu de sat?
     - vestigingControleren: ALLOW, agent en eigenaar, lezen. Staat de World-hash ondertekend of geïnscribeerd op het parcel?
     - claimen, verdelen, overdragen: BLOCK, rollen [] , raakt geld, met reden: gebeurt alleen op Bitcoin, kost geld, alleen de eigenaar met de hand; geen agent.
   - Valideer bitmap.json met dezelfde logica als bouw.html en core/ tegen de grondwet. Bereken de World-hash (canonieke JSON, SHA-256) en noteer die.
2. **Ontwerpteksten:** pas ontwerp/bitmap-kadaster.md en ontwerp/bitmap-land-registry.md aan:
   - Kop "Namespace bitmap: het land onder het land" wordt "World bitmap: het kadaster als gebouw" (Engels: "World bitmap: the registry as a building"). Leg uit dat de regels van Bitmap van Bitcoin komen; de World leest en controleert ze alleen en bepaalt ze niet. De zin over von Neumann (fysieke adresruimte) mag blijven als analogie.
   - Avatar-sectie: identiteit = sat blijft; voeg toe dat Blockamoto de auteur van de regels is en geen Avatar, met de reden.
   - Transitietabel: vervang door de zeven transities van bitmap.json (ALLOW-controles en BLOCK-stappen), met de opmerking dat dezelfde World laat zien wat een agent wel mag (controleren) en nooit (geld bewegen).
   - Notatie: greenbanaanas::BANANA-0002.bitmap.parcelControleren("800.736113.bitmap"), met leesregel. Het veld "perceel" in andere Worlds en het voorstel voor 736113 blijven staan.
   - Voeg een open vraag toe: een veld "auteur" in het World-formaat vergt grondwet v3 (nieuwe grondwet-hash) en een deploy; daarom staat de naamsvermelding nu in de beschrijving.
   - Voeg een korte sectie "Later" toe: een poortwachter voor de World bitmap vraagt een server die meer dan één World bedient en een gegevensbron voor Bitcoin (Bitronaut of een openbare ordinals-explorer). Tot dan is bitmap een regelboek, net als wifi en tesla.
3. **Pagina's:** werk site/kadaster.html (NL) en site/bitmap.html (EN) bij volgens punt 2. Kaart van 736113, avatar van Blockamoto en taallinks blijven. Toon de World-hash van bitmap.json (live berekend zoals voor de andere Worlds) en een link naar /worlds/bitmap.json.
4. **Overzichten:** voeg bitmap toe als vierde World in site/worlds/index.html en waar bouw.html de voorbeeld-Worlds toont. Werk README.md (één regel bij de Worlds) en HANDOFF.md bij.
5. **Controles** (headless Chrome, 1280px en 390px): kadaster.html, bitmap.html, worlds/index.html en bouw.html zonder consolefouten of horizontale overflow, alle lokale links werkend, bitmap.json goedgekeurd door de grondwetcontrole van bouw.html. Hashes ongewijzigd: iridium 4b9135f4f7bc, wifi 50587b897467, tesla f2e9f4101e3f, grondwet 6d97f853c9e9. Draai ook `cd mcp && npm test` en `cd cloud && npm test` om te bevestigen dat niets brak.
6. Commit en push naar main (alleen de bestanden uit deze opdracht plus dit opdrachtbestand; NIET CLAUDE.md).

## Oplevering
Kort verslag in je antwoord en in HANDOFF.md: gewijzigde en nieuwe bestanden, World-hash van bitmap, testuitslagen, commit-hash.
