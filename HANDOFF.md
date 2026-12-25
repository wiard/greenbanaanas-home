# Handoff

## Wat af is

De opdracht in `opdrachten/bouwgrond.md` ("De Bouwgrond") is volledig uitgevoerd en getest in een browser (headless Google Chrome via lokale HTTP-server):

- **World-formaat en grondwet (`site/worlds/`)**:
  - `site/worlds/schema.md`: volledige beschrijving van het `world/0.1`-formaat, alle velden, de zeven keuringsregels, de exacte berekening van canonieke JSON (sleutels alfabetisch gesorteerd, geen witruimte, UTF-8 zonder onnodige `\uXXXX`-escapes) en SHA-256-hash, inclusief de geverifieerde hashes van de drie voorbeelden.
  - `site/worlds/grondwet.json`: machineleesbare versie van de zeven grondwetregels (`greenbanaanas/grondwet/1`), inclusief toegestane en verboden velden.
  - `site/worlds/iridium.json`: echt World-bestand voor de World `iridium` (district `studio`, 2 rollen, 6 transities). Geverifieerde SHA-256-hash: `4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76` (kort: `4b9135f4f7bc`).
  - `site/worlds/wifi.json`: voorbeeld-World voor district `thuis` (4 transities). SHA-256: `50587b897467f78b94ea40c23e16443a924fad765e1a0a547eaf182ff5cb39ca` (kort: `50587b897467`).
  - `site/worlds/tesla.json`: voorbeeld-World voor district `onderweg` (5 transities). SHA-256: `f2e9f4101e3fbb31543108cd66fb8e4ec85bfaaeb9a608efbef12bfbeccdaed2` (kort: `f2e9f4101e3f`).
- **De Bouwgrond (`site/bouw.html`)**:
  - Eén zelfstandig Nederlands HTML-bestand in de stijl van de homepage en `site/land.html` (`#0b110f`, `#f4f6ed`, `#caf880`, Georgia + system-ui + monospace, ALLOW groen, ASK amber, BLOCK rood, mobielvriendelijk, toetsenbordtoegankelijk, `prefers-reduced-motion`).
  - Startkeuze: leeg perceel of voorbeelden (`iridium`, `wifi`, `tesla`) geladen uit `site/worlds/`, plus knop "Opnieuw beginnen".
  - Bouwtafel met links het formulier (basisgegevens, rollen toevoegen/verwijderen, transities toevoegen/verwijderen/omhoog/omlaag, niveau ALLOW/ASK/BLOCK, rollen, `raakt`-labels, reden, live aanroepnotatie `greenbanaanas::BANANA-0001.<world>.<transitie>()`) en rechts live het huisreglement met uitklapbare JSON en korte hash.
  - Live keuring aan alle 7 regels uit `grondwet.json` met per overtreding de transitie, uitleg, voorstel en een werkende knop "Herstel".
  - Perceelkaart met de 6 districten waarop het perceel omlijnd als geclaimd verschijnt; knop "Claim perceel" alleen actief bij geslaagde keuring; na claimen worden korte en volledige SHA-256-hash, claimtekst en tijd getoond, met eerlijke vermelding dat de claim lokaal in de browser blijft.
  - Uitvoer met "Kopieer World-bestand" en "Kopieer claim" via het klembord met handmatige tekstvak-terugval (zonder automatische downloads) en uitklapbare technische details.
  - Korte uitleg onderaan over ALLOW/ASK/BLOCK, waarom regels bij de World horen, en de stap van "geclaimd" naar "bewoond" via een MCP-server, met links naar `/play.html` en `/land.html`.
  - Automatisch bewaren van ontwerp en claim in `localStorage` (met `try/catch`).
- **Homepage (`site/index.html`)**:
  - Eén link `"Bouw een World"` naar `/bouw.html` toegevoegd in `<nav aria-label="The Wanderer">`. Verder niets gewijzigd.

## Gecontroleerd

- `index.html` en `bouw.html` geopend in headless Chrome via lokale webserver (`python3 -m http.server`): 0 consolefouten, 0 netwerkfouten, alle interne links (`/`, `/land.html`, `/play.html`, `/bouw.html`, `worlds/schema.md`) leveren HTTP 200.
- Alle drie voorbeelden (`iridium`, `wifi`, `tesla`) laden zonder fouten uit `site/worlds/` en slagen voor alle 7 grondwetregels.
- De SHA-256-hash van `iridium.json` is getest in Python, Node.js en Web Crypto (`crypto.subtle`) in Chrome en geeft telkens exact `4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76` (`4b9135f4f7bc`).
- Alle 7 grondwetregels (inclusief 0 transities, onbekende rol, gewijzigde `grondwet` en uitschakelend veld `negeerGrondwet`) getest met foute Worlds: elk werd geweigerd in de UI, blokkeerde "Claim perceel" en werd met de knop "Herstel" gerepareerd.
- `localStorage`-herstel na herladen, "Opnieuw beginnen" en mobiele weergave (375px, geen horizontale overflow) gecontroleerd.

## Gemaakte en gewijzigde bestanden

- Nieuw: `site/bouw.html`
- Nieuw: `site/worlds/schema.md`
- Nieuw: `site/worlds/grondwet.json`
- Nieuw: `site/worlds/iridium.json`
- Nieuw: `site/worlds/wifi.json`
- Nieuw: `site/worlds/tesla.json`
- Nieuw: `HANDOFF.md`
- Gewijzigd: `site/index.html` (alleen 1 link "Bouw een World" naar `/bouw.html` toegevoegd)

## Wat half af is / openstaat

- Niets half af. Niet gecommit en niet gepusht (conform `AGENTS.md`).

## Volgende stap

- Eigenaar kan de wijzigingen nakijken, eventueel lokaal bekijken via `python3 -m http.server 8203 --bind 127.0.0.1 --directory site` en committen/pushen.
- Voorgestelde commit-boodschap: `Voeg Bouwgrond en World-schema met grondwet en voorbeelden toe`
