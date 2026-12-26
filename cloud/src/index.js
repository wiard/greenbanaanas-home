import { OAuthProvider, authorizationErrorRedirect } from '@cloudflare/workers-oauth-provider';
import { buildSetCookie, parseCookies, sealPayload, unsealPayload } from './auth-cookie.js';
import { handleMcpRequest } from './mcp-handler.js';
import { dienRootInBijKalender, upgradeOtsBewijs } from './ots.js';
import { StudioWorldDO } from './studio-do.js';
import {
  renderApprovalPage,
  renderConsentPage,
  renderErrorPage,
  renderLandingPage
} from './ui.js';
import { WORLD, WORLDS } from './world.js';

export { StudioWorldDO };

const OWNER_SESSION_COOKIE = '__gb_owner_session';
const OWNER_STATE_COOKIE = '__gb_owner_state';
const OWNER_STATE_PREFIX = 'owner:';

function getOrigins(request, env) {
  const reqOrigin = new URL(request.url).origin;
  const publicOrigin = (env.PUBLIC_ORIGIN || reqOrigin).replace(/\/$/, '');
  const siteOrigin = (env.SITE_ORIGIN || 'https://greenbanaanas.com').replace(/\/$/, '');
  const isSecure = new URL(request.url).protocol === 'https:';
  return { reqOrigin, publicOrigin, siteOrigin, isSecure };
}

function corsHeaders(request, env) {
  const siteOrigin = (env.SITE_ORIGIN || 'https://greenbanaanas.com').replace(/\/$/, '');
  const reqOrigin = request.headers.get('Origin') || '';
  const allowOrigin =
    reqOrigin === siteOrigin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(reqOrigin)
      ? reqOrigin
      : siteOrigin;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin'
  };
}

function htmlHeaders(extra = {}) {
  return new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "frame-ancestors 'none'",
    ...extra
  });
}

function getWorldStub(env, worldId = WORLD.id) {
  return env.STUDIO_WORLD.get(env.STUDIO_WORLD.idFromName(worldId));
}

const DEFAULT_BACKOFF_MS = [1000, 2000, 4000];
const DEFAULT_MAX_RETRY_AFTER_MS = 10000;

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function parseRetryAfterMs(headerValue) {
  if (!headerValue) return null;
  const trimmed = String(headerValue).trim();
  if (!trimmed) return null;
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Math.max(0, Math.round(Number(trimmed) * 1000));
  }
  const parsedDate = Date.parse(trimmed);
  if (Number.isFinite(parsedDate)) {
    return Math.max(0, parsedDate - Date.now());
  }
  return null;
}

function extractGithubErrorMessage(rawText) {
  if (!rawText) return '';
  const trimmed = String(rawText).trim();
  if (!trimmed) return '';
  try {
    const json = JSON.parse(trimmed);
    const parts = [json?.error, json?.error_description, json?.message]
      .map((v) => String(v || '').trim())
      .filter(Boolean);
    if (parts.length > 0) {
      return parts.join(': ').slice(0, 240);
    }
  } catch {
    // Geen JSON (bijv. HTML- of tekstmelding bij 429)
  }
  return trimmed
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
}

/**
 * Wisselt een GitHub OAuth-code in voor een toegangstoken via /login/oauth/access_token.
 * Probeert bij HTTP 429 of 5xx tot 3 keer opnieuw met Retry-After (anders 1s, 2s, 4s).
 * Logt alleen status en Retry-After via console.log — nooit geheimen of tokens.
 */
