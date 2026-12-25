# Opdracht fase 2b: scheid de eigenaar van The Wanderer

## Toestemming
Werk deze opdracht volledig af zonder om toestemming te vragen: je mag zelf testen, deployen met wrangler, committen en pushen naar main (uitzondering op AGENTS.md, alleen voor deze opdracht).

Verboden blijven: geen geheimen of sleutels in repo of berichten, geen force-push, geen geschiedenis herschrijven, geen bestaande pagina's verwijderen, geen bestaande DNS-records wijzigen, binnen het gratis Workers-abonnement blijven, nooit geld bewegen.

## Aanleiding
Blad #1 in het live dagboek (bladhash c3be4ec2a940, 25 dec 2026 16:02:28) is geschreven als BANANA-0001 door het GitHub-account van de eigenaar. Maar BANANA-0001 is The Wanderer, met een eigen Ed25519-paspoort op https://wanderer.greenbanaanas.com/agents/001.json. Mens (eigenaar) en agent moeten gescheiden worden.

## Wat er moet gebeuren
1. De GitHub-account met OWNER_GITHUB_ID krijgt geen BANANA-nummer meer. Hij verschijnt in het dagboek als "eigenaar" met rol eigenaar. Andere GitHub-gebruikers krijgen BANANA-0002 en hoger. Pas studio-do.js aan; bestaande avatar-koppelingen voor de eigenaar worden omgezet zonder dagboekbladen te wijzigen.
2. BANANA-0001 is gereserveerd voor The Wanderer. Een aanroep als BANANA-0001 wordt alleen geaccepteerd met een geldige Ed25519-handtekening over de canonieke aanroep (canonieke JSON: gesorteerde sleutels, geen witruimte), gecontroleerd met de publieke sleutel uit 001.json. Cache die sleutel en leg de SHA-256 van de publieke sleutel vast in het blad. Zonder geldige handtekening: BLOCK, en ook die weigering wordt als blad vastgelegd.
3. Blad #1 blijft onveranderd staan (append-only). Voeg een korte, eerlijke notitie toe op studio.html bij blad #1: tijdens de eerste test geschreven met het eigenaarsaccount. Het rechtzettingsblad zelf schrijf je NIET: dat doet de eigenaar na deze opdracht via de connector (ingelogd met OAuth, rol eigenaar). Maak daarvoor zo nodig een transitie of notitieveld beschikbaar dat alleen de rol eigenaar mag gebruiken. Voeg geen schrijfroute toe die buiten OAuth om werkt.
4. De cloud kent alleen de publieke sleutel. Geen privésleutel in repo, Worker-geheimen, logs of berichten. In tests uitsluitend een wegwerpsleutel die in de test zelf wordt gegenereerd.
5. Tests: eigenaar-login geeft rol eigenaar zonder BANANA-nummer; nieuwe GitHub-gebruiker krijgt BANANA-0002; BANANA-0001 zonder handtekening geeft BLOCK (en een blad); met geldige testhandtekening ALLOW; blad #1 blijft byte-identiek.
6. Werk HANDOFF.md (ook het juiste aantal cloud-tests), uitleg.html, schema.md en studio.html bij.
7. Draai alle tests in mcp/ en cloud/, deploy, controleer live (401 op /mcp, dagboek nog geldig, root narekenbaar), commit en push.

## Oplevering
Kort verslag: wat gewijzigd is, testuitslagen, deploy-versie, commit-hash, en de nieuwe Merkle-root na het rechtzettingsblad.
