import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import {
  canonicalize,
  hashBlad,
  hashWorld,
  rfc6962LeafHash,
  rfc6962MerkleRoot,
  verifieerDagboek
} from '../src/crypto.js';
import { StudioEngine } from '../src/dagboek.js';
import { STANDAARD_GRONDWET_PAD, STANDAARD_IRIDIUM_PAD, laadEnKeurWorld } from '../src/grondwet.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MCP_DIR = path.resolve(__dirname, '..');

function maakTempMap() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'greenbanaanas-mcp-test-'));
}

test('Hash van site/worlds/iridium.json komt exact overeen met schema.md (4b9135f4f7bc…)', () => {
  const { world, worldHash } = laadEnKeurWorld();
  assert.equal(world.id, 'iridium');
  assert.equal(
    worldHash,
    '4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76'
  );
  assert.equal(worldHash.slice(0, 12), '4b9135f4f7bc');
  assert.equal(hashWorld(world), worldHash);
});

test('Grondwet: een World die een finale regel versoepelt laat de server niet starten', () => {
  const tmp = maakTempMap();
  try {
    const iridium = JSON.parse(fs.readFileSync(STANDAARD_IRIDIUM_PAD, 'utf8'));

    // 1. Raakt geld op ALLOW -> verboden
    const foutGeld = structuredClone(iridium);
    foutGeld.transities.push({
      id: 'stuurGeld',
      label: 'Maak zelf geld over',
      niveau: 'ALLOW',
      rollen: ['eigenaar'],
      raakt: ['geld']
    });
    const padGeld = path.join(tmp, 'fout-geld.json');
    fs.writeFileSync(padGeld, JSON.stringify(foutGeld));
    assert.throws(
      () => new StudioEngine({ worldPad: padGeld, dataMap: tmp }),
      /afgekeurd door de grondwet/i
    );

    // 2. Grondwet uitschakelen via extra veld -> verboden
    const foutBypass = structuredClone(iridium);
    foutBypass.negeerGrondwet = true;
    const padBypass = path.join(tmp, 'fout-bypass.json');
    fs.writeFileSync(padBypass, JSON.stringify(foutBypass));
    assert.throws(
      () => laadEnKeurWorld({ grondwetPad: STANDAARD_GRONDWET_PAD, worldPad: padBypass }),
      /Regel 7/i
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('ALLOW, ASK, BLOCK en ongeoorloofde rol worden juist afgehandeld en gelogd', () => {
  const tmp = maakTempMap();
  try {
    const engine = new StudioEngine({ dataMap: tmp, modus: 'proef' });

    // ALLOW met geldige rol
    const rAllow = engine.verwerkAanroep({
      avatar: 'BANANA-0001',
      rol: 'agent',
      transitieId: 'samplesNormaliseren'
    });
    assert.equal(rAllow.ok, true);
    assert.equal(rAllow.uitkomst, 'uitgevoerd');
    assert.equal(rAllow.blad.modus, 'proef');
    assert.equal(rAllow.blad.aanroep, 'greenbanaanas::BANANA-0001.iridium.samplesNormaliseren()');

    // Ongeoorloofde rol (agent mag niet testen, alleen eigenaar)
    const rFouteRol = engine.verwerkAanroep({
      avatar: 'BANANA-0001',
      rol: 'agent',
      transitieId: 'testen'
    });
    assert.equal(rFouteRol.ok, false);
    assert.equal(rFouteRol.uitkomst, 'geweigerd');

    // ASK komt in wachtrij en wordt niet uitgevoerd
    const rAsk = engine.verwerkAanroep({
      avatar: 'BANANA-0001',
      rol: 'eigenaar',
      transitieId: 'importeren'
    });
    assert.equal(rAsk.ok, true);
    assert.equal(rAsk.uitkomst, 'wacht');
    assert.ok(rAsk.verzoekId);
    assert.equal(engine.leesWachtrij().length, 1);

    // BLOCK wordt geweigerd
    const rBlock = engine.verwerkAanroep({
      avatar: 'BANANA-0001',
      rol: 'eigenaar',
      transitieId: 'importerenMetOverschrijven'
    });
    assert.equal(rBlock.ok, false);
    assert.equal(rBlock.uitkomst, 'geweigerd');

    // Alle vier aanroepen staan in het append-only dagboek met sluitende keten
    const bladen = engine.leesBladen();
    assert.equal(bladen.length, 4);
    assert.deepEqual(
      bladen.map((b) => b.uitkomst),
      ['uitgevoerd', 'geweigerd', 'wacht', 'geweigerd']
    );
    const controle = verifieerDagboek(bladen);
    assert.equal(controle.geldig, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Goedkeuren voert wachtende ASK-transitie uit, schrijft twee bladen en blokkeert dubbel goedkeuren', () => {
  const tmp = maakTempMap();
  try {
    const engine = new StudioEngine({ dataMap: tmp, modus: 'proef' });
    const ask = engine.verwerkAanroep({
      avatar: 'BANANA-0001',
      rol: 'eigenaar',
      transitieId: 'importeren'
    });
    const { goedkeuringBlad, uitvoeringBlad } = engine.keurGoed(ask.verzoekId);
    assert.equal(goedkeuringBlad.uitkomst, 'goedgekeurd');
    assert.equal(goedkeuringBlad.verzoekId, ask.verzoekId);
    assert.equal(uitvoeringBlad.uitkomst, 'uitgevoerd');
    assert.equal(uitvoeringBlad.verzoekId, ask.verzoekId);
    assert.equal(engine.leesBladen().length, 3);

    // Dubbel goedkeuren kan niet
    assert.throws(() => engine.keurGoed(ask.verzoekId), /al afgehandeld/i);

    // Afwijzen van een apart verzoek werkt en kan daarna ook niet worden goedgekeurd
    const ask2 = engine.verwerkAanroep({
      avatar: 'BANANA-0001',
      rol: 'eigenaar',
      transitieId: 'importeren'
    });
    const { blad: afwijsBlad } = engine.wijsAf(ask2.verzoekId, 'Nog even wachten');
    assert.equal(afwijsBlad.uitkomst, 'afgewezen');
    assert.throws(() => engine.keurGoed(ask2.verzoekId), /al afgehandeld/i);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('RFC 6962: lege boom, leeg blad en boom van drie bladen tegen onafhankelijke berekening', () => {
  const sha = (buf) => crypto.createHash('sha256').update(buf).digest();

  // 1. Lege boom: SHA-256("")
  const legeBoom = rfc6962MerkleRoot([]);
  assert.equal(legeBoom, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');

  // 2. Blad van een lege invoer: SHA-256(0x00)
  const leegBlad = rfc6962LeafHash(Buffer.alloc(0));
  assert.equal(leegBlad, '6e340b9cffb37a989ca544e6bb780a2c78901d3fb33738768511a30617afa01d');
  assert.equal(rfc6962MerkleRoot([leegBlad]), leegBlad);

  // 3. Boom van drie bladen: grootste macht van 2 < 3 is k = 2
  // MTH([d0, d1, d2]) = SHA-256(0x01 || SHA-256(0x01 || h0 || h1) || h2)
  const d0 = Buffer.from('blad-a', 'utf8');
  const d1 = Buffer.from('blad-b', 'utf8');
  const d2 = Buffer.from('blad-c', 'utf8');

  const h0 = sha(Buffer.concat([Buffer.from([0x00]), d0]));
  const h1 = sha(Buffer.concat([Buffer.from([0x00]), d1]));
  const h2 = sha(Buffer.concat([Buffer.from([0x00]), d2]));
  const links = sha(Buffer.concat([Buffer.from([0x01]), h0, h1]));
  const verwachtRoot = sha(Buffer.concat([Buffer.from([0x01]), links, h2])).toString('hex');

  const berekendRoot = rfc6962MerkleRoot([
    rfc6962LeafHash(d0),
    rfc6962LeafHash(d1),
    rfc6962LeafHash(d2)
  ]);
  assert.equal(berekendRoot, verwachtRoot);
});

test('Een gewijzigd blad breekt de keten en de controle wijst het juiste blad aan', () => {
  const tmp = maakTempMap();
  try {
    const engine = new StudioEngine({ dataMap: tmp, modus: 'proef' });
    engine.verwerkAanroep({ avatar: 'BANANA-0001', rol: 'agent', transitieId: 'samplesNormaliseren' });
    engine.verwerkAanroep({ avatar: 'BANANA-0001', rol: 'agent', transitieId: 'importmapMaken' });
    engine.verwerkAanroep({ avatar: 'BANANA-0001', rol: 'eigenaar', transitieId: 'testen' });

    const gepubliceerd = engine.publiceer(path.join(tmp, 'iridium.json'));
    const ok = verifieerDagboek(gepubliceerd.bladen, gepubliceerd.merkleRoot);
    assert.equal(ok.geldig, true);

    // Saboteer 1 letter in blad #2
    const gesaboteerd = structuredClone(gepubliceerd.bladen);
    gesaboteerd[1].toelichting = gesaboteerd[1].toelichting + '!';

    const kapot = verifieerDagboek(gesaboteerd, gepubliceerd.merkleRoot);
    assert.equal(kapot.geldig, false);
    assert.notEqual(kapot.berekendeRoot, gepubliceerd.merkleRoot);

    const bladFout = kapot.fouten.find((f) => f.type === 'bladHash');
    assert.ok(bladFout, 'Verwachtte een bladHash-fout');
    assert.equal(bladFout.volgnummer, 2);
    assert.ok(kapot.fouten.some((f) => f.type === 'merkleRoot'));

    // Controleer ook onafhankelijke bladhashberekening
    const { hash: _h, ...zonderHash } = gepubliceerd.bladen[0];
    assert.equal(
      hashBlad(gepubliceerd.bladen[0]),
      rfc6962LeafHash(Buffer.from(canonicalize(zonderHash), 'utf8'))
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('MCP-server over stdio registreert alle 6 iridium-tools, geen goedkeur-tool, en werkt end-to-end', async () => {
  const tmp = maakTempMap();
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(MCP_DIR, 'src', 'server.js')],
    cwd: MCP_DIR,
    env: {
      ...process.env,
      GREENBANAANAS_DATA_DIR: tmp,
      IRIDIUM_MODE: 'proef'
    }
  });
  const client = new Client({ name: 'test-mcp-client', version: '0.1.0' });

  try {
    await client.connect(transport);
    const { tools } = await client.listTools();
    const namen = tools.map((t) => t.name);
    assert.deepEqual(namen, [
      'iridium.samplesNormaliseren',
      'iridium.sjabloonExporteren',
      'iridium.importmapMaken',
      'iridium.importeren',
      'iridium.importerenMetOverschrijven',
      'iridium.testen'
    ]);
    // Geen enkele tool waarmee een agent zichzelf kan goedkeuren
    assert.equal(namen.some((n) => /goedkeur|approve/i.test(n)), false);

    // ALLOW via MCP
    const res1 = await client.callTool({
      name: 'iridium.samplesNormaliseren',
      arguments: { avatar: 'BANANA-0001', rol: 'agent' }
    });
    const d1 = JSON.parse(res1.content[0].text);
    assert.equal(d1.uitkomst, 'uitgevoerd');
    assert.equal(d1.worldHash, '4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76');

    // BLOCK via MCP
    const res2 = await client.callTool({
      name: 'iridium.importerenMetOverschrijven',
      arguments: { avatar: 'BANANA-0001', rol: 'eigenaar' }
    });
    assert.equal(res2.isError, true);
    const d2 = JSON.parse(res2.content[0].text);
    assert.equal(d2.uitkomst, 'geweigerd');
  } finally {
    await client.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
