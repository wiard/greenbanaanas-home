import { SELF, env, fetchMock, runInDurableObject } from 'cloudflare:test';
import crypto from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  hashBlad,
  hashPubliekeSleutel,
  maakCanoniekeAanroep,
  rfc6962MerkleRoot,
  verifieerDagboek
} from '../../core/crypto.js';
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
    expect(eigenaar.avatarId).toBe('eigenaar');
    expect(eigenaar.volgnummer).toBeNull();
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
      { githubId: '424242', avatarId: 'eigenaar', rol: 'eigenaar', csrfToken: 'csrf-ok', exp: Date.now() + 60000 },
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
      avatar: 'eigenaar',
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

  it('vereist geldige Ed25519-handtekening voor BANANA-0001, cached 001.json en legt publiekeSleutelHash vast', async () => {
    // Genereer een wegwerp-Ed25519-sleutelpaar uitsluitend binnen deze test.
    const keyPair = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
    const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', keyPair.publicKey));
    const testPubB64 = Buffer.from(rawPub).toString('base64');
    const verwachteSleutelHash = hashPubliekeSleutel(rawPub);

    fetchMock.activate();
    fetchMock.disableNetConnect();
    let fetchAantal = 0;
    try {
      fetchMock
        .get('https://wanderer.greenbanaanas.com')
        .intercept({ path: '/agents/001.json', method: 'GET' })
        .reply(200, () => {
          fetchAantal += 1;
          return JSON.stringify({
            name: 'BANANA-0001',
            archetype: 'The Wanderer',
            publicKey: testPubB64
          });
        })
        .persist();

      // 1. BANANA-0001 zonder handtekening -> BLOCK en vastgelegd als blad met publiekeSleutelHash
      const zonderSigResp = await handleMcpRequest(
        mcpCallRequest(
          'tools/call',
          {
            name: 'iridium.samplesNormaliseren',
            arguments: { avatar: 'BANANA-0001', notitie: 'Ongetekende poging' }
          },
          10
        ),
        env,
        { props: { avatarId: 'BANANA-0002', rol: 'agent', githubId: '999888' } }
      );
      const zonderSigRes = (await zonderSigResp.json()).result;
      expect(zonderSigRes.isError).toBe(true);
      const zonderSigData = JSON.parse(zonderSigRes.content[0].text);
      expect(zonderSigData.avatar).toBe('BANANA-0001');
      expect(zonderSigData.rol).toBe('agent');
      expect(zonderSigData.niveau).toBe('BLOCK');
      expect(zonderSigData.uitkomst).toBe('geweigerd');
      expect(zonderSigData.publiekeSleutelHash).toBe(verwachteSleutelHash);

      // 2. BANANA-0001 met ongeldige handtekening -> BLOCK en vastgelegd als blad
      const foutSigB64 = Buffer.alloc(64, 7).toString('base64');
      const foutSigResp = await handleMcpRequest(
        mcpCallRequest(
          'tools/call',
          {
            name: 'iridium.samplesNormaliseren',
            arguments: {
              avatar: 'BANANA-0001',
              notitie: 'Vervalste handtekening',
              handtekening: foutSigB64
            }
          },
          11
        ),
        env,
        { props: { avatarId: 'BANANA-0002', rol: 'agent', githubId: '999888' } }
      );
      const foutSigRes = (await foutSigResp.json()).result;
      expect(foutSigRes.isError).toBe(true);
      const foutSigData = JSON.parse(foutSigRes.content[0].text);
      expect(foutSigData.niveau).toBe('BLOCK');
      expect(foutSigData.uitkomst).toBe('geweigerd');
      expect(foutSigData.publiekeSleutelHash).toBe(verwachteSleutelHash);

      // 3. BANANA-0001 met geldige Ed25519-handtekening over de canonieke aanroep -> ALLOW / uitgevoerd
      const notitie = 'Meting door The Wanderer';
      const tijdstip = '2026-12-25T15:30:00.000Z';
      const nonce = 'test-nonce-001';
      const canoniekeAanroep = maakCanoniekeAanroep({
        namespace: 'greenbanaanas',
        avatar: 'BANANA-0001',
        world: 'iridium',
        worldHash: VERWACHTE_IRIDIUM_HASH,
        transitie: 'samplesNormaliseren',
        rol: 'agent',
        notitie,
        tijdstip,
        nonce
      });
      const sigBuf = await crypto.subtle.sign(
        'Ed25519',
        keyPair.privateKey,
        new TextEncoder().encode(canoniekeAanroep)
      );
      const geldigeSigB64 = Buffer.from(sigBuf).toString('base64');

      const geldigResp = await handleMcpRequest(
        mcpCallRequest(
          'tools/call',
          {
            name: 'iridium.samplesNormaliseren',
            arguments: {
              avatar: 'BANANA-0001',
              notitie,
              tijdstip,
              nonce,
              handtekening: geldigeSigB64
            }
          },
          12
        ),
        env,
        { props: { avatarId: 'BANANA-0002', rol: 'agent', githubId: '999888' } }
      );
      const geldigRes = (await geldigResp.json()).result;
      expect(geldigRes.isError).toBe(false);
      const geldigData = JSON.parse(geldigRes.content[0].text);
      expect(geldigData.avatar).toBe('BANANA-0001');
      expect(geldigData.rol).toBe('agent');
      expect(geldigData.niveau).toBe('ALLOW');
      expect(geldigData.uitkomst).toBe('uitgevoerd');
      expect(geldigData.publiekeSleutelHash).toBe(verwachteSleutelHash);

      // 4. Sleutel is gecached: 001.json is slechts 1 keer opgehaald voor 3 aanroepen
      expect(fetchAantal).toBe(1);

      // 5. Geldige handtekening op eigenaar-only transitie wordt nog steeds geweigerd op rol 'agent'
      const canoniekImporteren = maakCanoniekeAanroep({
        namespace: 'greenbanaanas',
        avatar: 'BANANA-0001',
        world: 'iridium',
        worldHash: VERWACHTE_IRIDIUM_HASH,
        transitie: 'importeren',
        rol: 'agent',
        notitie: ''
      });
      const sigImporteren = Buffer.from(
        await crypto.subtle.sign(
          'Ed25519',
          keyPair.privateKey,
          new TextEncoder().encode(canoniekImporteren)
        )
      ).toString('base64');
      const rolWeigerResp = await handleMcpRequest(
        mcpCallRequest(
          'tools/call',
          {
            name: 'iridium.importeren',
            arguments: {
              avatar: 'BANANA-0001',
              rol: 'eigenaar',
              handtekening: sigImporteren
            }
          },
          13
        ),
        env,
        { props: { avatarId: 'eigenaar', rol: 'eigenaar', githubId: '424242' } }
      );
      const rolWeigerRes = (await rolWeigerResp.json()).result;
      expect(rolWeigerRes.isError).toBe(true);
      const rolWeigerData = JSON.parse(rolWeigerRes.content[0].text);
      expect(rolWeigerData.rol).toBe('agent');
      expect(rolWeigerData.uitkomst).toBe('geweigerd');
      expect(rolWeigerData.publiekeSleutelHash).toBe(verwachteSleutelHash);

      // 6. Volledige dagboekketen (inclusief publiekeSleutelHash-velden) is geldig volgens RFC 6962
      const pubRes = await SELF.fetch('http://localhost:8788/dagboek/iridium.json');
      const dagboek = await pubRes.json();
      const controle = verifieerDagboek(dagboek.bladen, dagboek.merkleRoot);
      expect(controle.geldig).toBe(true);
    } finally {
      fetchMock.deactivate();
    }
  });

  it('zet bestaande eigenaar-koppeling om zonder blad #1 te wijzigen (byte-identiek) en biedt eigenaar-only dagboekNotitie', async () => {
    const stub = env.STUDIO_WORLD.get(env.STUDIO_WORLD.idFromName('iridium'));

    // Simuleer de exacte live-situatie voor fase 2b:
    // - eigenaar (424242) stond nog gekoppeld als BANANA-0001
    // - blad #1 is het exacte live blad met hash c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3
    const liveBlad1 = {
      volgnummer: 1,
      tijd: '2026-12-25T15:02:28.235Z',
      namespace: 'greenbanaanas',
      avatar: 'BANANA-0001',
      rol: 'agent',
      world: 'iridium',
      worldHash: VERWACHTE_IRIDIUM_HASH,
      transitie: 'samplesNormaliseren',
      aanroep: 'greenbanaanas::BANANA-0001.iridium.samplesNormaliseren()',
      niveau: 'ALLOW',
      uitkomst: 'uitgevoerd',
      modus: 'proef',
      toelichting:
        'Proefuitvoering: klankbestanden zouden worden genormaliseerd naar een gelijk geluidsniveau (geen lokale bestanden gewijzigd). Notitie: Eerste transitie van een agent van buiten via de cloud (fase 2).',
      vorigeHash: null,
      hash: 'c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3'
    };
    expect(hashBlad(liveBlad1)).toBe(liveBlad1.hash);

    await runInDurableObject(stub, async (instance, state) => {
      state.storage.sql.exec(
        'INSERT INTO avatars (github_id, volgnummer, avatar_id, aangemaakt_op) VALUES (?, 1, ?, ?)',
        '424242',
        'BANANA-0001',
        '2026-12-25T15:02:00.000Z'
      );
      state.storage.sql.exec(
        `INSERT INTO bladen (
          volgnummer, tijd, namespace, avatar, rol, world, world_hash,
          transitie, aanroep, niveau, uitkomst, modus, toelichting,
          vorige_hash, verzoek_id, hash
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
        liveBlad1.volgnummer,
        liveBlad1.tijd,
        liveBlad1.namespace,
        liveBlad1.avatar,
        liveBlad1.rol,
        liveBlad1.world,
        liveBlad1.worldHash,
        liveBlad1.transitie,
        liveBlad1.aanroep,
        liveBlad1.niveau,
        liveBlad1.uitkomst,
        liveBlad1.modus,
        liveBlad1.toelichting,
        liveBlad1.vorigeHash,
        liveBlad1.hash
      );
      // Simuleer herstart/migratie van het Durable Object
      instance.initSchema();
    });

    const blad1VoorafJson = JSON.stringify((await stub.haalDagboek()).bladen[0]);
    expect(blad1VoorafJson).toBe(JSON.stringify(liveBlad1));

    // Eigenaar-login levert 'eigenaar' op zonder BANANA-nummer
    const eigenaar = await stub.registreerOfHaalAvatar('424242', '424242');
    expect(eigenaar).toEqual({ avatarId: 'eigenaar', volgnummer: null, rol: 'eigenaar' });

    // Nieuwe GitHub-gebruiker krijgt BANANA-0002 (nooit BANANA-0001)
    const nieuweGebruiker = await stub.registreerOfHaalAvatar('777111', '424242');
    expect(nieuweGebruiker).toEqual({ avatarId: 'BANANA-0002', volgnummer: 2, rol: 'agent' });

    // Eigenaar ziet iridium.dagboekNotitie in tools/list; agent ziet hem niet
    const eigenaarListResp = await handleMcpRequest(
      mcpCallRequest('tools/list', {}, 20),
      env,
      { props: { avatarId: 'BANANA-0001', rol: 'eigenaar', githubId: '424242' } }
    );
    const eigenaarTools = (await eigenaarListResp.json()).result.tools.map((t) => t.name);
    expect(eigenaarTools).toContain('iridium.dagboekNotitie');
    expect(eigenaarTools.some((n) => /goedkeur|approve/i.test(n))).toBe(false);

    // Ook met een oud OAuth-token (props.avatarId='BANANA-0001', githubId=OWNER) schrijft eigenaar als 'eigenaar'
    const notitieResp = await handleMcpRequest(
      mcpCallRequest(
        'tools/call',
        {
          name: 'iridium.dagboekNotitie',
          arguments: {
            notitie: 'Rechtzetting: blad #1 werd tijdens de eerste test geschreven met het eigenaarsaccount.'
          }
        },
        21
      ),
      env,
      { props: { avatarId: 'BANANA-0001', rol: 'eigenaar', githubId: '424242' } }
    );
    const notitieRes = (await notitieResp.json()).result;
    expect(notitieRes.isError).toBe(false);
    const notitieData = JSON.parse(notitieRes.content[0].text);
    expect(notitieData.avatar).toBe('eigenaar');
    expect(notitieData.rol).toBe('eigenaar');
    expect(notitieData.aanroep).toBe('greenbanaanas::eigenaar.iridium.dagboekNotitie()');
    expect(notitieData.uitkomst).toBe('uitgevoerd');

    // Een agent mag dagboekNotitie nooit uitvoeren -> geweigerd op rol
    const agentNotitie = await stub.verwerkAanroep({
      avatar: 'BANANA-0002',
      rol: 'agent',
      transitieId: 'dagboekNotitie',
      notitie: 'Ongeoorloofde poging'
    });
    expect(agentNotitie.ok).toBe(false);
    expect(agentNotitie.uitkomst).toBe('geweigerd');

    // Blad #1 is nog steeds exact byte-identiek en de hele RFC 6962-keten klopt
    const dagboek = await (await SELF.fetch('http://localhost:8788/dagboek/iridium.json')).json();
    expect(JSON.stringify(dagboek.bladen[0])).toBe(blad1VoorafJson);
    expect(dagboek.bladen[0].hash).toBe(
      'c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3'
    );
    expect(dagboek.bladen[1].vorigeHash).toBe(dagboek.bladen[0].hash);
    const controle = verifieerDagboek(dagboek.bladen, dagboek.merkleRoot);
    expect(controle.geldig).toBe(true);
  });
});
