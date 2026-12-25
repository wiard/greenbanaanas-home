import { SELF, env } from 'cloudflare:test';
import crypto from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { rfc6962MerkleRoot, verifieerDagboek } from '../../core/crypto.js';
import { sealPayload } from '../src/auth-cookie.js';
import { handleMcpRequest } from '../src/mcp-handler.js';
import {
  ATTESTATION_BITCOIN,
  ATTESTATION_PENDING,
  OP_APPEND,
  OP_SHA256,
  TAG_ATTESTATION,
  bouwOtsBestand,
  parseOtsBestand
} from '../src/ots.js';
import { exchangeCode, verankerDagboek } from '../src/index.js';
import { VERWACHTE_IRIDIUM_HASH, WORLD_HASH } from '../src/world.js';

function mcpCallRequest(method, params = {}, id = 1) {
  return new Request('http://localhost:8788/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream'
    },
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params })
  });
}

function encodeVarUint(n) {
  const bytes = [];
  let v = n;
  do {
    let b = v & 0x7f;
    v >>>= 7;
    if (v > 0) b |= 0x80;
    bytes.push(b);
  } while (v > 0);
  return Buffer.from(bytes);
}

function encodeVarBytes(buf) {
  return Buffer.concat([encodeVarUint(buf.length), buf]);
}

function maakNepPendingKalenderRespons(kalenderUrl, nonceBytes) {
  const uriPayload = encodeVarBytes(Buffer.from(kalenderUrl, 'utf8'));
  return Buffer.concat([
    Buffer.from([OP_APPEND]),
    encodeVarBytes(nonceBytes),
    Buffer.from([OP_SHA256]),
    Buffer.from([TAG_ATTESTATION]),
    Buffer.from(ATTESTATION_PENDING, 'hex'),
    encodeVarBytes(uriPayload)
  ]);
}

function maakNepBitcoinAttestation(blokNummer) {
  const blokPayload = encodeVarUint(blokNummer);
  return Buffer.concat([
    Buffer.from([TAG_ATTESTATION]),
    Buffer.from(ATTESTATION_BITCOIN, 'hex'),
    encodeVarBytes(blokPayload)
  ]);
}

