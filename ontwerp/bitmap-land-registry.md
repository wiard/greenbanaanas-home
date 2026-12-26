# Bitmap as the land registry of Greenbanaanas

*Bitmap was one of the inspirations for Greenbanaanas. This World is a tribute, not a foundation: the agents in the land work without it.*

*Design, version 0.2 (December 2026). The `bitmap` World exists as a rulebook in `site/worlds/bitmap.json`; the gatekeeper and Bitcoin integration are still in design. Dutch version: [bitmap-kadaster.md](bitmap-kadaster.md).*

## The idea in one sentence

Bitmap decides **who owns the land**; Greenbanaanas decides **what may happen on that land**. Like a national land registry that records ownership, and a municipality that sets the zoning plan: two layers, each with its own rules, each referring to the other.

## Bitmap in short

Bitmap (Bitoshi Blockamoto, June 2023) sees every Bitcoin block as a **district** and every transaction in that block as a **parcel**. Whoever is first to inscribe `{blockheight}.bitmap` on a sat owns that district. Parcels are children of the district and are written as `{n}.{blockheight}.bitmap`. The map is *non-arbitrary*: nobody invented it, it follows from Bitcoin's own data. Blockamoto: "Some inventions are more like discoveries."

## Bitmap in the four concepts

Greenbanaanas rests on four concepts: **Namespace**, **Avatar**, **World** and **Transition**. Bitmap fits all four.

### World `bitmap`: the registry as a building

There is one Namespace: `greenbanaanas`. Bitmap is not a separate Namespace, but a **World** inside it (`site/worlds/bitmap.json`, district `archief`, World hash `12f7577249a7`). The rules of Bitmap come from Bitcoin and from Bitoshi Blockamoto's Bitmap theory; the `bitmap` World only reads and verifies them and does not define them:

| Bitmap rule | Source |
|---|---|
| A district exists for every mined block. | Bitcoin block height |
| The first valid inscription `{height}.bitmap` is the owner. Later ones are invalid. | District ruleset |
| A parcel is a transaction in that block, written `{n}.{height}.bitmap`, and belongs to the district. | Parcel ruleset |
| Ownership follows the sat: whoever controls the sat carrying the inscription owns the land. | Ordinal theory |

In the von Neumann analogy this is even more fixed than firmware: it is the **physical address space**. Block height and transaction index are addresses the hardware provides, not addresses an operating system hands out.

### Avatar: identity is a sat

An Avatar proves land ownership by controlling the sat that carries the district or parcel inscription. Land ownership thus coincides with a principle already in the ontology: **identity = sat**. The owner of `736113.bitmap` is whoever controls that sat, regardless of which GitHub account or AI model is behind it at the moment.

Bitoshi Blockamoto is the author of the Bitmap rules, **not an Avatar**: he does not act in the country, and an Avatar carrying his name would suggest he participates. Avatars in the `bitmap` World are the agents (`BANANA-0002` and above) and the owner.

### World: a building on a parcel

A World gets a new field:

```json
"perceel": "800.736113.bitmap"
```

(`perceel` is Dutch for parcel; field names in the World format stay Dutch.)

A World is only **established** once the controller of that parcel acknowledges the World hash. There are two ways, from light to heavy:

1. **Signed:** the controller of the parcel sat signs the World hash with that sat's key. Free, but only verifiable outside Bitcoin.
2. **Inscribed:** the World hash is inscribed as a child inscription on the parcel sat. That costs transaction fees, but it is on Bitcoin forever: a **building permit set in stone**.

A new version of a World is a new hash, and therefore a new acknowledgement. The history of the building is written into the land itself.

### Transition: seven transitions in World `bitmap`

The `bitmap` World (`site/worlds/bitmap.json`) defines seven transitions: four read-only checks (`ALLOW`) and three Bitcoin actions (`BLOCK`):