export async function exchangeCode({
  code,
  redirectUri,
  env,
  fetchFn = fetch,
  sleepFn = defaultSleep,
  maxRetries = 3,
  backoffMs = DEFAULT_BACKOFF_MS,
  maxRetryAfterMs = DEFAULT_MAX_RETRY_AFTER_MS
}) {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    throw new Error('GitHub OAuth-geheimen zijn nog niet geconfigureerd op deze Worker.');
  }

  let lastStatus = 0;
  let lastRetryAfter = null;
  let lastGithubMessage = '';

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const tokenResp = await fetchFn('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'greenbanaanas-mcp/0.1'
      },
      body: new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: redirectUri
      })
    });

    const status = tokenResp.status;
    const retryAfter = tokenResp.headers.get('Retry-After');
    const rawBody = await tokenResp.text();

    console.log(
      JSON.stringify({
        event: 'github_token_exchange',
        attempt: attempt + 1,
        maxAttempts: maxRetries + 1,
        status,
        retryAfter: retryAfter || null
      })
    );

    if (tokenResp.ok) {
      let tokenJson = null;
      try {
        tokenJson = JSON.parse(rawBody);
      } catch {
        throw new Error('Ongeldige JSON-respons van GitHub bij tokenuitwisseling.');
      }
      if (!tokenJson?.access_token) {
        const ghMsg = extractGithubErrorMessage(rawBody) || 'Geen toegangstoken ontvangen van GitHub.';
        throw new Error(`GitHub tokenuitwisseling mislukt: ${ghMsg}`);
      }
      return tokenJson.access_token;
    }

    lastStatus = status;
    lastRetryAfter = retryAfter || null;
    lastGithubMessage = extractGithubErrorMessage(rawBody);

    const isRetryable = status === 429 || (status >= 500 && status <= 599);
    if (isRetryable && attempt < maxRetries) {
      const parsedMs = parseRetryAfterMs(retryAfter);
      const fallbackMs = backoffMs[attempt] ?? backoffMs[backoffMs.length - 1] ?? 4000;
      const waitMs = parsedMs !== null ? Math.min(parsedMs, maxRetryAfterMs) : fallbackMs;
      console.log(
        JSON.stringify({
          event: 'github_token_exchange_retry',
          attempt: attempt + 1,
          status,
          retryAfter: retryAfter || null,
          waitMs
        })
      );
      await sleepFn(waitMs);
      continue;
    }

    break;
  }

  const retryTekst = lastRetryAfter ? `Retry-After: ${lastRetryAfter}` : 'Retry-After: niet opgegeven';
  const meldingTekst = lastGithubMessage ? `GitHub-melding: ${lastGithubMessage}` : 'GitHub-melding: geen details ontvangen';
  const err = new Error(
    `GitHub tokenuitwisseling mislukt na herpogingen (HTTP ${lastStatus}). ${retryTekst}. ${meldingTekst}.`
  );
  err.status = lastStatus;
  err.retryAfter = lastRetryAfter;
  err.githubMessage = lastGithubMessage;
  throw err;
}

async function exchangeGithubCodeForNumericId({
  code,
  redirectUri,
  env,
  fetchFn = fetch,
  sleepFn = defaultSleep
}) {
  const accessToken = await exchangeCode({ code, redirectUri, env, fetchFn, sleepFn });

  const userResp = await fetchFn('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'greenbanaanas-mcp/0.1'
    }
  });
  if (!userResp.ok) {
    const rawUser = await userResp.text();
    const ghMsg = extractGithubErrorMessage(rawUser);
    throw new Error(
      `Ophalen van GitHub-account mislukt (HTTP ${userResp.status})${ghMsg ? `: ${ghMsg}` : ''}.`
    );
  }
  const userJson = await userResp.json();
  const numericId = String(userJson?.id ?? '').trim();
  if (!/^\d+$/.test(numericId)) {
    throw new Error('GitHub gaf geen geldige numerieke gebruikers-id terug.');
  }
  // We bewaren uitsluitend de numerieke id — nooit gebruikersnaam of e-mailadres.
  return numericId;
}

