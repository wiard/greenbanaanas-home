# Bitmap als kadaster van Greenbanaanas

*Ontwerp, versie 0.1 (25 december 2026). Nog niets hiervan is gebouwd.*

## Het idee in één zin

Bitmap bepaalt **wie de grond bezit**, Greenbanaanas bepaalt **wat er op die grond mag gebeuren**. Zoals in Nederland het Kadaster eigendom vastlegt en de gemeente het bestemmingsplan: twee lagen, elk met eigen regels, die naar elkaar verwijzen.

## Bitmap in het kort

Bitmap (Bitoshi Blockamoto, juni 2023) ziet elk Bitcoin-blok als een **district** en elke transactie in dat blok als een **parcel**. Wie als eerste `{bloknummer}.bitmap` inscribeert op een sat, bezit dat district. Parcels zijn kinderen van het district en worden genoteerd als `{n}.{bloknummer}.bitmap`. De kaart is *non-arbitrary*: niemand heeft hem verzonnen, hij volgt uit de data van Bitcoin zelf. Blockamoto: "Some inventions are more like discoveries."

## Bitmap in de vier begrippen

### Namespace `bitmap`: het land onder het land

Bitmap is zelf een Namespace, met een grondwet die niemand heeft geschreven maar die uit Bitcoin volgt:

| Grondwetregel van `bitmap` | Bron |
|---|---|
| Een district bestaat voor elk gemijnd blok. | Bitcoin-blokhoogte |
| De eerste geldige inscriptie `{hoogte}.bitmap` is eigenaar. Latere zijn ongeldig. | District-ruleset |
| Een parcel is een transactie in dat blok, genoteerd als `{n}.{hoogte}.bitmap`, en hoort bij het district. | Parcel-ruleset |
| Eigendom volgt de sat: wie de sat met de inscriptie beheert, bezit de grond. | Ordinal-theorie |

In de analogie van von Neumann is dit nog vaster dan firmware: het is de **fysieke adresruimte**. Bloknummer en transactie-index zijn adressen die de hardware oplevert, niet adressen die een besturingssysteem uitdeelt.

### Avatar: identiteit is een sat

Een Avatar bewijst grondbezit door de sat te beheren waarop de district- of parcelinscriptie staat. Daarmee valt grondbezit samen met het principe dat al in de ontologie zit: **identiteit = sat**. De eigenaar van `736113.bitmap` is wie die sat beheert, ongeacht welk GitHub-account of AI-model er op dat moment aan zit.

### World: een gebouw op een parcel

Een World krijgt een nieuw veld:

```json
"perceel": "800.736113.bitmap"
```

Een World is pas **gevestigd** als de beheerder van dat parcel de World-hash erkent. Dat kan op twee manieren, van licht naar zwaar:

1. **Ondertekend:** de beheerder van de parcel-sat tekent de World-hash met de sleutel van die sat. Gratis, maar alleen buiten Bitcoin te controleren.
2. **Geïnscribeerd:** de World-hash wordt als kind-inscriptie op de parcel-sat gezet. Dat kost transactiekosten, maar staat dan voor altijd op Bitcoin: een **bouwvergunning** in steen.

Een nieuwe versie van een World is een nieuwe hash, en dus een nieuwe erkenning. De geschiedenis van het gebouw staat zo op de grond zelf.

### Transitie: twee soorten

| Laag | Transitie | Wie beslist |
|---|---|---|
| Kadaster (`bitmap`) | `claimen`: een district inscriberen | Bitcoin-consensus: wie het eerst is |
| Kadaster | `verdelen`: een parcel inscriberen | Eigenaar van het district |
| Kadaster | `overdragen`: de sat verplaatsen | Eigenaar van de sat |
| Kadaster | `vestigen`: World-hash erkennen op een parcel | Eigenaar van het parcel |
| Kadaster | `verankeren`: Merkle-root van het dagboek op de parcel-sat zetten | Eigenaar van het parcel |
| Leven (`greenbanaanas`) | alle transities van een World, zoals `iridium.samplesNormaliseren()` | De poortwachter, volgens World en grondwet |

