# Review — Taak 4: Eind-tot-eind-test met wegwerpsleutel (herbeoordeling)

**Oordeel: Goedgekeurd**

Beoordeeld: bijgewerkte `taak4-diff.patch` (5 bestanden, +292 / -2 regels) tegen `opdrachten/taak4-e2e-test.md` en de omliggende bronbestanden (`cloud/src/studio-do.js`, `cloud/src/mcp-handler.js`, `cloud/test/cloud.test.js`, `cloud/vitest.config.js`, `cloud/wrangler.jsonc`, `cloud/package.json`, `core/crypto.js`, `wanderer/teken.js`, `site/worlds/iridium.json`).

## Samenvatting van het oordeel

De blokkerende tekortkoming uit de eerdere review is volledig en degelijk opgelost. Via een Node-voorbereidingsstap in `cloud/vitest.config.js` (met toestemming van de eigenaar) genereert de testsuite nu een wegwerp Ed25519-sleutelpaar, schrijft de privésleutel naar een unieke tijdelijke map in `/tmp` met gecontroleerde mode `0600`, roept de echte CLI `wanderer/teken.js` als subprocess aan, ruimt de sleutel in `finally` op vóórdat de Worker-tests starten, en geeft uitsluitend de publieke sleutel, CLI-vingerafdruk en getekende argumenten door aan `workerd`. In `cloud/test/cloud.test.js` wordt `001.json` gemockt met die publieke sleutel, verwerkt `StudioWorldDO.verwerkAanroep` de ongewijzigde CLI-uitvoer, en worden `ALLOW`, `publiekeSleutelHash`, `vingerafdruk`, opslag in het dagboek en de RFC 6962-keten geverifieerd.

Samen met de al eerder goedgekeurde serverzijdige tijdvenster- en noncecontroles in `cloud/src/studio-do.js` en alle vereiste BLOCK-tests voldoet de bijgewerkte patch volledig aan `opdrachten/taak4-e2e-test.md`. De patch past schoon op de werkboom (`git apply --check taak4-diff.patch` slaagt zonder conflicten).

## Antwoord op de drie focusvragen

1. **Voldoet de implementatie aan alle eisen van de opdracht?**
   - **Ja.** Onderdeel 1 (E2E-test met `wanderer/teken.js`), onderdeel 2 (tijdvenster- en noncecontroles in `StudioWorldDO`), onderdeel 3 (alle vier verplichte BLOCK-cases plus randgevallen) en alle randvoorwaarden onder "Wat niet mag", "Klaar als" en "Oplevering" zijn vervuld.
2. **Zijn alle tests voor de BLOCK-cases aanwezig?**
   - **Ja.** Gewijzigde notitie na tekening, verkeerde World, oud tijdstip (> 10 min) en hergebruikte nonce zijn alle vier getest in `cloud/test/cloud.test.js`, aangevuld met toekomstig/ontbrekend/ongeldig tijdstip, twee geldige grenswaarden, ontbrekende nonce, gelijktijdige nonce-herhaling (`Promise.all`), behoud na `initSchema()` en 24-uurs opschoning zonder bestaande bladen te wijzigen.
3. **Is de E2E-test met `teken.js` aanwezig?**
   - **Ja.** `cloud/vitest.config.js` roept `wanderer/teken.js` daadwerkelijk als Node-subprocess aan met een wegwerpsleutel in `/tmp` (mode `0600`, opgeruimd in `finally`), en de eerste test in `cloud/test/cloud.test.js` laat de uitvoer door `StudioWorldDO` verwerken en controleert `ALLOW` en `publiekeSleutelHash`.

## Toetsing per opdrachtpunt

### 1. E2E-test met `wanderer/teken.js` — **Voldaan**

- **Wegwerp Ed25519-sleutelpaar en tijdelijk bestand met mode `0600` (`cloud/vitest.config.js`):**
  - `maakCliAanroep()` maakt een unieke map met `mkdtempSync('/tmp/wanderer-e2e-')` (mode `0700`) en genereert een wegwerp Ed25519-sleutelpaar via `generateKeyPairSync('ed25519')`.
  - De PKCS#8 PEM-privésleutel wordt exclusief geschreven met `writeFileSync(pad, ..., { mode: 0o600, flag: 'wx' })` (voorkomt overschrijven/symlink-volgen) en direct nagekeken met `(statSync(pad).mode & 0o777) !== 0o600`.
  - Het blok staat direct in `try { ... } finally { rmSync(map, { recursive: true, force: true }); }`, zodat bij slagen, fouten én time-out geen privésleutel in `/tmp` achterblijft. Omdat dit tijdens het laden van de Vitest-configuratie gebeurt, is het sleutelbestand al verwijderd voordat de Worker-tests beginnen.
