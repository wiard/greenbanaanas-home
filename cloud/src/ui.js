import { GRONDWET, GRONDWET_HASH, WORLD, WORLD_HASH } from './world.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pageShell({ title, eyebrow, heading, bodyHtml, siteOrigin = 'https://greenbanaanas.com' }) {
  return `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0b110f">
<title>${esc(title)} · Greenbanaanas</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--bg:#0b110f;--fg:#f4f6ed;--lime:#caf880;--cyan:#6ff3ff;--line:#ffffff21;--panel:#121c16;--panel2:#0e1712;--edge:#3c4b40;--soft:#b6c1ba;--mut:#8e9e94;--allow:#86ef8d;--allow-bg:#142b19;--allow-bd:#3d844c;--ask:#ffd166;--ask-bg:#2a210e;--ask-bd:#997524;--block:#ff7a6b;--block-bg:#2d1514;--block-bd:#a14239}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.62 system-ui,-apple-system,sans-serif}
.wrap{width:min(90%,900px);margin:0 auto}
a{color:inherit;text-underline-offset:4px}
a:hover,button:hover{color:var(--lime)}
:focus-visible{outline:3px solid var(--lime);outline-offset:3px}
header{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:76px;border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:620;font-size:19px;letter-spacing:-.6px}
.nav{display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:14px}
.nav a{text-decoration:none}
main{padding:40px 0 60px}
.tag{font:500 12px/1.35 ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:1.5px;color:var(--lime);display:flex;align-items:center;gap:10px;margin:0 0 12px}
.tag:before{content:"";width:22px;height:1px;background:currentColor}
h1,h2,h3{font-family:Georgia,'Times New Roman',serif;font-weight:400;line-height:1.08;letter-spacing:-.04em;margin:0}
h1{font-size:clamp(36px,5vw,60px);margin-bottom:16px}
h1 em{color:var(--lime);font-style:normal}
h2{font-size:clamp(24px,3vw,32px);margin-bottom:12px}
p{margin:0;color:var(--soft)}
p+p{margin-top:.85em}
.panel{background:var(--panel);border:1px solid var(--edge);border-radius:20px;padding:clamp(18px,3vw,28px);margin-top:22px}
.box{background:var(--bg);border:1px solid var(--edge);border-radius:14px;padding:14px 16px;margin-top:14px}
code,pre{font-family:ui-monospace,Menlo,monospace;font-size:13.5px;color:var(--cyan);word-break:break-all}
.pill{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 22px;border-radius:50px;border:1px solid #ffffff45;background:transparent;color:var(--fg);font:550 15px/1 system-ui,sans-serif;text-decoration:none;cursor:pointer}
.pill:hover{border-color:var(--lime);color:var(--lime)}
.pill.primary{background:var(--lime);border-color:var(--lime);color:#15200f}
.pill.primary:hover{background:#e1ffab;color:#101a0e}
.pill.danger{border-color:var(--block-bd);color:var(--block);background:var(--block-bg)}
.pill.danger:hover{border-color:var(--block);color:#fff;background:#5e221d}
.row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:18px}
.badge{display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font:600 11px/1.3 ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:1px;border:1px solid var(--edge);color:var(--soft);background:var(--bg)}
.badge.allow{color:var(--allow);background:var(--allow-bg);border-color:var(--allow-bd)}
.badge.ask{color:var(--ask);background:var(--ask-bg);border-color:var(--ask-bd)}
.badge.block{color:var(--block);background:var(--block-bg);border-color:var(--block-bd)}
.list{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-direction:column;gap:12px}
.item{background:var(--panel2);border:1px solid var(--edge);border-left:4px solid var(--ask);border-radius:14px;padding:16px}
.item.done{border-left-color:var(--allow)}
.item.rejected{border-left-color:var(--block)}
input[type=text]{width:100%;max-width:340px;background:var(--bg);color:var(--fg);border:1px solid var(--edge);border-radius:10px;padding:10px 12px;font:inherit}
footer{padding:24px 0 36px;border-top:1px solid var(--line);font-size:14px;color:var(--mut);display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
</head>
<body>
<header class="wrap">
  <a class="brand" href="/">
    <svg width="30" height="30" viewBox="0 0 36 36" aria-hidden="true"><path fill="#caf880" d="M3 9Q14 24 27 9L29 3L33 4L31 10Q32 26 18 30Q4 32 2 11ZM5 14Q16 31 28 13Q14 27 5 14Z" fill-rule="evenodd"/></svg>
    Greenbanaanas MCP
  </a>
  <nav class="nav">
    <a href="${esc(siteOrigin)}/studio.html">De Studio</a>
    <a href="${esc(siteOrigin)}/uitleg.html">Hoe het werkt</a>
    <a href="/goedkeuren">Goedkeuren</a>
  </nav>
</header>
<main class="wrap">
  <p class="tag">${esc(eyebrow)}</p>
  <h1>${heading}</h1>
  ${bodyHtml}
</main>
<footer class="wrap">
  <span>World ${esc(WORLD.id)} · hash ${esc(WORLD_HASH.slice(0, 12))} · grondwet v${esc(GRONDWET.versie)} (${esc(GRONDWET_HASH.slice(0, 12))})</span>
  <a href="${esc(siteOrigin)}/">greenbanaanas.com ↗</a>
</footer>
</body>
</html>`;
}

