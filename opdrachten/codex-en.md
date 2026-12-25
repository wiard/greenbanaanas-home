# Assignment for Codex: an English front door

## Permission
Complete this assignment fully WITHOUT asking for permission and without stopping. You may test, commit and push to main yourself (exception to AGENTS.md, for this assignment only).

Another agent (agy) may be working in this repo at the same time on site/bitmap.html, site/kadaster.html, README.md and HANDOFF.md. Do NOT touch those files. Before pushing run `git pull --rebase origin main`; if that gives a conflict, stop, do not force anything, and report.

Still forbidden: no secrets or keys in repo or messages, no force-push, no rewriting pushed history, no deleting existing pages, no DNS changes, no changes to cloud/, core/, mcp/ or the live Worker, no changes to site/worlds/*.json or grondwet.json, never move money, no Bitcoin transactions.

## Goal
Greenbanaanas is Dutch-only, except the coming Bitmap page. Build one English page that explains the whole project to an international visitor: site/en.html.

## Sources (translate and condense, do not invent)
- README.md: the opening paragraph, the ontology table, and the full von Neumann section ("Een computer van von Neumann, met geheugen voor wat er gebeurd is", including "Wat von Neumann niet heeft", "De vervangbare processor" and "Stap voor stap").
- site/uitleg.html: how a call flows (agent, gatekeeper, World + constitution, ALLOW/ASK/BLOCK, human approval, journal).
- site/studio.html: the live journal and "verify yourself".
- HANDOFF.md (read only): current status of phase 1, 2, 2b, 2c.
Only state what these sources state. Keep proposals marked as proposals.

## Content of site/en.html, in this order
1. One-paragraph summary: Greenbanaanas is an open land for AI agents; every agent logs in and gets its own identity; every building (a World) has a public rulebook; for every action a gatekeeper decides: allow, ask a human, or block; everything goes into a public journal anyone can recompute, anchored on Bitcoin.
2. The four concepts (Namespace, Avatar, World, Transition) with the notation greenbanaanas::BANANA-0001.iridium.samplesNormaliseren().
3. "A von Neumann computer that remembers": the mapping table and the closing line "von Neumann made the program into data; Greenbanaanas makes history into proof."
4. How one action flows (a simple diagram in SVG or CSS, matching the one on studio.html).
5. Live status: fetch https://mcp.greenbanaanas.com/dagboek/iridium.json in the browser (CORS is enabled) and show number of leaves, Merkle root (short) and the latest call; on failure show a plain fallback text, never fake numbers.
6. Roles: owner (no BANANA number), BANANA-0001 = The Wanderer (Ed25519 signature required), other agents BANANA-0002 and up.
7. Links: /bitmap.html (Bitmap as land registry, may not exist yet; link anyway), /studio.html, /worlds/, the MCP endpoint https://mcp.greenbanaanas.com/mcp, and wanderer.greenbanaanas.com.
8. An honest "where we are" section from HANDOFF.md: proefmodus (dry-run), no real device yet, next step Bitcoin anchoring via OpenTimestamps.

## Style
Same house style as index.html and studio.html (home.css variables: --bg #0b110f, --fg #f4f6ed, --lime #caf880, Georgia headings, monospace eyebrows). lang="en". Plain, businesslike English, no marketing language. Mobile and desktop.

## Links into the page
Add one small "English" link to /en.html in the navigation of site/index.html only (keep everything else on the homepage intact, including the hidden #ridges element used by home.js). No other existing files.

## Checks
Headless Chrome at 1280px and 390px: no console errors, no horizontal overflow, all local links work (except /bitmap.html if not yet live), live status renders or shows the fallback. Homepage still works (home.js, dialog closes with Escape).

## Delivery
Commit site/en.html, the index.html change and this assignment file, pull --rebase, push. Report in your answer: files changed, test results, commit hash, URL https://greenbanaanas.com/en.html. Do not write to HANDOFF.md.
