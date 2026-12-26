import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';
import { mkdtempSync, writeFileSync, chmodSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { hashWorld, hashPubliekeSleutel, maakCanoniekeAanroep } from '../core/crypto.js';

const cli = fileURLToPath(new URL('./teken.js', import.meta.url));
const run = (args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', cwd: tmpdir() });
test('help en ongeldige argumenten', () => {
  assert.match(run(['--help']).stdout, /Gebruik:/);
  assert.equal(run([]).status, 1);
  assert.equal(run(['--onbekend']).status, 1);
});

for (const formaat of ['pem', 'ruw', 'base64']) {
  test(`verifieerbare aanroep met ${formaat}, zonder sleutelmateriaal`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'teken-test-'));
    try {
      const { privateKey, publicKey } = generateKeyPairSync('ed25519');
      const pem = privateKey.export({ format: 'pem', type: 'pkcs8' });
      const seed = Buffer.from(privateKey.export({ format: 'jwk' }).d, 'base64url');
      const rawPublic = Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url');
      const pad = join(dir, 'sleutel');
      writeFileSync(pad, formaat === 'pem' ? pem : formaat === 'ruw' ? seed : seed.toString('base64') + '\n', { mode: 0o600 });
      const args = ['--sleutel', pad, '--world', 'iridium', '--transitie', 'samplesNormaliseren', '--notitie', 'Proef: één 🌿'];
      const voor = Date.now();
      const result = run(args);
      assert.equal(result.status, 0, result.stderr);
      const output = result.stdout + result.stderr;
      for (const geheim of [pem.trim(), seed.toString('base64'), seed.toString('hex'), seed.toString('base64url')]) {
        assert.ok(!output.includes(geheim));
      }
      const { argumenten, vingerafdruk } = JSON.parse(result.stdout);
      assert.equal(vingerafdruk, hashPubliekeSleutel(rawPublic).slice(0, 12));
      assert.equal(argumenten.handtekening.length, 88);
      assert.equal(Buffer.from(argumenten.handtekening, 'base64').length, 64);
      assert.equal(argumenten.rol, 'agent');
      assert.match(argumenten.nonce, /^[0-9a-f]{32}$/);
      assert.ok(Date.parse(argumenten.tijdstip) >= voor && Date.parse(argumenten.tijdstip) <= Date.now());
      const world = JSON.parse(readFileSync(new URL('../site/worlds/iridium.json', import.meta.url)));
      const bericht = maakCanoniekeAanroep({ namespace: 'greenbanaanas', world: 'iridium', worldHash: hashWorld(world), transitie: 'samplesNormaliseren', ...argumenten });
      assert.ok(verify(null, Buffer.from(bericht), publicKey, Buffer.from(argumenten.handtekening, 'base64')));
      assert.notEqual(JSON.parse(run(args).stdout).argumenten.nonce, argumenten.nonce);
      chmodSync(pad, 0o640);
      if (process.platform !== 'win32') {
        const refused = run(args);
        assert.equal(refused.status, 1);
        assert.equal(refused.stdout, '');
        assert.match(refused.stderr, /chmod 600/);
      }
      chmodSync(pad, 0o600);
      writeFileSync(pad, 'ongeldige-inhoud');
      const invalid = run(args);
      assert.equal(invalid.status, 1);
      assert.ok(!invalid.stderr.includes('ongeldige-inhoud'));
      assert.equal(run(args.map(v => v === 'iridium' ? '../iridium' : v)).status, 1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
