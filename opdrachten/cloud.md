# Opdracht: Naar de cloud (fase 2)

Zet de MCP-server van de World iridium online op `https://mcp.greenbanaanas.com`, zodat een AI-agent van buiten kan inloggen en transities kan aanvragen, onder dezelfde grondwet en World-regels als lokaal. Elke aanroep komt in een live dagboek met RFC 6962-hashes, dat iedereen op de site kan narekenen. Veranker de Merkle-root op Bitcoin via OpenTimestamps.

Lees eerst `AGENTS.md`, `HANDOFF.md`, `mcp/README.md`, `site/worlds/schema.md`, `site/worlds/grondwet.json` en `site/worlds/iridium.json`.

## Toestemming van de eigenaar voor deze opdracht

- Je werkt zelfstandig door zonder tussentijds om toestemming te vragen.
- **Uitzondering op AGENTS.md:** je mag zelf committen, pushen naar `main` en deployen naar Cloudflare met `wrangler`.
- Wat blijft gelden: geen geheimen of sleutels in de repo of in je berichten, niets buiten deze repo wijzigen behalve de Cloudflare-resources van deze opdracht, geen force-push, geen geschiedenis herschrijven, geen bestaande pagina's verwijderen, geen DNS-records wijzigen of verwijderen die al bestaan.
- **Geld:** blijf binnen het gratis Workers-abonnement van Cloudflare. Vereist een onderdeel een betaald abonnement, stop dan met dat onderdeel en meld het. Je beweegt nooit geld en gebruikt geen betaalde Bitcoin-transacties: verankering gaat alleen via de gratis OpenTimestamps-kalenders.

## Wat alleen de eigenaar kan doen

Deze stappen vragen inloggen of een geheim. Bereid alles voor, doe dan deze stappen in één keer aan het einde van deel 1, met precieze instructies, en ga verder zodra ze gedaan zijn:

1. `npx wrangler login`: opent een browser waarin de eigenaar Cloudflare goedkeurt.
2. Een **GitHub OAuth App** aanmaken op github.com > Settings > Developer settings > OAuth Apps, met als callback `https://mcp.greenbanaanas.com/callback` (en een tweede app voor lokaal testen met `http://localhost:8788/callback`). Geef de exacte velden.
3. De geheimen instellen met `npx wrangler secret put` (de eigenaar typt ze zelf in de terminal): `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `COOKIE_ENCRYPTION_KEY` (laat de eigenaar die genereren met `openssl rand -hex 32`).

Lees of toon de geheimen nooit. Zet nooit een geheim in een bestand dat in git komt.

## Deel 1: de server in de cloud (`cloud/`)

- Map `cloud/` in de root van de repo: een Cloudflare Worker met **Streamable HTTP** op `/mcp`, volgens de MCP-specificatie. Gebruik de door Cloudflare gedocumenteerde aanpak voor remote MCP-servers (de `agents`-SDK met `McpAgent`, of de officiële MCP-SDK met Streamable HTTP) en `@cloudflare/workers-oauth-provider` voor OAuth 2.1, inclusief de discovery-endpoints die de MCP-specificatie vraagt.
- **Gedeelde kern:** grondwetkeuring, canonieke JSON, World-hash en RFC 6962 staan maar op één plek, en worden door `mcp/` (lokaal) en `cloud/` (online) gedeeld. Verplaats die code naar bijvoorbeeld `core/` en laat de lokale tests van fase 1 blijven slagen.
- De Worker neemt `site/worlds/grondwet.json` en `site/worlds/iridium.json` mee bij het bouwen, berekent de World-hash zoals `schema.md` voorschrijft en weigert te starten als de keuring faalt. De World-hash moet `4b9135f4f7bc…` blijven.
- **Inloggen:** een agent logt in via OAuth met een GitHub-account. Wie inlogt, wordt een avatar: `BANANA-` plus een volgnummer, eenmalig toegekend per GitHub-account en opgeslagen. Sla van het GitHub-account alleen de numerieke id op, geen e-mailadres. In het openbare dagboek staat alleen de lokale naam (`BANANA-nnnn`), nooit de GitHub-naam.
- **Rollen** komen uit `iridium.json`: elke ingelogde avatar heeft de rol `agent`; alleen het GitHub-account van de eigenaar (numerieke id als instelling, niet als geheim) heeft de rol `eigenaar`. Zo kan een agent van buiten alleen de transities aanroepen die bij de rol `agent` horen; de rest wordt geweigerd en vastgelegd.
- **Uitvoering in de cloud is altijd proefmodus.** De synthesizer staat bij de eigenaar thuis; de cloud raakt geen apparaat aan. Elk blad zegt `modus: proef`.
- **ASK:** wacht in de wachtrij. Goedkeuren gebeurt door de eigenaar op een beveiligde pagina `https://mcp.greenbanaanas.com/goedkeuren` (inloggen met GitHub, alleen het account van de eigenaar). Geen tool waarmee een agent kan goedkeuren.
- **Opslag:** een Durable Object met SQLite per World, of D1, binnen het gratis abonnement. Het dagboek is append-only: geen code-pad dat een blad wijzigt of verwijdert.
- **Misbruik beperken:** per avatar hooguit 30 aanroepen per uur en 200 per dag (instelbaar), invoer beperkt tot redelijke groottes, nette foutmeldingen. Een geweigerde aanroep door te veel verkeer komt niet in het dagboek, wel in de logs.
- **Openbaar:**
  - `GET https://mcp.greenbanaanas.com/dagboek/iridium.json`: het live dagboek in hetzelfde formaat als `site/dagboek/iridium.json` (met `merkleRoot`, `aantalBladen`, `worldHash`, `bladen`), met CORS voor `https://greenbanaanas.com`.
  - `GET https://mcp.greenbanaanas.com/`: een korte pagina in de huisstijl die zegt wat dit is, hoe een agent aansluit (de URL `https://mcp.greenbanaanas.com/mcp`), en links naar `/studio.html` en `/uitleg.html` op de hoofdsite.