const defaultHandler = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { publicOrigin, siteOrigin, isSecure } = getOrigins(request, env);

    // Fallback voor oudere MCP-clients die root /.well-known/oauth-protected-resource opvragen
    if (url.pathname === '/.well-known/oauth-protected-resource') {
      return Response.json(
        {
          resource: `${publicOrigin}/mcp`,
          authorization_servers: [publicOrigin],
          bearer_methods_supported: ['header'],
          scopes_supported: ['mcp:tools'],
          resource_name: 'Greenbanaanas MCP · World iridium'
        },
        {
          headers: {
            'Cache-Control': 'public, max-age=300',
            'Access-Control-Allow-Origin': '*'
          }
        }
      );
    }

    // 1. Openbare startpagina
    if (url.pathname === '/' && request.method === 'GET') {
      const stub = getWorldStub(env);
      const dagboek = await stub.haalDagboek();
      return new Response(
        renderLandingPage({
          publicOrigin,
          siteOrigin,
          aantalBladen: dagboek.aantalBladen,
          merkleRoot: dagboek.merkleRoot
        }),
        { headers: htmlHeaders() }
      );
    }

    const dagboekMatch = url.pathname.match(/^\/dagboek\/([^/]+?)(?:\.json|\/verankeringen(?:\.json|\/\d+\.ots))$/);
    const worldId = dagboekMatch?.[1];
    if (worldId && !WORLDS.some(({ world }) => world.id === worldId)) {
      return Response.json({ error: `Onbekende World '${worldId}'.` }, {
        status: 404, headers: corsHeaders(request, env)
      });
    }

    // 2. Openbaar live dagboek (CORS voor https://greenbanaanas.com)
    if (worldId && url.pathname === `/dagboek/${worldId}.json`) {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: corsHeaders(request, env) });
      }
      if (request.method !== 'GET') {
        return new Response('Method Not Allowed', { status: 405 });
      }
      const stub = getWorldStub(env, worldId);
      const dagboek = await stub.haalDagboek();
      return new Response(JSON.stringify(dagboek, null, 2) + '\n', {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-cache',
          ...corsHeaders(request, env)
        }
      });
    }

    // 3. OpenTimestamps-verankeringen JSON + .ots-download
    if (worldId && url.pathname === `/dagboek/${worldId}/verankeringen.json`) {
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: corsHeaders(request, env) });
      }
      if (request.method !== 'GET') {
        return new Response('Method Not Allowed', { status: 405 });
      }
      const stub = getWorldStub(env, worldId);
      const data = await stub.haalVerankeringen(publicOrigin);
      return new Response(JSON.stringify(data, null, 2) + '\n', {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-cache',
          ...corsHeaders(request, env)
        }
      });
    }

    const otsMatch = url.pathname.match(/^\/dagboek\/[^/]+\/verankeringen\/(\d+)\.ots$/);
    if (otsMatch && request.method === 'GET') {
      const stub = getWorldStub(env, worldId);
      const item = await stub.haalVerankeringOts(Number(otsMatch[1]));
      if (!item) {
        return new Response('Verankering niet gevonden.', { status: 404 });
      }
      const bytes = Buffer.from(item.otsHex, 'hex');
      return new Response(bytes, {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${worldId}-root-${item.root.slice(0, 12)}.ots"`,
          'Cache-Control': 'public, max-age=300',
          ...corsHeaders(request, env)
        }
      });
    }

    // 4. OAuth 2.1 /authorize (consentpagina -> GitHub)
    if (url.pathname === '/authorize') {
      const oauth = env.OAUTH_PROVIDER;
      if (request.method === 'GET') {
        try {
          const oauthReq = await oauth.parseAuthRequest(request);
          const client = await oauth.lookupClient(oauthReq.clientId);
          const consent = await oauth.beginConsent(oauthReq);
          const headers = new Headers(consent.headers);
          headers.set('Content-Type', 'text/html; charset=utf-8');
          return new Response(
            renderConsentPage({ client, oauthRequest: oauthReq, handle: consent.handle, siteOrigin }),
            { headers }
          );
        } catch (err) {
          return new Response(
            renderErrorPage({
              title: 'Ongeldig autorisatieverzoek',
              heading: 'Autorisatie mislukt',
              message: err?.message || 'Het OAuth-verzoek kon niet worden verwerkt.',
              siteOrigin
            }),
            { status: 400, headers: htmlHeaders() }
          );
        }
      }

      if (request.method === 'POST') {
        try {
          const form = await request.formData();
          const handle = String(form.get('handle') || '');
          const decision = String(form.get('decision') || 'deny');
          if (decision !== 'approve') {
            const denied = await oauth.denyConsent(request, handle);
            const headers = new Headers(denied.headers);
            headers.set('Location', denied.redirectTo);
            return new Response(null, { status: 302, headers });
          }

          const scopes = form.getAll('scope').map(String).filter(Boolean);
          const approved = await oauth.approveConsent(request, handle, {
            scope: scopes.length > 0 ? scopes : ['mcp:tools']
          });

          const { state, headers } = await oauth.beginUpstream(approved.request, {
            data: { startedAt: Date.now() },
            headers: approved.headers
          });
          const callbackUrl = `${publicOrigin}/callback`;
          const ghUrl = new URL('https://github.com/login/oauth/authorize');
          ghUrl.searchParams.set('client_id', env.GITHUB_CLIENT_ID || '');
          ghUrl.searchParams.set('redirect_uri', callbackUrl);
          ghUrl.searchParams.set('state', state);
          // Minimale scope: we hebben alleen de numerieke GitHub-id nodig, geen e-mailadres.
          ghUrl.searchParams.set('scope', '');

          headers.set('Location', ghUrl.toString());
          return new Response(null, { status: 302, headers });
        } catch (err) {
          return new Response(
            renderErrorPage({
              title: 'Fout bij toestemming',
              heading: 'Toestemming verlopen of ongeldig',
              message: err?.message || 'Start de koppeling opnieuw vanuit je MCP-client.',
              siteOrigin
            }),
            { status: 400, headers: htmlHeaders() }
          );
        }
      }
    }

    // 5. Gedeelde GitHub OAuth /callback (voor zowel MCP-clients als /goedkeuren)
    if (url.pathname === '/callback' && request.method === 'GET') {
      const state = url.searchParams.get('state') || '';
      const code = url.searchParams.get('code') || '';
      const ghError = url.searchParams.get('error');
      const callbackUrl = `${publicOrigin}/callback`;

      // 5a. Callback voor de eigenaar-goedkeurpagina (/goedkeuren)
      if (state.startsWith(OWNER_STATE_PREFIX)) {
        const cookies = parseCookies(request);
        const saved = await unsealPayload(cookies[OWNER_STATE_COOKIE], env.COOKIE_ENCRYPTION_KEY);
        if (!saved || saved.state !== state) {
          return new Response(
            renderErrorPage({
              title: 'Sessie ongeldig',
              heading: 'Ongeldige login-status',
              message: 'De login-sessie is verlopen of komt uit een andere browser. Probeer opnieuw in te loggen op /goedkeuren.',
              siteOrigin
            }),
            { status: 400, headers: htmlHeaders() }
          );
        }
        if (ghError || !code) {
          return new Response(
            renderApprovalPage({
              siteOrigin,
              session: null,
              fout: 'Inloggen met GitHub is geannuleerd.'
            }),
            { status: 401, headers: htmlHeaders() }
          );
        }

        try {
          const githubId = await exchangeGithubCodeForNumericId({ code, redirectUri: callbackUrl, env });
          const ownerId = String(env.OWNER_GITHUB_ID || '').trim();
          if (!ownerId || githubId !== ownerId) {
            return new Response(
              renderErrorPage({
                title: 'Geen toegang',
                heading: 'Alleen voor de eigenaar',
                message: 'Dit GitHub-account heeft niet de rol eigenaar. Alleen de eigenaar mag ASK-verzoeken goedkeuren.',
                siteOrigin
              }),
              { status: 403, headers: htmlHeaders() }
            );
          }

          const stub = getWorldStub(env);
          const avatar = await stub.registreerOfHaalAvatar(githubId, ownerId);
          const csrfToken = crypto.randomUUID();
          const sealed = await sealPayload(
            {
              githubId,
              avatarId: avatar.avatarId,
              rol: 'eigenaar',
              csrfToken,
              exp: Date.now() + 2 * 60 * 60 * 1000
            },
            env.COOKIE_ENCRYPTION_KEY
          );

          const headers = new Headers({ Location: `${publicOrigin}/goedkeuren` });
          headers.append(
            'Set-Cookie',
            buildSetCookie(OWNER_SESSION_COOKIE, sealed, { maxAge: 7200, secure: isSecure })
          );
          headers.append(
            'Set-Cookie',
            buildSetCookie(OWNER_STATE_COOKIE, '', { maxAge: 0, secure: isSecure })
          );
          return new Response(null, { status: 302, headers });
        } catch (err) {
          const errStatus = err?.status === 429 ? 429 : 500;
          return new Response(
            renderErrorPage({
              title: 'Login mislukt',
              heading: 'Inloggen met GitHub mislukt',
              message: err?.message || 'Kon het GitHub-account niet controleren.',
              siteOrigin
            }),
            { status: errStatus, headers: htmlHeaders() }
          );
        }
      }

      // 5b. Callback voor MCP OAuth 2.1
      try {
        const oauth = env.OAUTH_PROVIDER;
        const { request: original, headers: clear } = await oauth.finishUpstream(request);
        if (ghError || !code) {
          clear.set('Location', authorizationErrorRedirect(original, 'access_denied'));
          return new Response(null, { status: 302, headers: clear });
        }

        const githubId = await exchangeGithubCodeForNumericId({ code, redirectUri: callbackUrl, env });
        const stub = getWorldStub(env);
        const avatar = await stub.registreerOfHaalAvatar(githubId, env.OWNER_GITHUB_ID || '');

        const { redirectTo } = await oauth.completeAuthorization({
          request: original,
          userId: avatar.avatarId,
          metadata: { avatarId: avatar.avatarId, rol: avatar.rol },
          scope: original.scope?.length ? original.scope : ['mcp:tools'],
          props: {
            avatarId: avatar.avatarId,
            rol: avatar.rol,
            githubId
          }
        });

        clear.set('Location', redirectTo);
        return new Response(null, { status: 302, headers: clear });
      } catch (err) {
        const errStatus = err?.status === 429 ? 429 : 400;
        return new Response(
          renderErrorPage({
            title: 'Callback mislukt',
            heading: 'Koppeling kon niet worden afgerond',
            message: err?.message || 'Probeer opnieuw verbinding te maken vanuit je MCP-client.',
            siteOrigin
          }),
          { status: errStatus, headers: htmlHeaders() }
        );
      }
    }

    // 6. Eigenaar-goedkeurpagina (/goedkeuren, /goedkeuren/login, /goedkeuren/logout)
    if (url.pathname === '/goedkeuren/login' && request.method === 'GET') {
      const state = OWNER_STATE_PREFIX + crypto.randomUUID();
      const sealedState = await sealPayload(
        { state, exp: Date.now() + 10 * 60 * 1000 },
        env.COOKIE_ENCRYPTION_KEY
      );
      const ghUrl = new URL('https://github.com/login/oauth/authorize');
      ghUrl.searchParams.set('client_id', env.GITHUB_CLIENT_ID || '');
      ghUrl.searchParams.set('redirect_uri', `${publicOrigin}/callback`);
      ghUrl.searchParams.set('state', state);
      ghUrl.searchParams.set('scope', '');

      const headers = new Headers({ Location: ghUrl.toString() });
      headers.append(
        'Set-Cookie',
        buildSetCookie(OWNER_STATE_COOKIE, sealedState, { maxAge: 600, secure: isSecure })
      );
      return new Response(null, { status: 302, headers });
    }

    if (url.pathname === '/goedkeuren/logout' && request.method === 'GET') {
      const headers = new Headers({ Location: `${publicOrigin}/goedkeuren` });
      headers.append(
        'Set-Cookie',
        buildSetCookie(OWNER_SESSION_COOKIE, '', { maxAge: 0, secure: isSecure })
      );
      return new Response(null, { status: 302, headers });
    }

    if (url.pathname === '/goedkeuren') {
      const cookies = parseCookies(request);
      const session = await unsealPayload(cookies[OWNER_SESSION_COOKIE], env.COOKIE_ENCRYPTION_KEY);
      const ownerId = String(env.OWNER_GITHUB_ID || '').trim();
      const isValidOwner = Boolean(
        session && session.rol === 'eigenaar' && ownerId && session.githubId === ownerId
      );

      if (!isValidOwner) {
        if (request.method === 'POST') {
          return new Response(
            renderErrorPage({
              title: 'Geen toegang',
              heading: 'Alleen voor de eigenaar',
              message: 'Je bent niet ingelogd als eigenaar. Een agent kan geen ASK-verzoeken goedkeuren.',
              siteOrigin
            }),
            { status: 403, headers: htmlHeaders() }
          );
        }
        return new Response(renderApprovalPage({ siteOrigin, session: null }), {
          headers: htmlHeaders()
        });
      }

      const stub = getWorldStub(env);
      const genormaliseerdeSessie = { ...session, avatarId: 'eigenaar', rol: 'eigenaar' };
      let melding = '';
      let fout = '';

      if (request.method === 'POST') {
        const form = await request.formData();
        const csrf = String(form.get('csrf') || '');
        const verzoekId = String(form.get('verzoekId') || '').trim();
        const actie = String(form.get('actie') || '').trim();
        const reden = String(form.get('reden') || '').trim();

        if (!csrf || csrf !== session.csrfToken) {
          return new Response(
            renderErrorPage({
              title: 'Ongeldig formulier',
              heading: 'Beveiligingscontrole mislukt',
              message: 'Herlaad de pagina /goedkeuren en probeer opnieuw.',
              siteOrigin
            }),
            { status: 403, headers: htmlHeaders() }
          );
        }

        try {
          if (actie === 'goedkeuren') {
            const res = await stub.keurGoed(verzoekId, genormaliseerdeSessie.avatarId);
            melding = `Verzoek ${verzoekId} goedgekeurd en in proefmodus uitgevoerd (bladen #${res.goedkeuringBlad.volgnummer} en #${res.uitvoeringBlad.volgnummer}).`;
          } else if (actie === 'afwijzen') {
            const res = await stub.wijsAf(verzoekId, genormaliseerdeSessie.avatarId, reden);
            melding = `Verzoek ${verzoekId} afgewezen (blad #${res.blad.volgnummer}).`;
          } else {
            fout = 'Onbekende actie.';
          }
        } catch (err) {
          fout = err?.message || 'Actie kon niet worden uitgevoerd.';
        }
      }

      const { open, recent } = await stub.haalWachtrijOverzicht();
      return new Response(
        renderApprovalPage({
          siteOrigin,
          session: genormaliseerdeSessie,
          openItems: open,
          recentItems: recent,
          csrfToken: session.csrfToken,
          melding,
          fout
        }),
        { headers: htmlHeaders() }
      );
    }

    return new Response('Niet gevonden.', { status: 404 });
  }
};

