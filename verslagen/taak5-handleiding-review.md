# Review taak 5 — Handleiding voor de eigenaar

Datum: 26 december 2026. Beoordeeld: `taak5-diff.patch` van `agy/taak5-handleiding`, tegen `opdrachten/taak5-handleiding.md`.

**Oordeel: inhoudelijk akkoord. Geen blokkerende bevindingen.** De implementatie dekt alle gevraagde inhoud en bevat de visuele indicator. De browseracceptatie is in het aangeleverde implementatieverslag gerapporteerd, maar in deze review niet onafhankelijk herhaald.

## Toetsing aan de eisen

| Eis | Oordeel en bewijs |
| --- | --- |
| Handleiding met alle vijf onderdelen | Voldoet. `wanderer/LEESMIJ.md` bevat vijf genummerde onderdelen: veilige opslag buiten de repo, het exacte eerste commando, overdracht van argumenten aan Claude, het verwachte dagboekblad en foutopsporing. |
| Veilige sleutelopslag | Voldoet. Voorbeeldpad buiten de repo, `chmod 600` verplicht en expliciet nooit delen of committen. Ook `chmod 700` voor de map wordt uitgelegd. |
| Exact eerste commando | Voldoet. World `iridium`, transitie `samplesNormaliseren` en notitie `Eerste handeling van The Wanderer zelf` komen exact overeen met de opdracht. De bestaande World staat deze transitie toe voor `agent`. |
| Uitvoer aan Claude geven | Voldoet. Beide gevraagde connectors, het kopiëren van het `argumenten`-object en aanroepen via de MCP-connector worden beschreven. De voorbeeldinstructie vraagt de argumenten ongewijzigd over te nemen. |
| Verwacht dagboekblad en verificatie | Voldoet. `ALLOW`, `publiekeSleutelHash`, vergelijking met `001.json` en controle via Studio worden beschreven. Proefmodus wordt duidelijk benoemd. |
| Herstel bij weigering | Voldoet. World-id, vers tijdstip, nieuwe nonce en de sleutel uit `001.json` worden alle behandeld. De genoemde tijdgrenzen sluiten aan op de bestaande servercode. |
| Geen sleutelmateriaal in de handleiding | Voldoet. Geen privésleutel, echte publieke sleutel, seed of concrete sleutelhash aangetroffen. De JSON-voorbeelden gebruiken plaatshouders. Het generieke voorbeeldpad en de paspoort-URL zijn geen sleutelmateriaal. Er wordt geen werkelijke locatie van de privésleutel onthuld. |
| Korte uitleg op `site/uitleg.html` | Voldoet. De nieuwe sectie `#ondertekende-bladen` behandelt betekenis, herkenning via `publiekeSleutelHash` en de vindplaats van de publieke sleutel. |
| Visuele indicator op `site/studio.html` | Voldoet. Bij aanwezige `publiekeSleutelHash` verschijnen een badge en een balk met expliciete tekst `Cryptografisch ondertekend (Ed25519)` en de eerste twaalf hashtekens. De volledige hash blijft in de uitklapbare gegevens beschikbaar. De betekenis wordt dus ook in tekst aangegeven, niet alleen met kleur. |
| Beschermde bestanden ongemoeid | Voldoet. De patch wijzigt geen Worlds, `grondwet.json`, `cloud/src` of `cloud/test`. Naast de drie inhoudelijke bestanden bevat hij het gevraagde implementatieverslag en de volgens de repo-instructies vereiste handoff. |
| Headless Chrome zonder fouten | Volgens `verslagen/taak5-handleiding.md` geslaagd op desktop en mobiel, inclusief een synthetisch dagboek met ondertekende en geweigerde bladen. Deze uitvoering is niet onafhankelijk bevestigd in deze review. |

## Controle van de indicator

De extra rode weergave voor ontbrekende of ongeldige handtekeningen past bij de bestaande server: zulke geweigerde bladen kunnen eveneens `publiekeSleutelHash` bevatten. De twee foutteksten in de nieuwe detectie komen overeen met `cloud/src/studio-do.js`. Daardoor worden deze bladen niet onterecht als geldig ondertekend gepresenteerd. Een correct ondertekende aanroep die vervolgens wegens tijdstip, nonce of World-regels wordt geweigerd, kan wel als cryptografisch ondertekend worden getoond; het afzonderlijke BLOCK-label blijft daarbij zichtbaar.

De nieuwe metadata en indicator gebruiken DOM-nodes en `textContent` voor waarden uit het dagboek. De wijziging introduceert daar geen HTML-interpolatie van deze gegevens.

## Uitgevoerde controles en grenzen

- Repo-instructies en `HANDOFF.md` gelezen; er is geen `docs/`-map aanwezig.
- De volledige patch gelezen en vergeleken met de opdracht, de bestaande CLI, World-regel en relevante serverpaden. Geen privésleutel gezocht of geopend; geen extern paspoort opgehaald.
- `git apply --check taak5-diff.patch` slaagt tegen de huidige werkboom, zonder de patch toe te passen.
- Geen browser- of CLI-tests opnieuw uitgevoerd. De aangeleverde testclaims zijn als zodanig vermeld; daarmee is de browseracceptatie nog niet zelfstandig door deze reviewer vastgesteld.

Lokaal onafhankelijk verifiëren: open de branchversie van beide HTML-pagina's via een lokale HTTP-server in headless Chrome op desktop- en telefoonformaat. Controleer consolefouten en links. Laad daarnaast een testdagboek met een ongetekend blad, een geldig ondertekend blad en een blad met geweigerde handtekening; controleer badge, twaalf hashtekens, volledige hash en de rode weigeringstekst.

## Oplevering van deze review

Alleen `verslagen/taak5-handleiding-review.md` is aangemaakt. Geen implementatiebestanden of `HANDOFF.md` gewijzigd, conform het uitdrukkelijke verzoek om niets anders te wijzigen. Geen commit of push uitgevoerd.

De implementatie lost het UX-probleem op dat de eigenaar geen complete route van lokaal ondertekenen naar dagboekcontrole had en ondertekende bladen onvoldoende herkenbaar waren.

Voorgestelde commitboodschap voor dit reviewbestand: `docs: review taak 5 handleiding`.
