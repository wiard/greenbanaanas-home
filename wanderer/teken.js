#!/usr/bin/env node
import { createPrivateKey, createPublicKey, randomBytes, sign } from 'node:crypto';
import { openSync, fstatSync, readFileSync, closeSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { decodeBase64Bytes, hashWorld, hashPubliekeSleutel, maakCanoniekeAanroep } from '../core/crypto.js';

const help = `Onderteken een MCP-aanroep voor BANANA-0001 (geen verzending).
Gebruik: node wanderer/teken.js --sleutel <pad> --world <id> --transitie <id> [--notitie "..."] [--rol agent]
Sleutel: Ed25519 PEM, ruwe 32-byte seed of base64-seed; gebruik chmod 600.
Uitvoer: JSON met MCP-argumenten en een publieke vingerafdruk ter controle.
`;

function leesSleutel(pad) {
  let fd;
  try {
    fd = openSync(pad, 'r');
    const stat = fstatSync(fd);
    if (!stat.isFile()) throw new Error('Sleutelpad moet een gewoon bestand zijn.');
    if (process.platform !== 'win32' && (stat.mode & 0o077)) {
      throw new Error('Sleutelbestand is toegankelijk voor groep of anderen. Gebruik chmod 600 op het sleutelbestand.');
    }
    const bytes = readFileSync(fd);
    let key;
    try {
      if (bytes.toString('utf8').startsWith('-----BEGIN')) {
        key = createPrivateKey(bytes);
      } else {
        const seed = bytes.length === 32 ? bytes : decodeBase64Bytes(bytes.toString('utf8'));
        if (!seed || seed.length !== 32) throw new Error();
        // RFC 8410 PKCS#8-wrapper voor een Ed25519-seed.
        key = createPrivateKey({
          key: Buffer.concat([Buffer.from('302e020100300506032b657004220420', 'hex'), Buffer.from(seed)]),
          format: 'der', type: 'pkcs8'
        });
      }
      if (key.asymmetricKeyType !== 'ed25519') throw new Error();
    } catch {
      throw new Error('Ongeldige sleutel: verwacht Ed25519 PEM of een 32-byte seed (ruw of base64).');
    }
    return key;
  } catch (error) {
    if (error.code) throw new Error('Sleutelbestand kan niet worden geopend of gelezen.');
    throw error;
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

try {
  let values;
  try {
    ({ values } = parseArgs({ options: {
      sleutel: { type: 'string' }, world: { type: 'string' }, transitie: { type: 'string' },
      notitie: { type: 'string', default: '' }, rol: { type: 'string', default: 'agent' },
      help: { type: 'boolean', short: 'h' }
    } }));
  } catch {
    throw new Error('Ongeldige argumenten. Gebruik --help voor de uitleg.');
  }
  if (values.help) {
    process.stdout.write(help);
  } else {
    if (!values.sleutel || !values.world || !values.transitie || !values.rol) {
      throw new Error('--sleutel, --world en --transitie zijn verplicht; --rol mag niet leeg zijn.');
    }
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(values.world)) throw new Error('Ongeldig World-id.');
    let world;
    try {
      world = JSON.parse(readFileSync(fileURLToPath(new URL(`../site/worlds/${values.world}.json`, import.meta.url)), 'utf8'));
      if (world.id !== values.world) throw new Error();
    } catch {
      throw new Error('World-bestand ontbreekt of bevat geen geldige World.');
    }
    const key = leesSleutel(values.sleutel);
    const argumenten = {
      avatar: 'BANANA-0001', rol: values.rol, notitie: values.notitie,
      tijdstip: new Date().toISOString(), nonce: randomBytes(16).toString('hex')
    };
    const bericht = maakCanoniekeAanroep({
      namespace: 'greenbanaanas', world: values.world, worldHash: hashWorld(world),
      transitie: values.transitie, ...argumenten
    });
    argumenten.handtekening = sign(null, Buffer.from(bericht, 'utf8'), key).toString('base64');
    const publiekeSleutel = createPublicKey(key).export({ format: 'jwk' });
    const vingerafdruk = hashPubliekeSleutel(decodeBase64Bytes(publiekeSleutel.x)).slice(0, 12);
    process.stdout.write(JSON.stringify({ argumenten, vingerafdruk }, null, 2) + '\n');
  }
} catch (error) {
  process.stderr.write(`Fout: ${error.message}\n`);
  process.exitCode = 1;
}