const apiHandler = {
  async fetch(request, env, ctx) {
    return handleMcpRequest(request, env, ctx);
  }
};

const providerCache = new Map();

function getOAuthProvider(publicOrigin) {
  const origin = publicOrigin.replace(/\/$/, '');
  if (providerCache.has(origin)) {
    return providerCache.get(origin);
  }
  const provider = new OAuthProvider({
    apiRoute: '/mcp',
    apiHandler,
    defaultHandler,
    authorizeEndpoint: '/authorize',
    tokenEndpoint: '/oauth/token',
    clientRegistrationEndpoint: '/oauth/register',
    scopesSupported: ['mcp:tools'],
    requiredScopes: ['mcp:tools'],
    resourceMetadata: {
      resource: `${origin}/mcp`,
      authorization_servers: [origin],
      bearer_methods_supported: ['header'],
      resource_name: 'Greenbanaanas MCP · World iridium'
    },
    clientIdMetadataDocumentEnabled: true,
    refreshTokenTTL: 2592000
  });
  providerCache.set(origin, provider);
  return provider;
}

/**
 * Dagelijkse Cron-taak:
 * 1. Upgrade openstaande OpenTimestamps-verankeringen zodra het Bitcoin-blok er is.
 * 2. Dien de actuele Merkle-root in als er minstens 1 blad is en die root nog niet is verankerd.
 */
