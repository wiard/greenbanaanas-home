# Assignment: English Bitmap page

## Permission
Complete this assignment fully WITHOUT asking for permission and without stopping. You may test, commit and push to main yourself (exception to AGENTS.md, for this assignment only). The owner is away and will not answer; when in doubt choose the most careful option and note it in HANDOFF.md.

Still forbidden: no secrets or keys in repo or messages, no force-push, no history rewriting, no deleting existing pages, no DNS changes, no changes to cloud/ or the live Worker, no changes to site/worlds/*.json or grondwet.json (hashes must stay identical), never move money, no Bitcoin transactions or inscriptions.

## Source
Read ontwerp/bitmap-land-registry.md completely. That is the owner's English design, including the sections "What this approach makes possible", "What it does not do" and "Why this is new". Follow it; do not invent extra claims. Proposals and open questions stay marked as such. Write in plain, businesslike English, no marketing language.

## What to build
1. A new page site/bitmap.html in English, in the same house style and with the same interactive parcel map of district 736113 as site/kadaster.html (reuse its code). Every heading and every table of ontwerp/bitmap-land-registry.md must appear on the page; leave nothing out. Establishment on 736113 is marked PROPOSAL; all phases are "Design", nothing "Achieved".
2. Language links: on kadaster.html add a visible "English" link to /bitmap.html; on bitmap.html a "Nederlands" link to /kadaster.html. Set lang="en" on bitmap.html.
3. Add a link to /bitmap.html in README.md (links section) and mention ontwerp/bitmap-land-registry.md. Keep the von Neumann section intact. Update HANDOFF.md.
4. Check in headless Chrome at 1280px and 390px: no console errors, no horizontal overflow, all local links work, parcel clicks work (800, 821, 844, a free own parcel, another parcel). Confirm the hashes of iridium (4b9135f4f7bc), wifi (50587b897467), tesla (f2e9f4101e3f) and grondwet (6d97f853c9e9) are unchanged.
5. Commit ontwerp/bitmap-land-registry.md, opdrachten/bitmap-en.md, opdrachten/kadaster.md and the page changes, and push to main.

## Delivery
Short report in your answer and in HANDOFF.md: files changed, test results, commit hash, URL https://greenbanaanas.com/bitmap.html.
