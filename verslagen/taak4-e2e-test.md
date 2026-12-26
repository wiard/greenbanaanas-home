# Taak 4 — Tijdvenster en nonce-controle

Datum: 26 december 2026. Branch: `codex/taak4-e2e-test`. Niet gepusht of gedeployd.

## Status

**Afgerond.** Op expliciet verzoek van de eigenaar is ook `cloud/vitest.config.js` aangepast. De echte `wanderer/teken.js` wordt nu via een Node-subprocess uitgevoerd en de uitvoer wordt door het Durable Object verwerkt.

De Node-voorbereiding genereert een wegwerp Ed25519-sleutelpaar, schrijft de privésleutel in een unieke map onder `/tmp` met mode 0600 en controleert die rechten. Het subprocess draait met een time-out van 10 seconden. Een `finally` verwijdert de map en sleutel bij succes en bij fouten, direct na het subprocess en dus vóór de Worker-test. Alleen publieke sleutel, vingerafdruk en getekende argumenten worden als testbinding doorgegeven; geen privésleutel.

De Worker-test mockt `001.json` met deze publieke sleutel en stuurt de ongewijzigde getekende argumenten, aangevuld met `transitieId`, naar `verwerkAanroep`. Hij controleert succes, ALLOW, de volledige publieke-sleutelhash, de CLI-vingerafdruk, opslag van hetzelfde blad en geldigheid van de dagboekketen. Netwerktoegang is geblokkeerd en de paspoortmock moet gebruikt zijn.

## Implementatie

- `cloud/src/studio-do.js`: nieuwe SQLite-tabel `gebruikte_nonces` met primaire sleutel op nonce en index op ontvangsttijd, afzonderlijk per World. Controle na succesvolle handtekeningverificatie: maximaal 10 minuten oud, maximaal 1 minuut vooruit; ontbrekende/ongeldige tijdstippen en lege nonces worden geweigerd. Hergebruik geeft BLOCK met een duidelijke Nederlandse reden en een nieuw dagboekblad.
- Controle en opslag van de nonce bevatten geen tussenliggende await. Een gelijktijdige dubbele aanroep kan de nonce slechts eenmaal verbruiken. Ook geldig getekende aanroepen die later door de rol- of transitiegovernance worden geweigerd, verbruiken hun nonce.
- Nonces ouder dan 24 uur worden bij een geldig ondertekende aanroep opgeruimd. Zonder nieuwe aanroepen blijven ze staan tot de volgende controle; er is geen extra cron toegevoegd.
- `cloud/test/cloud.test.js`: 11 extra testgevallen voor gewijzigde notitie, verkeerde World, oude/toekomstige/ontbrekende/ongeldige tijd, twee toegestane tijdstippen, ontbrekende nonce, gelijktijdig/herhaald gebruik en opruiming zonder bestaande bladen te wijzigen. Een ongeldige handtekening verbruikt geen nonce. Schema-herinitialisatie behoudt gebruikte nonces. De bestaande handtekeningtest gebruikt actuele tijd en een aparte nonce voor de rolcontrole, en controleert de rolweigering expliciet.

## UX-probleem

Een opnieuw aangeboden ondertekende aanroep kon opnieuw worden verwerkt. Nu krijgt de operator een duidelijke BLOCK-reden in het antwoord en een nieuw blad, ook bij verlopen of te ver vooruit gedateerde aanroepen. Pagina's zijn niet gewijzigd.

## Verificatie

- `npm test --prefix mcp`: **13/13 geslaagd**.
- `npm test --prefix cloud`: **29/29 geslaagd**.
- `node --test wanderer/teken.test.js`: **4/4 geslaagd**. De echte CLI → Durable Object-koppeling wordt daarnaast door de cloudtest gecontroleerd.
- Bestaande regressietest bevestigt byte-identieke historische bladen #1/#2 en hun oorspronkelijke root.
- `git diff --check`: geslaagd.

Alle nieuwe sleuteltests gebruiken lokaal gegenereerde wegwerpsleutels en een gemockt paspoort; geen live schrijfacties. World-bestanden, grondwet en bestaande dagboekbladen zijn ongewijzigd. Geen pagina gewijzigd, dus geen browsercontrole nodig.

## Bestanden

Gewijzigd in deze aanvulling: `cloud/vitest.config.js`, `cloud/test/cloud.test.js`, `verslagen/taak4-e2e-test.md`, `HANDOFF.md`.
Eerder in taak 4 gewijzigd: `cloud/src/studio-do.js`.
Nieuw: `verslagen/taak4-e2e-test.md`.
Het aangeleverde `opdrachten/taak4-e2e-test.md` blijft ongewijzigd en buiten de commit.

## Lokaal herhalen

```sh
npm ci --prefix cloud
npm ci --prefix mcp
npm test --prefix cloud
npm test --prefix mcp
node --test wanderer/teken.test.js
```

Na de testuitvoering zijn geen `/tmp/wanderer-e2e-*`-mappen achtergebleven. De aanvulling sluit het reviewgat: de operator kan nu vertrouwen op een geteste koppeling tussen het lokale tekenhulpmiddel en de servervalidatie. Geen productiecode of pagina gewijzigd in deze aanvulling.