- **Echte subprocess-aanroep van `wanderer/teken.js` (`cloud/vitest.config.js`):**
  - `spawnSync(process.execPath, [fileURLToPath(new URL('../wanderer/teken.js', import.meta.url)), '--sleutel', pad, '--world', 'iridium', '--transitie', 'samplesNormaliseren', '--notitie', 'CLI → Durable Object: één 🌿'], { encoding: 'utf8', cwd: '/tmp', timeout: 10000 })`.
  - Sterk detail: `cwd: '/tmp'` bewijst meteen dat `wanderer/teken.js` `site/worlds/iridium.json` via `import.meta.url` laadt onafhankelijk van de werkmap, en de Unicode-/emoji-notitie (`CLI → Durable Object: één 🌿`) test UTF-8-consistentie over de volledige keten tussen Node CLI en `workerd` WebCrypto.
  - Controleert expliciet op `cli.error || cli.status !== 0 || cli.stderr`.
  - Alleen de publieke sleutel (raw 32-byte Ed25519 uit JWK `x` naar standaard base64) en de CLI-stdout (`argumenten`, `vingerafdruk`) gaan via binding `WANDERER_CLI_E2E` naar Miniflare; geen privésleutel bereikt `workerd`.
- **Verwerking door `StudioWorldDO` en asserties (`cloud/test/cloud.test.js`):**
  - Controleert eerst dat `vingerafdruk` van `teken.js` overeenkomt met `verwachteHash.slice(0, 12)`.
  - Schakelt echt netwerkverkeer uit (`fetchMock.disableNetConnect()`) en stubt `GET https://wanderer.greenbanaanas.com/agents/001.json` met `{ name: 'BANANA-0001', publicKey }`.
  - Roept `stub.verwerkAanroep({ ...argumenten, transitieId: 'samplesNormaliseren' })` aan met de ongewijzigde door `teken.js` geproduceerde `argumenten` (`avatar`, `rol`, `notitie`, `tijdstip`, `nonce`, `handtekening`).
  - Verifieert `result.ok === true`, `result.blad.niveau === 'ALLOW'`, `result.blad.publiekeSleutelHash === verwachteHash`, opslag van exact dat blad in `dagboek.bladen[0]`, geldigheid van de RFC 6962-keten (`verifieerDagboek(dagboek.bladen, dagboek.merkleRoot).geldig === true`), `fetchMock.assertNoPendingInterceptors()`, en netjes `fetchMock.deactivate()` in `finally`.

### 2. Nonce- en tijdstipcontroles in `cloud/src/studio-do.js` — **Voldaan**

- **SQLite-schema per World:** Nieuwe tabel `gebruikte_nonces (nonce TEXT PRIMARY KEY, ontvangen_op INTEGER NOT NULL)` met index `gebruikte_nonces_ontvangen_op` op `ontvangen_op`. Door de scheiding per `StudioWorldDO`-instantie is de opslag automatisch per World geïsoleerd.
- **Tijdvenster:** Controleert `!Number.isFinite(tijd)` (ontbrekend/ongeldig), `tijd < nu - 10 * 60 * 1000` (ouder dan 10 minuten) en `tijd > nu + 60 * 1000` (meer dan 1 minuut in de toekomst).
- **Nonce-hergebruik en 24-uurs opruiming:**
  - Ruimt nonces ouder dan 24 uur op (`nu - 24 * 60 * 60 * 1000`); doordat het tijdvenster maximaal 10 minuten oud is, kan een opgeruimde nonce niet alsnog worden hergebruikt met een oude handtekening.
  - Weigert lege/whitespace-only nonces (`typeof nonce !== 'string' || !nonce.trim()`) en eerder gebruikte nonces (`SELECT nonce FROM gebruikte_nonces WHERE nonce = ?`).
  - Geen `await` tussen `DELETE`, `SELECT` en `INSERT`, zodat gelijktijdige identieke aanroepen op hetzelfde World-object dezelfde nonce nooit tweemaal kunnen verbruiken.
- **Veilige volgorde en foutafhandeling:** Handtekeningverificatie gebeurt vóór tijdstip- en noncecontroles (voorkomt nonce-DoS door ongeauthenticeerde aanroepen). Elke weigering retourneert `{ ok: false, uitkomst: 'geweigerd', bericht, blad }` met duidelijke Nederlandse reden, `niveau: 'BLOCK'` en `publiekeSleutelHash`.

### 3. Tests voor afwijzing (`cloud/test/cloud.test.js`) — **Voldaan**