export function renderLandingPage({ publicOrigin, siteOrigin, aantalBladen, merkleRoot }) {
  const mcpUrl = `${publicOrigin.replace(/\/$/, '')}/mcp`;
  const dagboekUrl = `${publicOrigin.replace(/\/$/, '')}/dagboek/iridium.json`;
  const verankeringenUrl = `${publicOrigin.replace(/\/$/, '')}/dagboek/iridium/verankeringen.json`;
  const bodyHtml = `
    <p>Dit is de cloud-poortwachter voor de World <strong>${esc(WORLD.id)}</strong> (district ${esc(WORLD.district)}) in de namespace <code>${esc(WORLD.namespace)}</code>. Elke aanroep wordt getoetst aan dezelfde grondwet en World-regels als lokaal, draait altijd in <strong>proefmodus</strong> en krijgt een RFC 6962-hash in het openbare dagboek.</p>

    <div class="panel">
      <h2>Sluit een AI-agent aan</h2>
      <p>Gebruik deze Streamable HTTP MCP-URL in een MCP-client zoals Claude (aangepaste connector) of de MCP Inspector. De server gebruikt OAuth 2.1 met GitHub: de eigenaar logt in als <code>eigenaar</code>, andere gebruikers krijgen <code>BANANA-0002</code> en hoger, en <code>BANANA-0001</code> (The Wanderer) vereist een geldige Ed25519-handtekening uit <code>001.json</code>. Je GitHub-naam of e-mailadres komt nooit in het openbare dagboek.</p>
      <div class="box"><code>${esc(mcpUrl)}</code></div>
      <div class="row">
        <a class="pill primary" href="${esc(siteOrigin)}/studio.html">Bekijk live dagboek op /studio.html →</a>
        <a class="pill" href="${esc(siteOrigin)}/uitleg.html">Lees hoe het werkt</a>
        <a class="pill" href="/goedkeuren">Goedkeuren (eigenaar)</a>
      </div>
    </div>

    <div class="panel">
      <h2>Openbare eindpunten</h2>
      <ul class="list">
        <li class="item done">
          <strong>Live dagboek (${esc(aantalBladen)} bladen)</strong>
          <p><a href="/dagboek/iridium.json"><code>${esc(dagboekUrl)}</code></a></p>
          <p style="margin-top:6px;font-size:13px">Actuele Merkle-root: <code>${esc(merkleRoot)}</code></p>
        </li>
        <li class="item done">
          <strong>OpenTimestamps-verankeringen</strong>
          <p><a href="/dagboek/iridium/verankeringen.json"><code>${esc(verankeringenUrl)}</code></a></p>
        </li>
      </ul>
    </div>
  `;
  return pageShell({
    title: 'MCP-server · World iridium',
    eyebrow: 'Fase 2 · Remote MCP-server (proefmodus)',
    heading: 'De Studio in de cloud<em>.</em>',
    bodyHtml,
    siteOrigin
  });
}