describe('Greenbanaanas Cloud MCP-server (iridium)', () => {
  it('berekent exact de World-hash van iridium.json uit schema.md (4b9135f4f7bc…)', () => {
    expect(WORLD_HASH).toBe(VERWACHTE_IRIDIUM_HASH);
    expect(WORLD_HASH.slice(0, 12)).toBe('4b9135f4f7bc');
  });

  it('geeft 401 met WWW-Authenticate en discovery-metadata op /mcp zonder token', async () => {
    const res = await SELF.fetch('http://localhost:8788/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
    });
    expect(res.status).toBe(401);
    const wwwAuth = res.headers.get('WWW-Authenticate') || '';
    expect(wwwAuth).toContain('Bearer');
    expect(wwwAuth).toContain('resource_metadata=');
    expect(wwwAuth).toContain('/.well-known/oauth-protected-resource');

    // Protected Resource Metadata (RFC 9728)
    const prmRes = await SELF.fetch('http://localhost:8788/.well-known/oauth-protected-resource/mcp');
    expect(prmRes.status).toBe(200);
    const prm = await prmRes.json();
    expect(prm.resource).toBe('http://localhost:8788/mcp');
    expect(prm.authorization_servers).toContain('http://localhost:8788');

    // Authorization Server Metadata (RFC 8414)
    const asmRes = await SELF.fetch('http://localhost:8788/.well-known/oauth-authorization-server');
    expect(asmRes.status).toBe(200);
    const asm = await asmRes.json();
    expect(asm.authorization_endpoint).toBe('http://localhost:8788/authorize');
    expect(asm.token_endpoint).toBe('http://localhost:8788/oauth/token');
    expect(asm.registration_endpoint).toBe('http://localhost:8788/oauth/register');
  });

  it('handelt rollen, ALLOW/ASK/BLOCK, goedkeuren als eigenaar en RFC 6962-keten correct af', async () => {
    const stub = env.STUDIO_WORLD.get(env.STUDIO_WORLD.idFromName('iridium'));

    // Registreer twee accounts met uitsluitend numerieke GitHub-ids
    const eigenaar = await stub.registreerOfHaalAvatar('424242', '424242');
    const gast = await stub.registreerOfHaalAvatar('999888', '424242');
    expect(eigenaar.avatarId).toBe('BANANA-0001');
    expect(eigenaar.rol).toBe('eigenaar');
    expect(gast.avatarId).toBe('BANANA-0002');
    expect(gast.rol).toBe('agent');

    // Zelfde GitHub-id krijgt altijd dezelfde avatar terug
    const gastOpnieuw = await stub.registreerOfHaalAvatar('999888', '424242');
    expect(gastOpnieuw.avatarId).toBe('BANANA-0002');

    // 1. Agent lijst tools: alle 6 iridium-tools en GEEN goedkeur-tool
    const listResp = await handleMcpRequest(
      mcpCallRequest('tools/list', {}, 1),
      env,
      { props: { avatarId: gast.avatarId, rol: gast.rol, githubId: '999888' } }
    );
    expect(listResp.status).toBe(200);
    const listJson = await listResp.json();
    const toolNamen = listJson.result.tools.map((t) => t.name);
    expect(toolNamen).toEqual([
      'iridium.samplesNormaliseren',
      'iridium.sjabloonExporteren',
      'iridium.importmapMaken',
      'iridium.importeren',
      'iridium.importerenMetOverschrijven',
      'iridium.testen'
    ]);
    expect(toolNamen.some((n) => /goedkeur|approve/i.test(n))).toBe(false);

    // 2. Agent mag samplesNormaliseren (ALLOW) en importmapMaken (ALLOW)
    const callAllow1 = await handleMcpRequest(
      mcpCallRequest(
        'tools/call',
        { name: 'iridium.samplesNormaliseren', arguments: { notitie: 'Test via cloud' } },
        2
      ),
      env,
      { props: { avatarId: gast.avatarId, rol: 'agent', githubId: '999888' } }
    );
    const dAllow1 = JSON.parse((await callAllow1.json()).result.content[0].text);
    expect(dAllow1.uitkomst).toBe('uitgevoerd');
    expect(dAllow1.modus).toBe('proef');
    expect(dAllow1.avatar).toBe('BANANA-0002');

    const callAllow2 = await handleMcpRequest(
      mcpCallRequest('tools/call', { name: 'iridium.importmapMaken', arguments: {} }, 3),
      env,
      { props: { avatarId: gast.avatarId, rol: 'agent', githubId: '999888' } }
    );
    const dAllow2 = JSON.parse((await callAllow2.json()).result.content[0].text);
    expect(dAllow2.uitkomst).toBe('uitgevoerd');

    // 3. Agent probeert importeren (zelfs met poging om rol='eigenaar' te vervalsen) -> geweigerd op rol
    const callRolFout = await handleMcpRequest(
      mcpCallRequest(
        'tools/call',
        { name: 'iridium.importeren', arguments: { rol: 'eigenaar' } },
        4
      ),
      env,
      { props: { avatarId: gast.avatarId, rol: 'agent', githubId: '999888' } }
    );
    const rRolFout = (await callRolFout.json()).result;
    expect(rRolFout.isError).toBe(true);
    const dRolFout = JSON.parse(rRolFout.content[0].text);
    expect(dRolFout.uitkomst).toBe('geweigerd');
    expect(dRolFout.rol).toBe('agent');

    // 4. BLOCK blijft altijd BLOCK (ook voor eigenaar)
    const callBlock = await handleMcpRequest(
      mcpCallRequest('tools/call', { name: 'iridium.importerenMetOverschrijven', arguments: {} }, 5),
      env,
      { props: { avatarId: eigenaar.avatarId, rol: 'eigenaar', githubId: '424242' } }
    );
    const rBlock = (await callBlock.json()).result;
    expect(rBlock.isError).toBe(true);
    const dBlock = JSON.parse(rBlock.content[0].text);
    expect(dBlock.uitkomst).toBe('geweigerd');

    // 5. Eigenaar vraagt ASK (importeren) aan -> wacht in wachtrij
    const callAsk = await handleMcpRequest(
      mcpCallRequest(
        'tools/call',
        { name: 'iridium.importeren', arguments: { notitie: 'Startnummer 100' } },
        6
      ),
      env,
      { props: { avatarId: eigenaar.avatarId, rol: 'eigenaar', githubId: '424242' } }
    );
    const dAsk = JSON.parse((await callAsk.json()).result.content[0].text);
    expect(dAsk.uitkomst).toBe('wacht');
    expect(dAsk.verzoekId).toBe('ask-0001');

    // 6. Agent (niet-eigenaar) mag /goedkeuren NIET gebruiken -> 403
    const agentCookie = await sealPayload(
      { githubId: '999888', avatarId: 'BANANA-0002', rol: 'agent', csrfToken: 't1', exp: Date.now() + 60000 },
      env.COOKIE_ENCRYPTION_KEY
    );
    const agentApproveForm = new URLSearchParams({
      csrf: 't1',
      verzoekId: 'ask-0001',
      actie: 'goedkeuren'
    });
    const agentApproveRes = await SELF.fetch('http://localhost:8788/goedkeuren', {
      method: 'POST',
      headers: {
        Cookie: `__gb_owner_session=${agentCookie}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: agentApproveForm
    });
    expect(agentApproveRes.status).toBe(403);

    // 7. Eigenaar keurt ask-0001 goed via /goedkeuren -> 200 en 2 nieuwe bladen (goedgekeurd + uitgevoerd)
    const ownerCookie = await sealPayload(
      { githubId: '424242', avatarId: 'BANANA-0001', rol: 'eigenaar', csrfToken: 'csrf-ok', exp: Date.now() + 60000 },
      env.COOKIE_ENCRYPTION_KEY
    );
    const ownerApproveRes = await SELF.fetch('http://localhost:8788/goedkeuren', {
      method: 'POST',
      headers: {
        Cookie: `__gb_owner_session=${ownerCookie}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        csrf: 'csrf-ok',
        verzoekId: 'ask-0001',
        actie: 'goedkeuren'
      })
    });
    expect(ownerApproveRes.status).toBe(200);
    const approveHtml = await ownerApproveRes.text();
    expect(approveHtml).toContain('goedgekeurd');

    // 8. Openbaar dagboek /dagboek/iridium.json met CORS, geldige RFC 6962-keten en zonder persoonsgegevens
    const pubRes = await SELF.fetch('http://localhost:8788/dagboek/iridium.json', {
      headers: { Origin: 'https://greenbanaanas.com' }
    });
    expect(pubRes.status).toBe(200);
    expect(pubRes.headers.get('Access-Control-Allow-Origin')).toBe('https://greenbanaanas.com');
    const pubText = await pubRes.text();
    const dagboek = JSON.parse(pubText);

    expect(dagboek.aantalBladen).toBe(7);
    expect(dagboek.worldHash).toBe(VERWACHTE_IRIDIUM_HASH);

    // Onafhankelijke RFC 6962-verificatie
    const controle = verifieerDagboek(dagboek.bladen, dagboek.merkleRoot);
    expect(controle.geldig).toBe(true);
    expect(dagboek.merkleRoot).toBe(rfc6962MerkleRoot(dagboek.bladen.map((b) => b.hash)));

    // Geen GitHub-id's, e-mailadressen of geheimen in het openbare dagboek
    expect(pubText).not.toContain('424242');
    expect(pubText).not.toContain('999888');
    expect(pubText).not.toContain('test-gh-secret');
    expect(pubText).not.toContain('@');
  });

  it('beperkt aanroepen per avatar en schrijft limietweigeringen niet in het dagboek', async () => {
    const stub = env.STUDIO_WORLD.get(env.STUDIO_WORLD.idFromName('iridium'));
    const vooraf = (await stub.haalDagboek()).aantalBladen;

    const r1 = await stub.verwerkAanroep({
      avatar: 'BANANA-0099',
      rol: 'agent',
      transitieId: 'samplesNormaliseren',
      hourlyLimit: 2,
      dailyLimit: 5
    });
    const r2 = await stub.verwerkAanroep({
      avatar: 'BANANA-0099',
      rol: 'agent',
      transitieId: 'samplesNormaliseren',
      hourlyLimit: 2,
      dailyLimit: 5
    });
    const r3 = await stub.verwerkAanroep({
      avatar: 'BANANA-0099',
      rol: 'agent',
      transitieId: 'samplesNormaliseren',
      hourlyLimit: 2,
      dailyLimit: 5
    });

    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    expect(r3.ok).toBe(false);
    expect(r3.rateLimited).toBe(true);
    expect(r3.blad).toBeNull();

    const achteraf = (await stub.haalDagboek()).aantalBladen;
    expect(achteraf).toBe(vooraf + 2);
  });

  it('verankert Merkle-root via OpenTimestamps en werkt status bij naar bevestigd Bitcoin-blok', async () => {
    const stub = env.STUDIO_WORLD.get(env.STUDIO_WORLD.idFromName('iridium'));
    await stub.verwerkAanroep({
      avatar: 'BANANA-0001',
      rol: 'eigenaar',
      transitieId: 'samplesNormaliseren'
    });
    const dagboek = await stub.haalDagboek();

    const kalenderUrl = 'https://a.pool.opentimestamps.org';
    const nonce = Buffer.from('0102030405060708', 'hex');
    const pendingResp = maakNepPendingKalenderRespons(kalenderUrl, nonce);
    const verwachtCommitment = crypto
      .createHash('sha256')
      .update(Buffer.concat([Buffer.from(dagboek.merkleRoot, 'hex'), nonce]))
      .digest('hex');

    // 1. Eerste cron-run: indienen -> in_afwachting
    const mockFetch1 = async (url) => {
      if (url === `${kalenderUrl}/digest`) {
        return new Response(pendingResp, { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    };
    const res1 = await verankerDagboek(env, { fetchFn: mockFetch1 });
    expect(res1.ingediend).toBe(true);
    expect(res1.status).toBe('in_afwachting');

    // Controleer JSON en .ots-download
    const lijstRes1 = await SELF.fetch('http://localhost:8788/dagboek/iridium/verankeringen.json');
    expect(lijstRes1.status).toBe(200);
    const lijst1 = await lijstRes1.json();
    expect(lijst1.verankeringen.length).toBeGreaterThanOrEqual(1);
    const latest1 = lijst1.verankeringen[0];
    expect(latest1.root).toBe(dagboek.merkleRoot);
    expect(latest1.status).toBe('in_afwachting');

    const otsDownload = await SELF.fetch(`http://localhost:8788/dagboek/iridium/verankeringen/${latest1.id}.ots`);
    expect(otsDownload.status).toBe(200);
    const otsParsed = parseOtsBestand(Buffer.from(await otsDownload.arrayBuffer()));
    expect(otsParsed.rootHex).toBe(dagboek.merkleRoot);
    expect(otsParsed.pending[0].commitmentHex).toBe(verwachtCommitment);

    // 2. Tweede cron-run: kalender geeft Bitcoin-blokbevestiging terug -> bevestigd in blok 930123
    const btcAtt = maakNepBitcoinAttestation(930123);
    const mockFetch2 = async (url) => {
      if (url === `${kalenderUrl}/timestamp/${verwachtCommitment}`) {
        return new Response(btcAtt, { status: 200 });
      }
      return new Response('Not found', { status: 404 });
    };
    const res2 = await verankerDagboek(env, { fetchFn: mockFetch2 });
    expect(res2.geupgrade).toBe(1);
    expect(res2.ingediend).toBe(false);

    const lijst2 = await (
      await SELF.fetch('http://localhost:8788/dagboek/iridium/verankeringen.json')
    ).json();
    expect(lijst2.verankeringen[0].status).toBe('bevestigd');
    expect(lijst2.verankeringen[0].bitcoinBlok).toBe(930123);

    // Controleer ook dat bouwOtsBestand direct geldig is
    const directOts = bouwOtsBestand(dagboek.merkleRoot, pendingResp);
    expect(parseOtsBestand(directOts).pending[0].kalenderUrl).toBe(kalenderUrl);
  });

  it('toont de openbare startpagina met MCP-URL en links naar /studio.html en /uitleg.html', async () => {
    const res = await SELF.fetch('http://localhost:8788/');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('http://localhost:8788/mcp');
    expect(html).toContain('https://greenbanaanas.com/studio.html');
    expect(html).toContain('https://greenbanaanas.com/uitleg.html');
    expect(html).toContain('4b9135f4f7bc');
  });

  it('probeert exchangeCode tot 3 keer opnieuw bij 429/5xx met Retry-After of 1/2/4s backoff en lekt geen geheimen', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      // 1. 429 met Retry-After gevolgd door 200 -> slaagt bij poging 2
      const waits1 = [];
      let calls1 = 0;
      const token = await exchangeCode({
        code: 'geheime-oauth-code',
        redirectUri: 'http://localhost:8788/callback',
        env,
        sleepFn: async (ms) => {
          waits1.push(ms);
        },
        fetchFn: async () => {
          calls1 += 1;
          if (calls1 === 1) {
            return new Response(JSON.stringify({ message: 'You have exceeded a secondary rate limit' }), {
              status: 429,
              headers: { 'Retry-After': '3', 'Content-Type': 'application/json' }
            });
          }
          return new Response(JSON.stringify({ access_token: 'gho_geheim_token_123' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      });
      expect(token).toBe('gho_geheim_token_123');
      expect(calls1).toBe(2);
      expect(waits1).toEqual([3000]);

      // 2. Blijvende 503 zonder Retry-After -> backoff 1s, 2s, 4s (4 pogingen totaal) en duidelijke foutmelding
      const waits2 = [];
      let calls2 = 0;
      await expect(
        exchangeCode({
          code: 'geheime-oauth-code',
          redirectUri: 'http://localhost:8788/callback',
          env,
          sleepFn: async (ms) => {
            waits2.push(ms);
          },
          fetchFn: async () => {
            calls2 += 1;
            return new Response(JSON.stringify({ message: 'Service Unavailable' }), {
              status: 503,
              headers: { 'Content-Type': 'application/json' }
            });
          }
        })
      ).rejects.toThrow(/HTTP 503.*Retry-After: niet opgegeven.*Service Unavailable/);
      expect(calls2).toBe(4);
      expect(waits2).toEqual([1000, 2000, 4000]);

      // 3. Blijvende 429 met Retry-After -> foutmelding bevat Retry-After en GitHub-melding
      const waits3 = [];
      let calls3 = 0;
      await expect(
        exchangeCode({
          code: 'geheime-oauth-code',
          redirectUri: 'http://localhost:8788/callback',
          env,
          sleepFn: async (ms) => {
            waits3.push(ms);
          },
          fetchFn: async () => {
            calls3 += 1;
            return new Response('Too many requests from this IP', {
              status: 429,
              headers: { 'Retry-After': '60' }
            });
          }
        })
      ).rejects.toThrow(/HTTP 429.*Retry-After: 60.*Too many requests from this IP/);
      expect(calls3).toBe(4);
      expect(waits3).toEqual([10000, 10000, 10000]);

      // Controleer dat console.log status en Retry-After logt maar nooit geheimen of tokens
      const logged = logSpy.mock.calls.map((c) => c.join(' ')).join('\n');
      expect(logged).toContain('"status":429');
      expect(logged).toContain('"retryAfter":"60"');
      expect(logged).not.toContain('test-gh-secret');
      expect(logged).not.toContain('geheime-oauth-code');
      expect(logged).not.toContain('gho_geheim_token_123');
    } finally {
      logSpy.mockRestore();
    }
  });
});