- **Gewijzigde notitie na tekening -> BLOCK:** Aanwezig; bewijst `BLOCK`, `'handtekening'` in bericht, en dat de oorspronkelijke geldige aanroep daarna nog `ALLOW` krijgt (nonce niet verbruikt bij ongeldige handtekening).
- **Verkeerde World -> BLOCK:** Aanwezig; tekent `dagboekNotitie` voor `iridium`, stuurt naar `wifi`, controleert `BLOCK`, `'handtekening'` in bericht, `blad.world === 'wifi'` en leeg `iridium`-dagboek.
- **Oud tijdstip (> 10 min) -> BLOCK:** Aanwezig (`-600001` ms -> `ok: false`, `BLOCK`, `'ouder dan 10 minuten'`), aangevuld met `+120000` ms, ontbrekend en ongeldig tijdstip, plus twee geldige grenswaarden (`-599000` ms en `+59000` ms -> `ALLOW`).
- **Hergebruikte nonce -> BLOCK:** Aanwezig met `Promise.all` (gelijktijdige aanroepen), behoud na `initSchema()`, en 24-uurs opruiming (`86400001` ms) zonder wijziging van eerdere bladen, plus aparte test voor ontbrekende nonce (`''` -> `BLOCK`).
- **Bestaande MCP-handtekeningtest bijgewerkt:** Gebruikt `new Date().toISOString()` en een eigen nonce voor `iridium.importeren` met expliciete controle `expect(rolWeigerData.bericht).toContain('Rol')`.

### 4. Randvoorwaarden ("Wat wel mag" / "Wat niet mag" / "Klaar als" / "Oplevering") — **Voldaan**

- **Reikwijdte:** Gewijzigde bestanden zijn `cloud/src/studio-do.js`, `cloud/test/cloud.test.js`, `cloud/vitest.config.js` (expliciet toegestaan door de eigenaar voor de Node-voorbereiding van de E2E-test), `verslagen/taak4-e2e-test.md` en `HANDOFF.md`.
- **Verboden zaken:** Geen verwijzing naar of gebruik van de echte privésleutel van The Wanderer; uitsluitend wegwerpsleutels; geen wijzigingen aan `site/worlds/*.json`, `grondwet.json` of bestaande bladen.
- **Klaar als en telling:** `cloud/test/cloud.test.js` bevat 17 bestaande + 12 nieuwe testgevallen (1 E2E-test + 11 extra controle-/afwijzingstests) = 29 tests, volledig in lijn met het verslag (cloud 29/29, mcp 13/13, CLI 4/4).
- **Oplevering:** `verslagen/taak4-e2e-test.md` en `HANDOFF.md` zijn helder, eerlijk en bijgewerkt naar de definitieve stand.

## Niet-blokkerende aandachtspunten

- **Expliciete `BLOCK`-assertie bij hergebruikte nonce:** In de tests `'verbruikt een nonce eenmaal...'` en `'verwijdert alleen nonces ouder dan 24 uur...'` wordt bij nonce-hergebruik wel `!r.ok` en `bericht` gecontroleerd, maar niet expliciet `expect(weiger.blad.niveau).toBe('BLOCK')` (hoewel `studio-do.js` dit aantoonbaar retourneert).
- **Vitest watch-modus:** Omdat `maakCliAanroep()` eenmalig bij het laden van `cloud/vitest.config.js` draait, veroudert `tijdstip` in `WANDERER_CLI_E2E` als iemand langer dan 10 minuten in interactieve `vitest` watch-modus blijft zonder de configuratie te herladen. Voor `npm test` (`vitest run`) en CI is dit geen probleem.
- **Ongebruikte `publiekeSleutelHash`-parameter in `metWegwerppaspoort`:** De helper berekent `publiekeSleutelHash` en geeft deze mee aan elke callback, al wordt de hash nu wel expliciet geverifieerd in de nieuwe `teken.js`-E2E-test (en in de bestaande MCP-handtekeningtest).
- **Tijdstip-parser (`Date.parse`):** `Date.parse` accepteert ook niet-ISO-notaties zonder tijdzone-aanduiding; voor maximale striktheid zou op termijn een expliciete ISO-8601-UTC-regex kunnen worden overwogen.
- **Verificatiemethode van deze review:** Conform de opdracht om niets buiten dit reviewverslag te wijzigen is de patch niet op de werkboom toegepast en is `npm test` niet tegen de gepatchte code uitgevoerd; de beoordeling berust op volledige code-inspectie, `git apply --check taak4-diff.patch` en kruiscontrole tegen alle betrokken bronbestanden (`wanderer/teken.js`, `cloud/src/studio-do.js`, `cloud/test/cloud.test.js`, `cloud/vitest.config.js`, `core/crypto.js`).
