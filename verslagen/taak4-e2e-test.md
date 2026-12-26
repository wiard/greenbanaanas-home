# Taak 4 — Tijdvenster en nonce-controle

Datum: 26 december 2026. Branch: `codex/taak4-e2e-test`. Niet gepusht of gedeployd.

## Status

**Gedeeltelijk afgerond.** De servercontroles en afwijzingstests zijn gereed. De gevraagde E2E-test die de echte `wanderer/teken.js` uitvoert en de uitvoer door het Durable Object stuurt, ontbreekt nog.

De cloudtests draaien in workerd; de CLI vereist Node-bestandstoegang en een subprocess. Hiervoor is toestemming gevraagd om ook `cloud/vitest.config.js` uit te breiden met Node-voorbereiding die een wegwerpsleutel maakt, een tijdelijk bestand met mode 0600 schrijft, de CLI uitvoert, opruimt en uitsluitend de publieke sleutel en getekende uitvoer aan de Worker-test doorgeeft. Dit configuratiebestand staat buiten de expliciete lijst toegestane codebestanden. Het is daarom nog niet gewijzigd.

## Implementatie

- `cloud/src/studio-do.js`: nieuwe SQLite-tabel `gebruikte_nonces` met primaire sleutel op nonce en index op ontvangsttijd, afzonderlijk per World. Controle na succesvolle handtekeningverificatie: maximaal 10 minuten oud, maximaal 1 minuut vooruit; ontbrekende/ongeldige tijdstippen en lege nonces worden geweigerd. Hergebruik geeft BLOCK met een duidelijke Nederlandse reden en een nieuw dagboekblad.
- Controle en opslag van de nonce bevatten geen tussenliggende await. Een gelijktijdige dubbele aanroep kan de nonce slechts eenmaal verbruiken. Ook geldig getekende aanroepen die later door de rol- of transitiegovernance worden geweigerd, verbruiken hun nonce.
- Nonces ouder dan 24 uur worden bij een geldig ondertekende aanroep opgeruimd. Zonder nieuwe aanroepen blijven ze staan tot de volgende controle; er is geen extra cron toegevoegd.
- `cloud/test/cloud.test.js`: 11 extra testgevallen voor gewijzigde notitie, verkeerde World, oude/toekomstige/ontbrekende/ongeldige tijd, twee toegestane tijdstippen, ontbrekende nonce, gelijktijdig/herhaald gebruik en opruiming zonder bestaande bladen te wijzigen. Een ongeldige handtekening verbruikt geen nonce. Schema-herinitialisatie behoudt gebruikte nonces. De bestaande handtekeningtest gebruikt actuele tijd en een aparte nonce voor de rolcontrole, en controleert de rolweigering expliciet.

## UX-probleem

Een opnieuw aangeboden ondertekende aanroep kon opnieuw worden verwerkt. Nu krijgt de operator een duidelijke BLOCK-reden in het antwoord en een nieuw blad, ook bij verlopen of te ver vooruit gedateerde aanroepen. Pagina's zijn niet gewijzigd.

## Verificatie

- `npm test --prefix mcp`: **13/13 geslaagd**.
- `npm test --prefix cloud`: **28/28 geslaagd**.
- `node --test wanderer/teken.test.js`: **4/4 geslaagd**. Dit is een afzonderlijke CLI-test, geen vervanging van de nog ontbrekende E2E-koppeling.
- Bestaande regressietest bevestigt byte-identieke historische bladen #1/#2 en hun oorspronkelijke root.
- `git diff --check`: geslaagd.

Alle nieuwe sleuteltests gebruiken lokaal gegenereerde wegwerpsleutels en een gemockt paspoort; geen live schrijfacties. World-bestanden, grondwet en bestaande dagboekbladen zijn ongewijzigd. Geen pagina gewijzigd, dus geen browsercontrole nodig.

## Bestanden

Gewijzigd: `cloud/src/studio-do.js`, `cloud/test/cloud.test.js`, `HANDOFF.md`.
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

Volgende stap: na toestemming de Node-voorbereiding in de testconfiguratie toevoegen, de echte CLI-E2E-test toevoegen en dit verslag afronden.
