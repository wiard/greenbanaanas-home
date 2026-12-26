# Opdracht: Merkle-bewijs per blad (inclusion proof, RFC 6962)

## Toestemming
Werk zonder om toestemming te vragen. Werk ALLEEN in je eigen worktree en op je eigen branch. Commit op die branch. NIET pushen, NIET mergen naar main: dat doet de dirigent (Claude Code). Schrijf je verslag in verslagen/bewijs-per-blad.md op je branch.

Verboden: geen geheimen, geen force-push, geen geschiedenis herschrijven, geen wijziging aan cloud/ of de live Worker, geen deploy, geen wijziging aan site/worlds/*.json of grondwet.json, geen bestaande dagboekbladen wijzigen.

## Doel
Nu kan iemand alleen het hele dagboek narekenen. Met een inclusion proof kan iemand aantonen dat één blad in de boom zit, met alleen dat blad, een korte lijst hashes en de Merkle-root. Zo werken Certificate Transparency en de auditlog van Microsofts Agent Governance Toolkit.

## Wat er moet komen
1. In core/crypto.js (of een nieuw core/bewijs.js) twee functies volgens RFC 6962 (paragraaf 2.1.1 PATH en 2.1.2 verificatie; dezelfde 0x00-blad en 0x01-knoop hashing en dezelfde splitsing bij de grootste macht van 2 kleiner dan n als de bestaande root-berekening):
   - maakBewijs(bladhashes, index) geeft de lijst zusterhashes van blad tot root.
   - controleerBewijs(bladhash, index, aantal, bewijs, root) geeft true of false.
2. Tests (in de bestaande testopzet van mcp/ of een nieuwe test in core): voor n = 1 tot en met 17 en elke index: maakBewijs gevolgd door controleerBewijs geeft true, en één omgedraaid bit in blad, bewijs of root geeft false. Plus het echte dagboek: bladen c3be4ec2a940… en 940bf2482fea… met root 4f48df02579f754ca58755f3f053a0471b8585bfbf7c31d2f1de14163b128640.
3. Een klein commando: node core/bewijs.js <dagboek.json> <volgnummer> drukt het bewijs af als JSON.
4. In site/studio.html bij elk blad een knop "Bewijs voor dit blad": berekent in de browser het bewijs uit het live dagboek, toont de zusterhashes en controleert ze tegen de gepubliceerde root (groen of rood), met een korte uitleg in gewone taal wat dit bewijst. Bestaande "Verifieer zelf" en sabotagetest blijven werken.
5. Werk site/uitleg.html bij met een korte alinea over het bewijs per blad.
6. Draai alle tests (mcp/, cloud/, nieuwe) en controleer studio.html in headless Chrome (1280 en 390 px, geen consolefouten).

## Oplevering
verslagen/bewijs-per-blad.md: gewijzigde bestanden, testuitslag, voorbeeldbewijs voor blad #1 en #2, commit-hash op je branch.