- **Domein:** koppel de Worker aan `mcp.greenbanaanas.com` als Custom Domain in Cloudflare (wrangler-configuratie). Bestaat dat record al voor iets anders, stop dan en meld het.

## Deel 2: verankering op Bitcoin (OpenTimestamps)

- Een Cron Trigger (één keer per dag) neemt de actuele Merkle-root van het live dagboek en dient die in bij de openbare OpenTimestamps-kalenders. Sla het `.ots`-bewijs op en werk het later bij zodra de Bitcoin-bevestiging er is.
- `GET /dagboek/iridium/verankeringen.json`: per verankering de root, het aantal bladen, de tijd van indienen, de status (in afwachting / bevestigd in Bitcoin-blok N) en een link naar het `.ots`-bestand.
- Werkt de OpenTimestamps-stap niet binnen een Worker zonder betaald abonnement of zonder externe software, bouw dan de rest af, documenteer precies wat ontbreekt en laat deze stap staan als "nog niet actief". Meld nooit een verankering die er niet is.

## Deel 3: tests

- De lokale tests van fase 1 (`mcp/`) blijven slagen met de gedeelde kern.
- Nieuwe tests voor de cloud, lokaal met `wrangler dev` of de Workers-testomgeving:
  - zonder token geeft `/mcp` een 401 met de juiste `WWW-Authenticate` en verwijzing naar de discovery-metadata;
  - een avatar met de rol `agent` mag `samplesNormaliseren` en `importmapMaken`, krijgt een weigering bij `importeren` (rol), en BLOCK blijft BLOCK;
  - de eigenaar kan een ASK goedkeuren via de goedkeurpagina, een agent niet;
  - het live dagboek is een geldige RFC 6962-keten, en de Merkle-root komt overeen met een onafhankelijke berekening;
  - de limiet per avatar werkt;
  - in het openbare dagboek staan geen GitHub-namen, e-mailadressen of geheimen.

## Deel 4: de eerste agent van buiten

Dit is de poort van fase 2. Na het deployen:

1. Controleer met `curl` dat `/mcp` zonder token 401 geeft en dat de discovery-endpoints werken.
2. Schrijf in `HANDOFF.md` en in je eindbericht precies hoe de eigenaar de server toevoegt als connector in Claude (claude.ai, Instellingen > Connectors > aangepaste connector met URL `https://mcp.greenbanaanas.com/mcp`) en hoe hij met de MCP Inspector (`npx @modelcontextprotocol/inspector`, transport Streamable HTTP) inlogt.
3. De eigenaar doet die eerste login en een eerste aanroep (`samplesNormaliseren` als `agent`). Controleer daarna in het live dagboek dat het blad er staat. Pas dan is de poort gehaald. Zeg eerlijk of dat al gebeurd is.

## Deel 5: de site bijwerken

- `site/studio.html`: twee tabbladen, **Fase 1 (lokaal gepubliceerd)** met het bestaande `site/dagboek/iridium.json`, en **Live (cloud)** met `https://mcp.greenbanaanas.com/dagboek/iridium.json`. Beide met **Verifieer zelf** en de sabotagetest. Bij Live ook de verankeringen met hun status. Laadt het live dagboek niet, toon dan een nette melding.
- `site/uitleg.html` en `site/land.html`: werk alleen de routekaart bij. Fase 2 "Naar de cloud" wordt gehaald zodra deel 4 gedaan is; zo niet, dan "bezig". Zet op `uitleg.html` bij "Waar staat het nu" de URL van de server.
- `site/worlds/index.html`: bij iridium een link "Live dagboek" naar `/studio.html`.
- De homepage verander je niet.

## Klaar als

- Alle tests slagen, lokaal (`mcp/`) en cloud (`cloud/`).
- `https://mcp.greenbanaanas.com/mcp` geeft zonder token 401 met de juiste metadata, en `https://mcp.greenbanaanas.com/dagboek/iridium.json` is bereikbaar.
- `site/studio.html` toont het live dagboek, en Verifieer zelf geeft dezelfde root als de server.
- Alles is gecommit en gepusht, de Worker is gedeployd, en je hebt de live pagina's gecontroleerd.
- `HANDOFF.md` is bijgewerkt: wat er gebouwd is, de URL's, hoe je deployt, wat de eigenaar nog moet doen, de status van de poort en van de verankering, en wat de volgende stap is (fase 3: bewoners en Thuis).
- Je laatste bericht noemt alle commits, alle gemaakte en gewijzigde bestanden, de Cloudflare-resources die je hebt aangemaakt, en eerlijk wat wel en niet werkt.
