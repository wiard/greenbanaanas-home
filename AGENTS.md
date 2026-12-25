# Regels voor AI-agents in deze repo

Deze regels gelden voor elke AI die in `greenbanaanas-home` werkt (Codex, Antigravity, Claude). Lees dit bestand en `HANDOFF.md` (als dat bestaat) voordat je iets wijzigt.

## Wat deze repo is

- De statische website van greenbanaanas.com. Alles in `site/` wordt door GitHub Pages gepubliceerd bij een push op `main` (zie `.github/workflows/pages.yml`).
- Greenbanaanas is een namespace op PACT. Ontologie: Namespace (het land), World (een gebouw met eigen regels), Avatar (een bewoner met een paspoort op een sat), Transitie (een handeling, vastgelegd met een SHA-256-hash). Notatie: `greenbanaanas::BANANA-0001.<world>.<transitie>()`.
- The Wanderer (BANANA-0001) is de eerste bewoner.

## Mapindeling

| Pad | Wat | Wie mag het wijzigen |
| --- | --- | --- |
| `site/index.html`, `site/home.css`, `site/home.js` | homepage | alleen op verzoek; voeg links toe, verander de rest niet |
| `site/play.html` | Veldspel | alleen op verzoek |
| `site/land.html` | uitleg van het land | de agent die die opdracht heeft |
| `site/bouw.html` | Bouwgrond | de agent die die opdracht heeft |
| `site/worlds/` | World-bestanden, schema en grondwet | het formaat (`schema.md`, `grondwet.json`) alleen op uitdrukkelijk verzoek; de MCP-server leest dit |

## Werkwijze

- **Niet committen en niet pushen.** De eigenaar doet `git commit` en `git push` zelf. Laat een voorgestelde commit-boodschap achter.
- **Nooit tegelijk met een andere agent aan hetzelfde bestand.** Kijk met `git status` wat er openstaat voordat je begint.
- **Wisselen tussen agents gaat via `HANDOFF.md`.** Wie stopt, schrijft daarin: wat af is, wat half af is, welke bestanden open staan, en wat de volgende stap is. Wie begint, leest het eerst en werkt het bij.
- Statische HTML, CSS en JavaScript. Geen frameworks, geen build-stap, geen backend.
- Nederlands op de site.
- Verzin geen cijfers, partners of klanten. Wat nog niet bestaat, heet een plan.

## Stijl (gelijk aan de homepage)

- Achtergrond `#0b110f`, tekst `#f4f6ed`, enige accent limoen `#caf880`, lijnen `#ffffff21`, panelen `#121c16` met rand `#3c4b40`, radius 20px.
- Koppen in Georgia (gewicht 400, licht negatieve letterafstand), tekst in system-ui, labels in monospace HOOFDLETTERS met letterafstand.
- Hoofdknop: limoengroene pil met donkere tekst `#15200f`. Overige knoppen: omlijnde pillen.
- ALLOW groen, ASK amber, BLOCK rood.
- Sci-fi sfeer (neon-raster, sterren, de reiziger met kap, cyaan vizier, lichtstaf en drone). Eigen ontwerp: geen figuren of logo's uit bestaande films of games.
- Werkt op een telefoon, is met het toetsenbord te bedienen, en zet animatie uit bij `prefers-reduced-motion`.

## Controleren voor je oplevert

- Open elke gewijzigde pagina in een browser: geen fouten in de console, links werken.
- Noem in je laatste bericht en in `HANDOFF.md` alle gemaakte en gewijzigde bestanden.
