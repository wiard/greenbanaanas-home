import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import {
  canonicalize,
  hashBlad,
  hashGrondwet,
  hashWorld,
  rfc6962LeafHash,
  rfc6962MerkleRoot,
  verifieerDagboek
} from '../src/crypto.js';
import { StudioEngine } from '../src/dagboek.js';
import {
  REPO_ROOT,
  STANDAARD_GRONDWET_PAD,
  STANDAARD_IRIDIUM_PAD,
  haalNamespaceTransities,
  keurWorld,
  laadEnKeurWorld
} from '../src/grondwet.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MCP_DIR = path.resolve(__dirname, '..');

function maakTempMap() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'greenbanaanas-mcp-test-'));
}

test('World-hashes van iridium, wifi en tesla zijn ongewijzigd en slagen tegen grondwet versie 2', () => {
  const verwacht = {
    iridium: {
      kort: '4b9135f4f7bc',
      volledig: '4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76'
    },
    wifi: {
      kort: '50587b897467',
      volledig: '50587b897467f78b94ea40c23e16443a924fad765e1a0a547eaf182ff5cb39ca'
    },
    tesla: {
      kort: 'f2e9f4101e3f',
      volledig: 'f2e9f4101e3fbb31543108cd66fb8e4ec85bfaaeb9a608efbef12bfbeccdaed2'
    }
  };

  for (const [id, hashes] of Object.entries(verwacht)) {
    const worldPad = path.join(REPO_ROOT, 'site', 'worlds', `${id}.json`);
    const { grondwet, grondwetHash, world, worldHash } = laadEnKeurWorld({ worldPad });
    assert.equal(world.id, id);
    assert.equal(worldHash, hashes.volledig);
    assert.equal(worldHash.slice(0, 12), hashes.kort);
    assert.equal(hashWorld(world), worldHash);
    assert.equal(grondwet.versie, 2);
    assert.equal(grondwetHash, hashGrondwet(grondwet));
  }
});

