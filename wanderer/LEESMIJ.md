# Handleiding: zelf handelen als The Wanderer (`BANANA-0001`)

Met `wanderer/teken.js` onderteken je lokaal op je eigen computer een aanroep voor The Wanderer (`BANANA-0001`). Het hulpmiddel verstuurt niets over het netwerk en schrijft geen bestanden weg: het drukt alleen de ondertekende argumenten als JSON af, die je daarna aan Claude in `claude.ai` geeft.

Ondertekenen bewijst dat een aanroep echt van The Wanderer komt. Het geeft geen extra rechten: de MCP-server toetst elke stap nog steeds aan de grondwet en de regels van de gekozen World.

---

## 1. Waar de sleutel hoort te staan

De privésleutel van The Wanderer is uitsluitend voor jou en hoort **buiten deze repository** te staan, bijvoorbeeld in een aparte map in je thuismap:

```bash
mkdir -p ~/.greenbanaanas
chmod 700 ~/.greenbanaanas
```

Zet het sleutelbestand daar neer, bijvoorbeeld als `~/.greenbanaanas/wanderer.pem`, en scherm de bestandsrechten direct af:

```bash
chmod 600 ~/.greenbanaanas/wanderer.pem
```

Houd je aan deze drie regels:

- **Buiten de repo:** bewaar de sleutel nooit in `greenbanaanas-home` of een andere git-map.
- **`chmod 600` verplicht:** alleen jouw eigen gebruikersaccount mag het bestand lezen. `wanderer/teken.js` controleert de bestandsrechten vóór het lezen en weigert te draaien als groep of anderen leesrechten hebben.
- **Nooit delen, nooit committen:** plak de inhoud van het sleutelbestand nooit in `claude.ai`, een terminal-log, e-mail of chat, en voeg het nooit toe aan git.

`wanderer/teken.js` ondersteunt een Ed25519-privésleutel in PEM-formaat, als ruwe 32-byte seed of als base64-gecodeerde 32-byte seed.

---

## 2. Het commando voor de eerste handeling

Voor de eerste echte ondertekende handeling van The Wanderer raden we `iridium.samplesNormaliseren` aan. Die transitie heeft niveau `ALLOW` voor de rol `agent`, draait in proefmodus en raakt geen fysieke synthesizer aan.

Voer vanuit de hoofdmap van deze repo het volgende commando uit (vervang `~/.greenbanaanas/wanderer.pem` door het eigen pad naar je sleutelbestand als je een andere plek hebt gekozen):

```bash
node wanderer/teken.js --sleutel ~/.greenbanaanas/wanderer.pem --world iridium --transitie samplesNormaliseren --notitie "Eerste handeling van The Wanderer zelf"
```

Wat dit commando lokaal doet:

- leest `site/worlds/iridium.json` om de actuele `worldHash` mee te tekenen;
- vult automatisch `avatar: "BANANA-0001"`, `rol: "agent"`, een vers UTC-`tijdstip` en een eenmalige willekeurige `nonce` in;
- zet een Ed25519-handtekening over de canonieke aanroep en drukt één JSON-object af.

De uitvoer ziet er ongeveer zo uit (met jouw eigen gegenereerde waarden):

```json
{
  "argumenten": {
    "avatar": "BANANA-0001",
    "rol": "agent",
    "notitie": "Eerste handeling van The Wanderer zelf",
    "tijdstip": "<ISO-8601-UTC-tijdstip>",
    "nonce": "<eenmalige-hex-nonce>",
    "handtekening": "<base64-ed25519-handtekening>"
  },
  "vingerafdruk": "<eerste-12-tekens-publiekeSleutelHash>"
}
```

De privésleutel wordt nooit afgedrukt. De `vingerafdruk` zijn de eerste 12 tekens van de SHA-256-hash van je publieke sleutel, bedoeld om te vergelijken met het paspoort en het dagboek.

---

## 3. De uitvoer aan Claude in `claude.ai` geven

Omdat een ondertekende aanroep maar **10 minuten** geldig blijft, doe je deze stap direct nadat je het commando hebt gedraaid:

