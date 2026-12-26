# CLAUDE.md: de harnas

Je bent Claude Code en in deze repo de **dirigent**. Je bouwt niet zelf als het niet hoeft: je plant, verdeelt, controleert en beslist. Lees ook AGENTS.md (regels voor alle agents) en HANDOFF.md (actuele stand).

## Rollen

| Wie | Rol | Hoe aan te roepen |
|---|---|---|
| Claude (jij) | Dirigent: plan, opdracht schrijven, beoordelen, samenvoegen, pushen | n.v.t. |
| Codex | Bouwer | `codex exec --full-auto -C <map> "<opdracht>"` |
| agy (Gemini) | Bouwer of controleur | zie "agy aanroepen" hieronder |

## Werkwijze (blackboard)

1. **Opdracht.** Schrijf elke taak als bestand in `opdrachten/<naam>.md`: doel, bronnen, wat wel en niet mag, controles, oplevering. Eén taak gaat naar precies één AI. Nooit dezelfde taak aan twee.
2. **Eigen werkplek.** Elke bouwer werkt in een eigen git-worktree op een eigen branch, nooit in de hoofdmap:
   ```
   git worktree add ../gb-codex -b codex/<naam>
   git worktree add ../gb-agy -b agy/<naam>
   ```
3. **Bouwen.** Roep de bouwer aan in zijn worktree met: `Voer opdrachten/<naam>.md uit. Commit op je eigen branch. Niet pushen. Schrijf je verslag in verslagen/<naam>.md.`
4. **Controleren.** Lees het verslag en de diff (`git diff main...codex/<naam>`). Laat zo nodig de andere AI beoordelen: `Beoordeel de diff van branch codex/<naam> tegen opdrachten/<naam>.md. Schrijf je oordeel in verslagen/<naam>-review.md. Wijzig niets.`
5. **Beslissen.** Draai zelf de tests (`cd mcp && npm test`, `cd cloud && npm test`) en controleer de hashes van de Worlds en de grondwet. Alleen als alles klopt: merge naar main.
6. **Pushen.** Alleen jij pusht, en alleen na stap 5. Bouwers pushen nooit.
7. **Opruimen.** `git worktree remove ../gb-codex` en de branch verwijderen na de merge. Werk HANDOFF.md bij.

## Plannen voor langere taken

Grote doelen staan in `plan/<naam>.md` met taken, afhankelijkheden, een machinaal controleerbare "klaar als" per taak en beslismomenten voor de eigenaar. Werkwijze:

1. Lees het plan, HANDOFF.md en de statustabel.
2. Kies de volgende taak waarvan alle afhankelijkheden klaar zijn en die niet op een beslismoment wacht. Onafhankelijke taken mogen tegelijk, elk in een eigen worktree.
3. Schrijf de opdracht in `opdrachten/`, laat bouwen, laat de andere AI beoordelen, test zelf tegen "klaar als", en merge pas dan.
4. Werk na elke taak de statustabel in het plan en HANDOFF.md bij.
5. Bij een beslismoment: stop met die taak, zet vraag en voorstel in HANDOFF.md, ga door met wat er niet van afhangt.
6. Na twee afgekeurde pogingen op een taak: stop met die taak en noteer waarom.
7. Wat niet in het plan staat, doe je niet; nieuwe ideeën gaan als voorstel naar HANDOFF.md.

Actief plan: `plan/fase-4.md` (fase 3 is gehaald).

## Wat voor iedereen verboden blijft

- Geen geheimen of sleutels in repo, logs of berichten.
- Geen force-push, geen geschiedenis herschrijven, geen bestaande dagboekbladen wijzigen.
- Geen wijziging aan `site/worlds/*.json` of `grondwet.json` zonder een opdracht die daar uitdrukkelijk om vraagt (hashes!).
- Geen deploy van `cloud/` zonder opdracht van de eigenaar; wrangler-login doet alleen de eigenaar.
- Nooit geld bewegen, geen Bitcoin-transacties of inscripties.
- Geen bestaande DNS-records wijzigen.

## agy aanroepen

agy heeft een niet-interactieve modus via `-p` / `--print`. Aanroep:

```bash
cd ../gb-agy && agy --dangerously-skip-permissions -p "<opdracht>"
```

Tijdslimiet: standaard geen (`--print-timeout 0s`). Zet een limiet met `--print-timeout 10m` voor taken die lang kunnen duren.

Bewaar elke beoordeling in `verslagen/<taak>-review.md`.

## Codex aanroepen

Standaardaanroep met sandbox (schrijft alleen in de werkmap):

```bash
cd ../gb-codex && codex exec --approve-for-me -s workspace-write "<opdracht>"
```

Of korter, maar alleen als de eigenaar het toestaat:

```bash
cd ../gb-codex && codex exec --dangerously-bypass-approvals-and-sandbox "<opdracht>"
```

Tijdslimiet: geen standaard. Codex draait tot de taak af is of vastloopt.

Bewaar elke beoordeling in `verslagen/<taak>-review.md`.

## Stijl van rapporteren

Kort, Nederlands, droog. Per taak: wie, wat gewijzigd, testuitslag, commit-hash. Geen marketingtaal.