Voor kadastertransities is **Bitcoin zelf de poortwachter**. Voor transities in een World is dat de Greenbanaanas-server. Kadastertransities kosten geld, dus **geen agent voert ze uit**: dat doet alleen de eigenaar, met de hand. Dit sluit aan op de bestaande regel dat agents nooit geld bewegen.

## Notatie

Het volledige adres van een handeling wordt:

```
800.736113.bitmap / greenbanaanas::BANANA-0001.iridium.samplesNormaliseren()
```

Lees: op parcel 800 van district 736113, in Namespace greenbanaanas, doet Avatar BANANA-0001 in World iridium de transitie samplesNormaliseren.

## Controle: "if something is claimed, it can be checked"

Bitronaut leest inscripties rechtstreeks uit de witness-data van Bitcoin Core, zonder afhankelijkheid van ord. Daarmee controleert hij:

1. Is `{hoogte}.bitmap` de eerste geldige districtinscriptie?
2. Is `{n}.{hoogte}.bitmap` een geldig kind van dat district, met n kleiner dan het aantal transacties in het blok?
3. Wie beheert nu de sat van het parcel?
4. Staat de World-hash ondertekend of geïnscribeerd op die sat, door die beheerder?
5. Komt de Merkle-root in het dagboek overeen met de laatste verankering op de parcel-sat?

Elke stap is openbaar na te rekenen, zoals nu al met het dagboek in de browser.

## Een botsing in de woorden

De grondwet van Greenbanaanas noemt zijn zes zones al **districten** (studio, thuis, onderweg, …). In Bitmap is een district een Bitcoin-blok. Twee betekenissen voor één woord gaan mis. Voorstel: de zones van Greenbanaanas heten voortaan **wijken**, en "district" blijft voorbehouden aan Bitmap. Een World ligt dan in de wijk *studio*, op parcel `800.736113.bitmap`.

## Eerste kadaster: district 736113

Het eigen district `736113.bitmap` (Hood 365) heeft negen parcels: 800, 821, 844, 858, 867, 868, 871, 876 en 888. Een voorstel voor de eerste vestiging:

| Parcel | World | Wijk |
|---|---|---|
| `800.736113.bitmap` | iridium | studio |
| `821.736113.bitmap` | wifi | thuis |
| `844.736113.bitmap` | tesla | onderweg |

De overige zes parcels blijven vrij voor nieuwe Worlds.

## Fasering

| Fase | Wat | Kost geld |
|---|---|---|
| A, lezen | Veld `perceel` in World-JSON. Bitronaut controleert eigendom van het parcel. bouw.html en studio.html tonen "op parcel X, eigendom gecontroleerd". | Nee |
| B, ondertekenen | De eigenaar tekent World-hashes met de sleutel van de parcel-sat. De server weigert een World zonder geldige handtekening. | Nee |
| C, inscriberen | World-hashes als kind-inscriptie op de parcel-sats. | Ja, alleen door de eigenaar |
| D, verankeren | De Merkle-root van het dagboek periodiek op de parcel-sat, naast of in plaats van OpenTimestamps. | Ja, alleen door de eigenaar |

## Open vragen

- **Concurrerende parcelstandaarden.** Naast de oorspronkelijke parcel-ruleset bestaan uitbreidingen zoals BLIS. Welke erkent de grondwet van `bitmap`?
- **Sleutelbeheer.** Tekenen met de sleutel van een parcel-sat betekent dat die sleutel ergens beschikbaar is. Die hoort in een wallet van de eigenaar, nooit op een server en nooit bij een agent.
- **Privacy.** De koppeling tussen een GitHub-login en een sat mag nergens publiek worden vastgelegd.
- **Controle van de parcels.** Het is nog na te gaan of 800 tot en met 888 binnen het aantal transacties van blok 736113 vallen, en of ze correct als kind van het district zijn geïnscribeerd.