export function renderConsentPage({ client, oauthRequest, handle, siteOrigin }) {
  const clientName = client?.clientName || oauthRequest.clientId || 'Onbekende MCP-client';
  const scopes = oauthRequest.scope?.length ? oauthRequest.scope : ['mcp:tools'];
  const bodyHtml = `
    <div class="panel">
      <h2>Toestemming voor ${esc(clientName)}</h2>
      <p>De applicatie <strong>${esc(clientName)}</strong> wil via MCP verbinding maken met de World <code>${esc(WORLD.id)}</code>.</p>
      <div class="box">
        <p><strong>Wat er gebeurt als je doorgaat:</strong></p>
        <p>• Je logt in met GitHub. We slaan alleen je numerieke GitHub-id op: de eigenaar krijgt de identiteit <code>eigenaar</code> (zonder BANANA-nummer) en andere gebruikers krijgen <code>BANANA-0002</code> en hoger. <code>BANANA-0001</code> is gereserveerd voor The Wanderer (Ed25519-paspoort).</p>
        <p>• Je GitHub-naam en e-mailadres worden nooit opgeslagen en verschijnen nooit in het openbare dagboek.</p>
        <p>• Elke aanroep draait in <strong>proefmodus</strong> onder de regels van <code>iridium.json</code> (rol <code>agent</code>, tenzij je de eigenaar bent).</p>
      </div>
      <form method="POST" action="/authorize" class="row">
        <input type="hidden" name="handle" value="${esc(handle)}">
        ${scopes.map((s) => `<input type="hidden" name="scope" value="${esc(s)}">`).join('')}
        <button type="submit" name="decision" value="approve" class="pill primary">Inloggen met GitHub en toestaan</button>
        <button type="submit" name="decision" value="deny" class="pill danger">Weigeren</button>
      </form>
    </div>
  `;
  return pageShell({
    title: 'Toestemming geven',
    eyebrow: 'OAuth 2.1 · Greenbanaanas',
    heading: 'Agent koppelen<em>?</em>',
    bodyHtml,
    siteOrigin
  });
}