test('Grondwet versie 2 bevat dagboekNotitie, weigert overschrijven door een World, en agent krijgt BLOCK + blad', () => {
  const tmp = maakTempMap();
  try {
    const grondwet = JSON.parse(fs.readFileSync(STANDAARD_GRONDWET_PAD, 'utf8'));
    assert.equal(grondwet.versie, 2);
    assert.equal(grondwet.id, 'greenbanaanas/grondwet/2');

    const nsTransities = haalNamespaceTransities(grondwet);
    const notitieDef = nsTransities.find((t) => t.id === 'dagboekNotitie');
    assert.ok(notitieDef, 'dagboekNotitie moet in grondwet.namespaceTransities staan');
    assert.deepEqual(notitieDef.rollen, ['eigenaar']);
    assert.equal(notitieDef.niveau, 'ALLOW');
    assert.deepEqual(notitieDef.raakt, ['dagboek']);
    assert.equal(notitieDef.maxLengte, 500);
    assert.equal(notitieDef.wijzigtBestaandeBladen, false);

    // Een World mag een namespace-transitie uit de grondwet niet overschrijven
    const iridium = JSON.parse(fs.readFileSync(STANDAARD_IRIDIUM_PAD, 'utf8'));
    const schaduw = structuredClone(iridium);
    schaduw.transities.push({
      id: 'dagboekNotitie',
      label: 'Probeer dagboekNotitie voor agent open te zetten',
      niveau: 'ALLOW',
      rollen: ['agent'],
      raakt: ['lezen']
    });
    const keuring = keurWorld(schaduw, grondwet);
    assert.equal(keuring.geslaagd, false);
    assert.ok(keuring.fouten.some((f) => /Regel 7.*dagboekNotitie/i.test(f)));

    // Lokale StudioEngine laadt dagboekNotitie uit grondwet.json en schrijft grondwetHash
    const engine = new StudioEngine({ dataMap: tmp, modus: 'proef' });
    assert.equal(engine.grondwetHash, hashGrondwet(grondwet));

    const rEigenaar = engine.verwerkAanroep({
      avatar: 'eigenaar',
      rol: 'eigenaar',
      transitieId: 'dagboekNotitie',
      notitie: 'Rechtzetting vanuit lokale test.'
    });
    assert.equal(rEigenaar.ok, true);
    assert.equal(rEigenaar.uitkomst, 'uitgevoerd');
    assert.equal(rEigenaar.blad.niveau, 'ALLOW');
    assert.equal(rEigenaar.blad.grondwetHash, engine.grondwetHash);

    // Agent krijgt BLOCK plus een blad in het dagboek
    const rAgent = engine.verwerkAanroep({
      avatar: 'BANANA-0001',
      rol: 'agent',
      transitieId: 'dagboekNotitie',
      notitie: 'Poging van agent'
    });
    assert.equal(rAgent.ok, false);
    assert.equal(rAgent.uitkomst, 'geweigerd');
    assert.equal(rAgent.blad.niveau, 'BLOCK');
    assert.equal(rAgent.blad.grondwetHash, engine.grondwetHash);

    const controle = verifieerDagboek(engine.leesBladen());
    assert.equal(controle.geldig, true);
    assert.equal(controle.aantalZonderGrondwetHash, 0);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('verifieerDagboek accepteert bestaande bladen #1 en #2 zonder grondwetHash (byte-identiek) en markeert ze eerlijk', () => {
  const liveBladen = [
    {
      volgnummer: 1,
      tijd: '2026-12-25T15:02:28.235Z',
      namespace: 'greenbanaanas',
      avatar: 'BANANA-0001',
      rol: 'agent',
      world: 'iridium',
      worldHash: '4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76',
      transitie: 'samplesNormaliseren',
      aanroep: 'greenbanaanas::BANANA-0001.iridium.samplesNormaliseren()',
      niveau: 'ALLOW',
      uitkomst: 'uitgevoerd',
      modus: 'proef',
      toelichting:
        'Proefuitvoering: klankbestanden zouden worden genormaliseerd naar een gelijk geluidsniveau (geen lokale bestanden gewijzigd). Notitie: Eerste transitie van een agent van buiten via de cloud (fase 2).',
      vorigeHash: null,
      hash: 'c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3'
    },
    {
      volgnummer: 2,
      tijd: '2026-12-25T15:34:56.530Z',
      namespace: 'greenbanaanas',
      avatar: 'eigenaar',
      rol: 'eigenaar',
      world: 'iridium',
      worldHash: '4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76',
      transitie: 'dagboekNotitie',
      aanroep: 'greenbanaanas::eigenaar.iridium.dagboekNotitie()',
      niveau: 'ALLOW',
      uitkomst: 'uitgevoerd',
      modus: 'proef',
      toelichting:
        'Eigenaarsnotitie: Rechtzetting: blad #1 is op 25 dec 2026 tijdens de eerste test geschreven met het account van de eigenaar onder de naam BANANA-0001. BANANA-0001 is The Wanderer en vereist vanaf nu een Ed25519-handtekening van zijn paspoort. Blad #1 blijft ongewijzigd staan.',
      vorigeHash: 'c3be4ec2a94094168b77c7e18b271fbf98753d4b047e0c5cf9f4838383cf7ae3',
      hash: '940bf2482feab73f89e5aae1d7b15647e77bc10a20b117df619d3b574a711013'
    }
  ];

  const verwachteRoot = '4f48df02579f754ca58755f3f053a0471b8585bfbf7c31d2f1de14163b128640';
  const controle = verifieerDagboek(liveBladen, verwachteRoot);
  assert.equal(controle.geldig, true);
  assert.equal(controle.berekendeRoot, verwachteRoot);
  assert.equal(controle.aantalZonderGrondwetHash, 2);
  assert.equal(controle.grondwetStatus[0].label, 'van vóór grondwetHash');
  assert.equal(controle.grondwetStatus[1].label, 'van vóór grondwetHash');
});

test('bouw.html keurWorld keurt iridium, wifi en tesla goed tegen de nieuwe grondwet versie 2', () => {
  const bouwHtml = fs.readFileSync(path.join(REPO_ROOT, 'site', 'bouw.html'), 'utf8');
  const match = bouwHtml.match(/function keurWorld\(rawWorld, law = grondwet\) \{[\s\S]*?\n  \}\n\n  function suggestReason/);
  assert.ok(match, 'Kon keurWorld niet vinden in site/bouw.html');
  const fnBron = match[0].replace(/\n\n  function suggestReason$/, '');
  const sandbox = { grondwet: JSON.parse(fs.readFileSync(STANDAARD_GRONDWET_PAD, 'utf8')) };
  vm.runInNewContext(`${fnBron}; this.keurWorld = keurWorld;`, sandbox);

  for (const id of ['iridium', 'wifi', 'tesla']) {
    const world = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, 'site', 'worlds', `${id}.json`), 'utf8')
    );
    const res = sandbox.keurWorld(world, sandbox.grondwet);
    assert.equal(res.geslaagd, true, `bouw.html keurWorld faalde voor ${id}: ${JSON.stringify(res)}`);
    assert.equal(res.grondwetGeslaagd, true);
    assert.equal(res.vormFouten.length, 0);
  }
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

test('MCP-server over stdio registreert alle 6 iridium-tools + grondwet-transitie dagboekNotitie, geen goedkeur-tool, en werkt end-to-end', async () => {
  const tmp = maakTempMap();
  const grondwet = JSON.parse(fs.readFileSync(STANDAARD_GRONDWET_PAD, 'utf8'));
  const verwachteGrondwetHash = hashGrondwet(grondwet);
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
      'iridium.testen',
      'iridium.dagboekNotitie'
    ]);
    // Geen enkele tool waarmee een agent zichzelf kan goedkeuren
    assert.equal(namen.some((n) => /goedkeur|approve/i.test(n)), false);

    // ALLOW via MCP bevat worldHash en grondwetHash
    const res1 = await client.callTool({
      name: 'iridium.samplesNormaliseren',
      arguments: { avatar: 'BANANA-0001', rol: 'agent' }
    });
    const d1 = JSON.parse(res1.content[0].text);
    assert.equal(d1.uitkomst, 'uitgevoerd');
    assert.equal(d1.worldHash, '4b9135f4f7bcb8574a59d20ff3fabf9ec99839893a0a81106f4371f6233c0d76');
    assert.equal(d1.grondwetHash, verwachteGrondwetHash);

    // BLOCK via MCP
    const res2 = await client.callTool({
      name: 'iridium.importerenMetOverschrijven',
      arguments: { avatar: 'BANANA-0001', rol: 'eigenaar' }
    });
    assert.equal(res2.isError, true);
    const d2 = JSON.parse(res2.content[0].text);
    assert.equal(d2.uitkomst, 'geweigerd');

    // dagboekNotitie als agent -> BLOCK + blad
    const res3 = await client.callTool({
      name: 'iridium.dagboekNotitie',
      arguments: { avatar: 'BANANA-0001', rol: 'agent', notitie: 'Poging als agent' }
    });
    assert.equal(res3.isError, true);
    const d3 = JSON.parse(res3.content[0].text);
    assert.equal(d3.niveau, 'BLOCK');
    assert.equal(d3.uitkomst, 'geweigerd');
    assert.equal(d3.grondwetHash, verwachteGrondwetHash);

    // dagboekNotitie als eigenaar -> ALLOW + blad
    const res4 = await client.callTool({
      name: 'iridium.dagboekNotitie',
      arguments: { avatar: 'eigenaar', rol: 'eigenaar', notitie: 'Eigenaarsnotitie via stdio' }
    });
    assert.equal(res4.isError, false);
    const d4 = JSON.parse(res4.content[0].text);
    assert.equal(d4.niveau, 'ALLOW');
    assert.equal(d4.uitkomst, 'uitgevoerd');
    assert.equal(d4.grondwetHash, verwachteGrondwetHash);
  } finally {
    await client.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
