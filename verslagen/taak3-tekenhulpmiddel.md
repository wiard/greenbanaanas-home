# Taak 3 — Tekenhulpmiddel

Afgerond op branch `codex/taak3-tekenhulpmiddel`. Geen push uitgevoerd.

## Bestanden

- Nieuw: `wanderer/teken.js` — Node CLI zonder externe pakketten.
- Nieuw: `wanderer/teken.test.js` — tests met uitsluitend wegwerpsleutels.
- Nieuw: `verslagen/taak3-tekenhulpmiddel.md` — dit verslag.
- Gewijzigd: `HANDOFF.md` — overdracht voor deze taak.
- Het aangeleverde opdrachtbestand `opdrachten/taak3-tekenhulpmiddel.md` blijft ongewijzigd en buiten de commit.

## Implementatie en gebruikersprobleem

De operator kan lokaal een MCP-aanroep ondertekenen zonder handmatig canonieke JSON of handtekeningen te maken. De CLI leest alleen het opgegeven sleutelbestand en ondersteunt Ed25519 PEM, een ruwe 32-byte seed en base64 (ook base64url). De Unix-rechten worden op dezelfde geopende bestandsdescriptor gecontroleerd voordat de inhoud wordt gelezen; groeps- of overige toegang wordt geweigerd met een `chmod 600`-aanwijzing.

De World wordt relatief aan het script geladen, zodat starten vanuit een andere werkmap werkt. `hashWorld`, `maakCanoniekeAanroep` en `hashPubliekeSleutel` komen uit de bestaande kern. Namespace en avatar staan vast; rol is standaard `agent`, notitie standaard leeg. Elke aanroep krijgt een vers UTC-tijdstip en een willekeurige 16-byte nonce.

Standaarduitvoer is één JSON-object: `argumenten` bevat de zes MCP-velden, `vingerafdruk` de eerste twaalf hextekens van de publieke-sleutelhash. Fouten gaan naar stderr met exitcode 1, zonder sleutelinhoud. Het hulpmiddel schrijft geen bestanden en verstuurt geen MCP-aanroep. Ondertekening verleent geen toestemming; de bestaande governance blijft verantwoordelijk voor beoordeling en uitvoering.

## Lokaal verifiëren

```sh
node wanderer/teken.js --help
node --test wanderer/teken.test.js
```

Uitslag: 4/4 tests geslaagd. Voor PEM, ruw en base64 zijn handtekeninglengte (64 bytes / 88 base64-tekens), publieke vingerafdruk, verificatie tegen de canonieke aanroep, nonce, tijdstip, afwezigheid van privésleutelmateriaal, ongeldige sleutelinhoud en weigering bij mode 0640 gecontroleerd. De CLI is vanuit de tijdelijke werkmap gestart. Help, ontbrekende/ongeldige argumenten en World-padtraversal zijn gecontroleerd.

Geen webpagina gewijzigd; browsercontrole is daarom niet van toepassing. `core/crypto.js`, World-bestanden en grondwet zijn ongewijzigd.

Commit-boodschap: `Voeg lokaal Ed25519-tekenhulpmiddel voor Wanderer toe`.