1. Open [claude.ai](https://claude.ai) in een gesprek waarin de **Google Drive**- en **Greenbanaanas MCP**-connector actief zijn.
2. Kopieer de JSON-uitvoer uit je terminal (het `argumenten`-object). Plak **nooit** je sleutelbestand zelf in de chat — alleen de JSON-uitvoer van `wanderer/teken.js`.
3. Geef Claude een korte, duidelijke instructie met precies die argumenten, bijvoorbeeld:

> Roep via de Greenbanaanas MCP-connector de tool `iridium.samplesNormaliseren` aan met exact onderstaande argumenten. Verander geen enkel teken in de velden `avatar`, `rol`, `notitie`, `tijdstip`, `nonce` of `handtekening`:
>
> *(plak hier het `argumenten`-blok uit de uitvoer van `wanderer/teken.js`)*

4. Claude voert de aanroep uit via de Greenbanaanas MCP-connector (`https://mcp.greenbanaanas.com/mcp`) en laat het antwoord van de server zien.

Let op: pas na het ondertekenen niets meer aan (ook geen spatie of punt in `notitie`). Elke wijziging maakt de handtekening ongeldig.

---

## 4. Wat er in het dagboek verschijnt

Als de server de handtekening en de regels goedkeurt, voegt hij direct een nieuw blad toe aan het openbare dagboek van World `iridium` (`https://mcp.greenbanaanas.com/dagboek/iridium.json`):

- **Niveau en uitkomst:** `ALLOW` met uitkomst `uitgevoerd` (in `modus`: `proef`, dus zonder wijzigingen aan een echt apparaat).
- **Bewoner en rol:** `avatar: "BANANA-0001"` en `rol: "agent"`.
- **`publiekeSleutelHash`:** de volledige SHA-256-hash van de publieke sleutel uit `https://wanderer.greenbanaanas.com/agents/001.json`. De eerste 12 tekens komen overeen met `vingerafdruk` uit de uitvoer van `wanderer/teken.js`.
- **Ketenverwijzing:** een eigen RFC 6962-bladhash (`hash`), `vorigeHash`, `worldHash` en `grondwetHash`.

Je controleert het nieuwe blad daarna zelf op [greenbanaanas.com/studio.html](https://greenbanaanas.com/studio.html) (of lokaal in `site/studio.html`):

1. Kies World **Iridium**.
2. Zoek het nieuwe blad op in de tijdlijn: het heeft een cyaan markering voor **cryptografisch ondertekend (Ed25519)** met de eerste 12 tekens van `publiekeSleutelHash` (en de volledige hash onder *Volledige bladhash en ketenverwijzing*).
3. Klik op **Verifieer zelf** om alle bladen en de Merkle-root in je eigen browser na te rekenen, en eventueel op **Bewijs voor dit blad** voor het losse RFC 6962 Merkle-bewijs.

---

## 5. Wat te doen als de handtekening wordt geweigerd

Een geweigerde aanroep krijgt niveau `BLOCK` (`geweigerd`) en verschijnt met een Nederlandse reden in het antwoord en in het dagboek. Loop deze vier punten langs:

1. **Controleer of de World-id klopt (en of niets is gewijzigd):**
   - Komt `--world` uit je commando overeen met de tool die Claude heeft aangeroepen (bijvoorbeeld `--world iridium` voor `iridium.samplesNormaliseren`)?
   - Zijn `transitie`, `notitie`, `rol`, `tijdstip` en `nonce` letterlijk overgenomen zonder extra spaties, aanhalingstekens of herformulering door Claude?
   - Is je lokale `site/worlds/<world>.json` gelijk aan de versie die op de server draait (zelfde `worldHash`)?

2. **Controleer of het tijdstip vers is:**
   - De server accepteert alleen een `tijdstip` dat niet ouder is dan **10 minuten** en niet meer dan **1 minuut** in de toekomst ligt.
   - Duurde het te lang tussen ondertekenen en versturen, of loopt de klok van je computer niet gelijk? Controleer zo nodig je systeemklok en draai `wanderer/teken.js` opnieuw voor een vers tijdstip.

3. **Controleer of de nonce nieuw is:**
   - Elke `nonce` mag per World maar **één keer** worden gebruikt. Ook een geldig ondertekende aanroep die daarna op een World-regel of rol wordt geweigerd, verbruikt zijn nonce.
   - Stuur dezelfde JSON-uitvoer dus nooit nog een keer op, maar maak met `wanderer/teken.js` een nieuwe aanroep met een nieuwe nonce.

4. **Controleer of de sleutel overeenkomt met `001.json`:**
   - Vergelijk de 12-tekens `vingerafdruk` die `wanderer/teken.js` afdrukt met de SHA-256-hash van de publieke sleutel (`publicKey`) in `https://wanderer.greenbanaanas.com/agents/001.json`.
   - Komen ze niet overeen, dan wijst `--sleutel` naar een ander sleutelbestand dan het paspoort van `BANANA-0001`.
   - Houd er rekening mee dat de server `001.json` standaard tot 10 minuten in de cache houdt.

Weigert `wanderer/teken.js` zelf al te starten met een melding over bestandsrechten? Zet dan eerst de rechten goed met `chmod 600 ~/.greenbanaanas/wanderer.pem` en probeer het opnieuw.
