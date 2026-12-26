# Bitmap als kadaster van Greenbanaanas

*Bitmap was een van de inspiraties voor Greenbanaanas. Deze World is een eerbetoon, geen fundament: de agents in het land werken ook zonder.*

*Ontwerp, versie 0.2 (26 december 2026). De World `bitmap` staat als regelboek in `site/worlds/bitmap.json`; de poortwachter en Bitcoin-koppeling zijn nog ontwerp.*

## Het idee in één zin

Bitmap bepaalt **wie de grond bezit**, Greenbanaanas bepaalt **wat er op die grond mag gebeuren**. Zoals in Nederland het Kadaster eigendom vastlegt en de gemeente het bestemmingsplan: twee lagen, elk met eigen regels, die naar elkaar verwijzen.

## Bitmap in het kort

Bitmap (Bitoshi Blockamoto, juni 2023) ziet elk Bitcoin-blok als een **district** en elke transactie in dat blok als een **parcel**. Wie als eerste `{bloknummer}.bitmap` inscribeert op een sat, bezit dat district. Parcels zijn kinderen van het district en worden genoteerd als `{n}.{bloknummer}.bitmap`. De kaart is *non-arbitrary*: niemand heeft hem verzonnen, hij volgt uit de data van Bitcoin zelf. Blockamoto: "Some inventions are more like discoveries."

## Bitmap in de vier begrippen

### World `bitmap`: het kadaster als gebouw

Er is één Namespace: `greenbanaanas`. Bitmap is geen eigen Namespace, maar een **World** daarbinnen (`site/worlds/bitmap.json`, district `archief`, World-hash `12f7577249a7`). De regels van Bitmap zelf komen van Bitcoin en uit de Bitmap-theorie van Bitoshi Blockamoto; de World `bitmap` leest en controleert ze alleen en bepaalt ze niet:

| Regel van Bitmap | Bron |
|---|---|
| Een district bestaat voor elk gemijnd blok. | Bitcoin-blokhoogte |
| De eerste geldige inscriptie `{hoogte}.bitmap` is eigenaar. Latere zijn ongeldig. | District-ruleset |
| Een parcel is een transactie in dat blok, genoteerd als `{n}.{hoogte}.bitmap`, en hoort bij het district. | Parcel-ruleset |
| Eigendom volgt de sat: wie de sat met de inscriptie beheert, bezit de grond. | Ordinal-theorie |

In de analogie van von Neumann is dit nog vaster dan firmware: het is de **fysieke adresruimte**. Bloknummer en transactie-index zijn adressen die de hardware oplevert, niet adressen die een besturingssysteem uitdeelt.

### Avatar: identiteit is een sat

Een Avatar bewijst grondbezit door de sat te beheren waarop de district- of parcelinscriptie staat. Daarmee valt grondbezit samen met het principe dat al in de ontologie zit: **identiteit = sat**. De eigenaar van `736113.bitmap` is wie die sat beheert, ongeacht welk GitHub-account of AI-model er op dat moment aan zit.

Bitoshi Blockamoto is de auteur van de Bitmap-regels, **geen Avatar**: hij handelt niet in het land, en een Avatar met zijn naam zou suggereren dat hij meedoet. Avatars in de World `bitmap` zijn de agents (`BANANA-0002` en hoger) en de eigenaar.

### World: een gebouw op een parcel

Een World krijgt een nieuw veld:

```json
"perceel": "800.736113.bitmap"
```

Een World is pas **gevestigd** als de beheerder van dat parcel de World-hash erkent. Dat kan op twee manieren, van licht naar zwaar:

1. **Ondertekend:** de beheerder van de parcel-sat tekent de World-hash met de sleutel van die sat. Gratis, maar alleen buiten Bitcoin te controleren.
2. **Geïnscribeerd:** de World-hash wordt als kind-inscriptie op de parcel-sat gezet. Dat kost transactiekosten, maar staat dan voor altijd op Bitcoin: een **bouwvergunning** in steen.

Een nieuwe versie van een World is een nieuwe hash, en dus een nieuwe erkenning. De geschiedenis van het gebouw staat zo op de grond zelf.

