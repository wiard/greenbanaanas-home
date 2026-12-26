# Review — Taak 3: Tekenhulpmiddel

**Oordeel: Goedgekeurd**

Beoordeeld: `taak3-diff.patch` tegen `opdrachten/taak3-tekenhulpmiddel.md` en de omliggende bronbestanden (`core/crypto.js`, `core/grondwet.js`, `cloud/src/mcp-handler.js`, `cloud/src/studio-do.js`, `cloud/src/wanderer.js`, `site/worlds/*.json`).

## Samenvatting van het oordeel

De diff voldoet volledig aan alle functionele eisen, testvereisten en veiligheids- en reikwijdteregels uit `opdrachten/taak3-tekenhulpmiddel.md`. De patch past schoon op de huidige werkboom (`git apply --check taak3-diff.patch` slaagt zonder conflicten), gebruikt geen externe npm-pakketten, importeert de bestaande cryptografische hulpfuncties uit `core/crypto.js` en sluit volledig aan op de serverzijdige Ed25519-verificatie voor `BANANA-0001` in `cloud/src/studio-do.js` en `cloud/src/mcp-handler.js`.

## Toetsing per opdrachtpunt

1. **Privésleutel lezen uit opgegeven pad (PEM, ruwe 32-byte seed, base64)**
   - **Voldaan.** `leesSleutel(pad)` opent uitsluitend het via `--sleutel` opgegeven pad (`openSync(pad, 'r')`), controleert met `stat.isFile()` dat het om een gewoon bestand gaat, en ondersteunt Ed25519 PEM (`-----BEGIN`), ruwe 32-byte seeds en base64/base64url-seeds via `decodeBase64Bytes` uit `core/crypto.js` (omwikkeld met het correcte RFC 8410 PKCS#8 DER-voorvoegsel `302e020100300506032b657004220420`).
   - Niet-Ed25519-sleutels worden geweigerd via `key.asymmetricKeyType !== 'ed25519'`.

2. **Weigeren bij te ruime bestandsrechten (Unix mode bits)**
   - **Voldaan.** Op Unix (`process.platform !== 'win32'`) controleert `fstatSync(fd)` op de geopende bestandsdescriptor (`stat.mode & 0o077`) vóórdat de sleutelinhoud wordt gelezen. Dit voorkomt een TOCTOU-race tussen rechtencontrole en lezen, weigert zowel groeps- als wereldtoegang en geeft een duidelijke foutmelding op `stderr` met `chmod 600` en exitcode `1`.

3. **`worldHash` uit `site/worlds/<world>.json`**
   - **Voldaan.** Het World-id wordt eerst gevalideerd met `/^[a-z0-9][a-z0-9_-]*$/` (blokkeert padtraversal zoals `../iridium`), geladen relatief aan `import.meta.url` (werkt ongeacht werkmap), gecontroleerd op `world.id === values.world` (voorkomt het per ongeluk laden van `grondwet.json`) en gehasht met `hashWorld(world)` uit `core/crypto.js`.

4. **Vers UTC ISO-tijdstip en willekeurige nonce**
   - **Voldaan.** `new Date().toISOString()` levert een vers UTC-tijdstip en `randomBytes(16).toString('hex')` genereert per aanroep een willekeurige 16-byte nonce (32 hex-tekens).

5. **Canonieke aanroep met `maakCanoniekeAanroep` uit `core/crypto.js`**
   - **Voldaan.** `maakCanoniekeAanroep`, `hashWorld`, `hashPubliekeSleutel` en `decodeBase64Bytes` worden rechtstreeks geïmporteerd uit `../core/crypto.js` en niet nagebouwd. `namespace` is vast `greenbanaanas` en `avatar` vast `BANANA-0001`.

6. **Ondertekenen met Ed25519 en JSON-uitvoer met vingerafdruk**
   - **Voldaan.** `sign(null, Buffer.from(bericht, 'utf8'), key).toString('base64')` levert een RFC 8032 Ed25519-handtekening van 64 bytes (88 base64-tekens).
   - De standaarduitvoer is geldig JSON met `argumenten` (`avatar`, `rol`, `notitie`, `tijdstip`, `nonce`, `handtekening`) — exact de zes verwachte MCP-toolargumenten uit `cloud/src/mcp-handler.js` — en `vingerafdruk` (de eerste 12 hex-tekens van `hashPubliekeSleutel` over de ruwe 32-byte publieke sleutel uit het JWK-veld `x`, identiek aan `cloud/src/wanderer.js`).

7. **Nooit sleutelmateriaal afdrukken en niets naar bestanden schrijven**
   - **Voldaan.** `wanderer/teken.js` importeert alleen leesfuncties uit `node:fs` (`openSync`, `fstatSync`, `readFileSync`, `closeSync`) en schrijft niets naar schijf. Foutafhandeling vervangt ruwe `fs`- en `crypto`-fouten door vaste Nederlandse meldingen zonder bestandsinhoud of sleutelmateriaal op `stdout` of `stderr`.

8. **`--help`**
   - **Voldaan.** `--help` (en `-h`) drukt een korte Nederlandse gebruiksaanwijzing af en eindigt met status `0`; ontbrekende of ongeldige argumenten eindigen netjes met status `1` op `stderr`.

9. **Tests (`wanderer/teken.test.js`)**
   - **Voldaan.** De testsuite genereert uitsluitend wegwerpsleutelparen (`generateKeyPairSync('ed25519')`) in een tijdelijke map met mode `0o600`, ruimt die op in `finally`, en toetst alle vereiste punten voor zowel `pem`, `ruw` als `base64`:
     - geen privésleutelmateriaal in `stdout` of `stderr` (PEM, base64, hex en base64url);
     - handtekeninglengte 88 base64-tekens / 64 bytes;
     - overeenkomst tussen `vingerafdruk` en `hashPubliekeSleutel(rawPublic).slice(0, 12)`;
     - cryptografische verificatie met de publieke sleutel en `maakCanoniekeAanroep`;
     - weigering bij mode `0o640` (exitcode `1`, lege `stdout`, `chmod 600` in `stderr`);
     - aanvullend: `--help`, ongeldige argumenten, unieke nonce, UTF-8-notitie, ongeldige sleutelinhoud zonder lekken, padtraversal (`../iridium`) en starten vanuit een andere werkmap (`tmpdir()`).

10. **Randvoorwaarden ("Wat wel mag" / "Wat niet mag" / "Oplevering")**
    - **Voldaan.** Alleen `wanderer/teken.js`, `wanderer/teken.test.js`, `verslagen/taak3-tekenhulpmiddel.md` en `HANDOFF.md` zijn aangemaakt/gewijzigd.
    - Geen externe npm-pakketten, geen wijzigingen aan `core/crypto.js`, World-bestanden of `grondwet.json`, geen echte sleutels en geen verwijzingen naar de privésleutel van The Wanderer.

## Niet-blokkerende aandachtspunten

- **ESM zonder root-`package.json`:** `wanderer/teken.js` en `wanderer/teken.test.js` gebruiken ES-modules (`import`) met de `.js`-extensie zonder `"type": "module"` in de projectroot of in `wanderer/`. Op moderne Node-versies (zoals Node 22.12+ / 24 / 26; lokaal getest op v26.0.0 met `core/crypto.js`) werkt dit dankzij automatische moduledetectie zonder waarschuwing, maar op Node 20 (dat `mcp/package.json` nog als minimum noemt) zou hiervoor een `wanderer/package.json` met `"type": "module"` of de `.mjs`-extensie nodig zijn.
- **Voorafgaande witruimte bij PEM:** `bytes.toString('utf8').startsWith('-----BEGIN')` werkt voor standaard PEM-bestanden, maar wijst een PEM-bestand met een voorafgaande lege regel of UTF-8-BOM af. `trimStart().startsWith('-----BEGIN')` zou daar iets toleranter zijn.
- **Afwijkende `--rol` richting cloud:** De opdracht staat `--rol` als optionele vlag toe (standaard `agent`), en `teken.js` ondertekent met de meegegeven rol. In `cloud/src/studio-do.js` wordt `BANANA-0001` altijd als `agent` geverifieerd; een met `--rol eigenaar` ondertekende aanroep zal in de cloud dus bewust niet valideren (nuttig voor negatieve tests, maar goed om te weten).
- **Lokale verificatie tijdens deze review:** Vanwege de instructie om niets buiten dit reviewverslag te wijzigen is de patch niet op de werkboom toegepast en zijn `node wanderer/teken.js --help` en `node --test wanderer/teken.test.js` niet rechtstreeks uitgevoerd; de beoordeling berust op volledige code-inspectie, `git apply --check` en controle tegen `core/crypto.js`, `cloud/src/studio-do.js` en `cloud/src/mcp-handler.js`.