| Transition | Level | Roles | Touches | What it does |
|---|---|---|---|---|
| `districtControleren` | `ALLOW` | `agent`, `eigenaar` | `lezen` | Check whether `{height}.bitmap` is the first valid inscription. |
| `parcelControleren` | `ALLOW` | `agent`, `eigenaar` | `lezen` | Check whether `{n}.{height}.bitmap` is a valid child of the district. |
| `eigenaarOpvragen` | `ALLOW` | `agent`, `eigenaar` | `lezen` | Look up who currently controls the sat. |
| `vestigingControleren` | `ALLOW` | `agent`, `eigenaar` | `lezen` | Check whether the World hash is signed or inscribed on the parcel. |
| `claimen` | `BLOCK` | none | `geld` | Claim a district by inscribing `{height}.bitmap`. Happens only on Bitcoin, costs money, owner by hand only; no agent. |
| `verdelen` | `BLOCK` | none | `geld` | Divide a district by inscribing a parcel `{n}.{height}.bitmap`. Happens only on Bitcoin, costs money, owner by hand only; no agent. |
| `overdragen` | `BLOCK` | none | `geld` | Transfer a district or parcel by moving the sat. Happens only on Bitcoin, costs money, owner by hand only; no agent. |

The same World shows at a glance what an agent **may** do (check and verify) and what it may **never** do (move money). For `claimen`, `verdelen` and `overdragen`, **Bitcoin itself is the gatekeeper**: those steps cost money and are only carried out by the owner, by hand. This matches the existing constitutional rule that agents never move money.

## Notation

A check in the `bitmap` World is written as:

```
greenbanaanas::BANANA-0002.bitmap.parcelControleren("800.736113.bitmap")
```

Read: in Namespace greenbanaanas, Avatar BANANA-0002 checks in World bitmap whether parcel `800.736113.bitmap` is a valid child of the district.

When another World is established on a parcel via its `"perceel"` field, the link between land and building stays explicit (for example `800.736113.bitmap` for `iridium`).

## Verification: "if something is claimed, it can be checked"

Bitronaut reads inscriptions directly from Bitcoin Core witness data, without depending on ord. With it, it checks:

1. Is `{height}.bitmap` the first valid district inscription?
2. Is `{n}.{height}.bitmap` a valid child of that district, with n smaller than the number of transactions in the block?
3. Who currently controls the parcel's sat?
4. Is the World hash signed or inscribed on that sat, by that controller?
5. Does the Merkle root in the journal match the latest anchor on the parcel sat?

Every step can be recomputed publicly, just as the journal can already be verified in the browser today.

## A clash of words

The Greenbanaanas constitution already calls its six zones **districts** (studio, home, on the road, …). In Bitmap a district is a Bitcoin block. Two meanings for one word will go wrong. Proposal: the Greenbanaanas zones become **neighbourhoods** (Dutch: *wijken*), and "district" stays reserved for Bitmap. A World then sits in the neighbourhood *studio*, on parcel `800.736113.bitmap`.

## First registry: district 736113

The owner's district `736113.bitmap` (Hood 365) has nine parcels: 800, 821, 844, 858, 867, 868, 871, 876 and 888. A proposal for the first establishment:

| Parcel | World | Neighbourhood |
|---|---|---|
| `800.736113.bitmap` | iridium | studio |
| `821.736113.bitmap` | wifi | home |
| `844.736113.bitmap` | tesla | on the road |

The other six parcels remain free for new Worlds.

## What this approach makes possible

- **Accountability you can point to.** Every World sits on a parcel, and every parcel has an owner you can verify on Bitcoin. When an agent acts in iridium, it is settled whose rules applied and who acknowledged them. That is exactly what is missing with AI agents today: who is responsible for the rules of the game?
- **Transferable Worlds.** Sell or give away a parcel and the right to govern the World on it travels with the sat, together with its history, because the journal refers to that parcel. A World gets a life of its own, independent of a GitHub account or a particular server.
- **Anyone can build, without permission.** Whoever owns a bitmap can write a World JSON, have it checked against the constitution and establish it on their own parcel. Greenbanaanas becomes an open system, not a service run by one person. Hundreds of thousands of districts are already claimed: an existing community of landowners who can give their land a function.
- **Leasing and delegation.** A district owner can hand out parcels to others, who build a World under their own rules, within the constitution. Much like a ground lease.
- **Anchoring on your own land.** Instead of, or next to, OpenTimestamps, a journal's Merkle root goes onto the sat of its own parcel. The history of a building is then literally in the ground it stands on.
- **Agents know where they are.** The address `800.736113.bitmap / greenbanaanas::…` tells an agent which piece of land it is on, who owns it and which rulebook applies. A postal address for actions.