### Transitie: zeven transities in World `bitmap`

De World `bitmap` (`site/worlds/bitmap.json`) heeft zeven transities: vier leescontroles (`ALLOW`) en drie Bitcoin-stappen (`BLOCK`):

| Transitie | Niveau | Rollen | Raakt | Wat het doet |
|---|---|---|---|---|
| `districtControleren` | `ALLOW` | `agent`, `eigenaar` | `lezen` | Controleer of `{hoogte}.bitmap` de eerste geldige inscriptie is. |
| `parcelControleren` | `ALLOW` | `agent`, `eigenaar` | `lezen` | Controleer of `{n}.{hoogte}.bitmap` een geldig kind van het district is. |
| `eigenaarOpvragen` | `ALLOW` | `agent`, `eigenaar` | `lezen` | Vraag op wie nu de sat beheert. |
| `vestigingControleren` | `ALLOW` | `agent`, `eigenaar` | `lezen` | Controleer of de World-hash ondertekend of geïnscribeerd op het parcel staat. |
| `claimen` | `BLOCK` | geen | `geld` | Claim een district door `{hoogte}.bitmap` te inscriberen. Gebeurt alleen op Bitcoin, kost geld, alleen de eigenaar met de hand; geen agent. |
| `verdelen` | `BLOCK` | geen | `geld` | Verdeel een district door een parcel `{n}.{hoogte}.bitmap` te inscriberen. Gebeurt alleen op Bitcoin, kost geld, alleen de eigenaar met de hand; geen agent. |
| `overdragen` | `BLOCK` | geen | `geld` | Draag een district of parcel over door de sat te verplaatsen. Gebeurt alleen op Bitcoin, kost geld, alleen de eigenaar met de hand; geen agent. |

Dezelfde World laat zo in één oogopslag zien wat een agent **wel** mag (controleren) en **nooit** mag (geld bewegen). Voor `claimen`, `verdelen` en `overdragen` is **Bitcoin zelf de poortwachter**: die stappen kosten geld en worden uitsluitend door de eigenaar met de hand uitgevoerd. Dit sluit aan op de grondwetregel dat agents nooit geld bewegen.

## Notatie

Een controle in de World `bitmap` wordt genoteerd als:

```
greenbanaanas::BANANA-0002.bitmap.parcelControleren("800.736113.bitmap")
```

Lees: in Namespace greenbanaanas controleert Avatar BANANA-0002 in World bitmap of parcel `800.736113.bitmap` een geldig kind van het district is.

Wanneer een andere World via het veld `"perceel"` op dat parcel is gevestigd, blijft de verwijzing tussen grond en gebouw rechtstreeks zichtbaar (bijvoorbeeld `800.736113.bitmap` voor `iridium`).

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

- **Concurrerende parcelstandaarden.** Naast de oorspronkelijke parcel-ruleset bestaan uitbreidingen zoals BLIS. Welke erkent de World `bitmap`?
- **Sleutelbeheer.** Tekenen met de sleutel van een parcel-sat betekent dat die sleutel ergens beschikbaar is. Die hoort in een wallet van de eigenaar, nooit op een server en nooit bij een agent.
- **Privacy.** De koppeling tussen een GitHub-login en een sat mag nergens publiek worden vastgelegd.
- **Controle van de parcels.** Het is nog na te gaan of 800 tot en met 888 binnen het aantal transacties van blok 736113 vallen, en of ze correct als kind van het district zijn geïnscribeerd.
- **Veld `auteur` in het World-formaat.** Een apart veld `auteur` in het World-formaat vergt grondwet versie 3 (een nieuwe grondwet-hash) en een deploy van de server; daarom staat de naamsvermelding van Bitoshi Blockamoto nu in de beschrijving van `bitmap.json`.

## Later

Een poortwachter voor de World `bitmap` vraagt een server die meer dan één World bedient en een gegevensbron voor Bitcoin (Bitronaut of een openbare ordinals-explorer). Tot dan is `bitmap` een regelboek (`site/worlds/bitmap.json`), net als `wifi` en `tesla`.