export function renderApprovalPage({
  siteOrigin,
  session,
  openItems = [],
  recentItems = [],
  csrfToken = '',
  melding = '',
  fout = ''
}) {
  if (!session) {
    const bodyHtml = `
      <div class="panel">
        <h2>Alleen voor de eigenaar</h2>
        <p>ASK-verzoeken van de World <code>${esc(WORLD.id)}</code> wachten hier op menselijke goedkeuring, buiten elke AI-agent om. Log in met het GitHub-account van de eigenaar.</p>
        ${fout ? `<div class="box" style="border-color:var(--block-bd);color:var(--block)">${esc(fout)}</div>` : ''}
        <div class="row">
          <a class="pill primary" href="/goedkeuren/login">Inloggen met GitHub</a>
          <a class="pill" href="${esc(siteOrigin)}/studio.html">Terug naar de Studio</a>
        </div>
      </div>
    `;
    return pageShell({
      title: 'Goedkeuren',
      eyebrow: 'Menselijke controle · ASK-wachtrij',
      heading: 'Goedkeuren als eigenaar<em>.</em>',
      bodyHtml,
      siteOrigin
    });
  }

  const openHtml =
    openItems.length === 0
      ? `<p style="margin-top:12px">Er staan op dit moment geen openstaande ASK-verzoeken in de wachtrij.</p>`
      : `<ul class="list">${openItems
          .map(
            (item) => `
          <li class="item">
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
              <code>${esc(item.id)} · greenbanaanas::${esc(item.avatar)}.${esc(WORLD.id)}.${esc(item.transitie)}()</code>
              <span class="badge ask">Wacht</span>
            </div>
            <p style="margin-top:8px">Aangevraagd op <strong>${esc(item.aangemaakt_op)}</strong> met rol <code>${esc(item.rol)}</code>.</p>
            ${item.notitie ? `<p style="margin-top:4px">Notitie: ${esc(item.notitie)}</p>` : ''}
            <div class="row">
              <form method="POST" action="/goedkeuren" style="display:inline-flex;gap:10px;align-items:center">
                <input type="hidden" name="csrf" value="${esc(csrfToken)}">
                <input type="hidden" name="verzoekId" value="${esc(item.id)}">
                <button type="submit" name="actie" value="goedkeuren" class="pill primary">Goedkeuren</button>
              </form>
              <form method="POST" action="/goedkeuren" style="display:inline-flex;gap:10px;align-items:center;flex-wrap:wrap">
                <input type="hidden" name="csrf" value="${esc(csrfToken)}">
                <input type="hidden" name="verzoekId" value="${esc(item.id)}">
                <input type="text" name="reden" maxlength="160" placeholder="Reden (optioneel)" aria-label="Reden voor afwijzing">
                <button type="submit" name="actie" value="afwijzen" class="pill danger">Afwijzen</button>
              </form>
            </div>
          </li>`
          )
          .join('')}</ul>`;

  const recentHtml =
    recentItems.length === 0
      ? ''
      : `<div class="panel">
          <h2>Recent afgehandeld</h2>
          <ul class="list">${recentItems
            .map(
              (item) => `
            <li class="item ${item.status === 'goedgekeurd' ? 'done' : 'rejected'}">
              <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
                <code>${esc(item.id)} · ${esc(item.avatar)} · .${esc(item.transitie)}()</code>
                <span class="badge ${item.status === 'goedgekeurd' ? 'allow' : 'block'}">${esc(item.status)}</span>
              </div>
              <p style="margin-top:6px;font-size:14px">Beslist op ${esc(item.beslist_op)} door ${esc(item.beslist_door || 'eigenaar')}${item.afwijs_reden ? ` — ${esc(item.afwijs_reden)}` : ''}</p>
            </li>`
            )
            .join('')}</ul>
        </div>`;

  const bodyHtml = `
    <p>Ingelogd als <strong>${esc(session.avatarId || 'eigenaar')}</strong>. Alleen jij kunt openstaande ASK-stappen goedkeuren of afwijzen. <a href="/goedkeuren/logout">Uitloggen</a></p>
    ${melding ? `<div class="box" style="border-color:var(--allow-bd);color:var(--allow)">${esc(melding)}</div>` : ''}
    ${fout ? `<div class="box" style="border-color:var(--block-bd);color:var(--block)">${esc(fout)}</div>` : ''}
    <div class="panel">
      <h2>Openstaande ASK-verzoeken (${openItems.length})</h2>
      ${openHtml}
    </div>
    ${recentHtml}
  `;
  return pageShell({
    title: 'Goedkeuren',
    eyebrow: 'Menselijke controle · ASK-wachtrij',
    heading: 'Goedkeuren als eigenaar<em>.</em>',
    bodyHtml,
    siteOrigin
  });
}

export function renderErrorPage({ title, heading, message, siteOrigin }) {
  return pageShell({
    title,
    eyebrow: 'Melding',
    heading: `${esc(heading)}<em>.</em>`,
    bodyHtml: `<div class="panel"><p>${esc(message)}</p><div class="row"><a class="pill" href="/">Terug naar start</a></div></div>`,
    siteOrigin
  });
}