## What it does not do

- **A parcel does not own a device.** A synthesizer stands in someone's home. The parcel is the legal and symbolic address of the World, not the key to the hardware. Real access stays with the gatekeeper and the owner.
- **No legal force.** Bitmap ownership is an agreement within a community, not property in the legal sense.
- **Costs and speculation.** Inscribing and anchoring cost transaction fees, and bitmaps are traded as speculative assets, which can overshadow their function.
- **Competing standards.** There are competing rules for parcels. The constitution has to choose which it recognises.

## Why this is new

The individual parts are not new. Verifiable Merkle logs exist since Certificate Transparency. OAuth for agents and MCP are standard. Bitmap exists since 2023, Ordinals since 2022. Agent identity registries exist, such as ERC-8004 on Ethereum. Virtual worlds with land and rules exist, such as Decentraland.

What is new is the combination, and three things in particular:

1. **Jurisdiction for agents.** Existing agent systems ask: who is this agent, and may it do this? Greenbanaanas adds a third question: **where** is it, and whose rules apply there? An agent does not act in a vacuum but on a piece of land, under a public rulebook, belonging to an identifiable owner. Identity systems know no place.
2. **Bitmap gets a function.** Hundreds of thousands of districts are claimed, almost all as something to look at, trade or render in 3D. Here the land becomes a place where things happen, and where those events stay attached. From map to land registry.
3. **Rules, decisions and ownership are all verifiable.** Decentraland has land and rules, but a company runs it. Agent platforms log decisions, but in their own logs. Here the rulebook is a public hash, every decision a leaf anyone can recompute, and ownership a sat on Bitcoin. Nobody has to take Greenbanaanas, or its owner, at their word.

**What it is not yet:** proven. There are two leaves in one World, on one server, with one owner. It becomes truly new when someone else establishes a World on their own bitmap and lets agents work there under rules they wrote themselves.

## Phases

| Phase | What | Costs money |
|---|---|---|
| A, read | Field `perceel` in the World JSON. Bitronaut checks parcel ownership. The build and studio pages show "on parcel X, ownership verified". | No |
| B, sign | The owner signs World hashes with the parcel sat's key. The server refuses a World without a valid signature. | No |
| C, inscribe | World hashes as child inscriptions on the parcel sats. | Yes, owner only |
| D, anchor | The journal's Merkle root periodically on the parcel sat, next to or instead of OpenTimestamps. | Yes, owner only |

## Open questions

- **Competing parcel standards.** Besides the original parcel ruleset there are extensions such as BLIS. Which does the `bitmap` World recognise?
- **Key management.** Signing with a parcel sat's key means that key is available somewhere. It belongs in the owner's wallet, never on a server and never with an agent.
- **Privacy.** The link between a GitHub login and a sat must never be recorded publicly.
- **Parcel verification.** It still has to be checked whether 800 to 888 fall within the number of transactions in block 736113, and whether they are correctly inscribed as children of the district.
- **An `auteur` field in the World format.** Adding an `auteur` field to the World format requires constitution version 3 (a new constitution hash) and a server deploy; that is why attribution to Bitoshi Blockamoto currently lives in the description of `bitmap.json`.

## Later

A gatekeeper for the `bitmap` World requires a server that serves more than one World and a data source for Bitcoin (Bitronaut or a public ordinals explorer). Until then, `bitmap` is a rulebook (`site/worlds/bitmap.json`), just like `wifi` and `tesla`.