export async function verankerDagboek(env, { fetchFn = fetch, worldId = WORLD.id } = {}) {
  const stub = getWorldStub(env, worldId);

  // Stap 1: bestaande openstaande bewijzen proberen te upgraden
  const openVerankeringen = await stub.haalOpenVerankeringenMetOts();
  let geupgrade = 0;
  for (const item of openVerankeringen) {
    try {
      const res = await upgradeOtsBewijs(item.ots_hex, { fetchFn });
      if (res.geupgrade && res.status === 'bevestigd') {
        await stub.werkVerankeringBij({
          id: Number(item.id),
          status: 'bevestigd',
          bitcoinBlok: res.bitcoinBlok,
          otsHex: res.otsHex
        });
        geupgrade += 1;
      }
    } catch (err) {
      console.warn(`[ots-upgrade] Verankering #${item.id} mislukt: ${err.message}`);
    }
  }

  // Stap 2: huidige Merkle-root indienen als die nog niet is verankerd
  const dagboek = await stub.haalDagboek();
  if (dagboek.aantalBladen === 0) {
    return { ingediend: false, reden: 'Dagboek bevat nog geen bladen.', geupgrade };
  }
  if (await stub.heeftVerankeringVoorRoot(dagboek.merkleRoot)) {
    return { ingediend: false, reden: 'Actuele Merkle-root is al verankerd.', geupgrade };
  }

  const otsRes = await dienRootInBijKalender(dagboek.merkleRoot, { fetchFn });
  const id = await stub.slaVerankeringOp({
    root: dagboek.merkleRoot,
    aantalBladen: dagboek.aantalBladen,
    status: otsRes.status,
    bitcoinBlok: otsRes.bitcoinBlok,
    kalenderUrl: otsRes.kalenderUrl,
    otsHex: otsRes.otsHex
  });

  return {
    ingediend: true,
    id,
    root: dagboek.merkleRoot,
    status: otsRes.status,
    kalenderUrl: otsRes.kalenderUrl,
    geupgrade
  };
}

export default {
  async fetch(request, env, ctx) {
    const publicOrigin = (env.PUBLIC_ORIGIN || new URL(request.url).origin).replace(/\/$/, '');
    const provider = getOAuthProvider(publicOrigin);
    return provider.fetch(request, env, ctx);
  },

  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      Promise.allSettled(WORLDS.map(({ world }) =>
        verankerDagboek(env, { worldId: world.id })
      )).then(
        (resultaten) => resultaten.forEach((res, index) => {
          const world = WORLDS[index].world.id;
          if (res.status === 'fulfilled') console.log('[ots-cron]', world, JSON.stringify(res.value));
          else console.error('[ots-cron]', world, res.reason?.message || String(res.reason));
        }),
        (err) => console.error('[ots-cron] Fout:', err.message)
      )
    );
  }
};
