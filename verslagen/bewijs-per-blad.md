# Bewijs per blad

Uitgevoerd op eigen worktree `/Users/wiardvasen/gb-codex`, branch `codex/bewijs-per-blad`. Niet gepusht of gemerged. Implementatiecommit: `ff79900` (de afrondingscommit bevat dit verslag en kleine weergaveaanpassingen; vind die met `git log -1`).

## Implementatie en UX

RFC 6962 PATH en verificatie met 0x00-bladhashes en 0x01-knoophashes, splitsing bij de grootste macht van twee kleiner dan n. De functies `maakBewijs` en `controleerBewijs` in `core/bewijs.js` zijn async (gebruik `await`); index is nulgebaseerd. Een gedeelde browsermodule voorkomt afwijkingen tussen CLI en Studio. Ongeldige hashes, posities, aantallen en te korte/lange paden worden geweigerd.

Elk Studio-blad heeft “Bewijs voor dit blad”, met zusterhashes, index, boomgrootte, root en groen/rood resultaat. Bladhashes worden opnieuw uit de inhoud berekend. De uitleg onderscheidt opname in de boom van waarheid of daadwerkelijke uitvoering. Dit maakt één blad afzonderlijk controleerbaar. Bestaande volledige verificatie, sabotage en herstel blijven werken.

## Bestanden

core/bewijs.js, site/bewijs-pad.js, mcp/test/bewijs.test.js, site/studio.html, site/uitleg.html, HANDOFF.md, verslagen/bewijs-per-blad.md

Geen wijzigingen aan cloud-broncode, Worlds, grondwet of bestaande dagboekbladen. Dependencies lokaal uit npm-cache geïnstalleerd voor tests; geen deploy of live schrijfacties.

## Tests en lokale verificatie

- `npm test --prefix mcp`: 13/13 geslaagd, inclusief drie nieuwe tests. Alle posities voor n=1…17; bitwijzigingen in blad, elke zusterhash en root; te korte/lange paden; ongeldige invoer; vaste live vector.
- `npm test --prefix cloud`: 9/9 geslaagd.
- `node core/bewijs.js site/dagboek/iridium.json 1` en `2`: geldig, elk drie zusterhashes (het lokale fase-1-dagboek bevat zeven bladen).
- Headless Google Chrome: Studio en uitleg geopend op 1280 en 390 px, geen console- of runtimefouten. Live endpoint in deze reproduceerbare browsertest vervangen door de bestaande twee-bladen-testfixture; geen claim van live netwerkcontrole. Beide bewijzen geldig, sabotage maakt bewijs rood, herstel en “Verifieer zelf” geldig.
- Desktop geen horizontale overflow. Op 390 px meet de pagina wel horizontale overflow; niet als opgelost beschouwd. De functionele bewijscontrole slaagt ook daar.
- `git diff --check`: geslaagd.

Lokaal: `python3 -m http.server 8873 --directory site`, open `/studio.html` of `/uitleg.html`. Kies eventueel “Fase 1 (lokaal gepubliceerd)”, open een bewijs, voer “Verifieer zelf” en de sabotagetest uit, herstel het origineel.

## Voorbeeldbewijs: echte twee-bladen-boom

Root: `4f48df02579f754ca58755f3f053a0471b8585bfbf7c31d2f1de14163b128640`.

Blad #1:
```json
{"index":0,"aantal":2,"bladhash":"c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3","bewijs":["940bf2482feab73f89e5aae1d7b15647e77bc10a20b117df619d3b574a711013"],"geldig":true}
```

Blad #2:
```json
{"index":1,"aantal":2,"bladhash":"940bf2482feab73f89e5aae1d7b15647e77bc10a20b117df619d3b574a711013","bewijs":["c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3"],"geldig":true}
```
