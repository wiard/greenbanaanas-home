import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, writeFileSync, statSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { defineWorkersConfig } from '@cloudflare/vitest-pool-workers/config';

// Node-voorbereiding: workerd kan zelf geen CLI-subprocess starten.
function maakCliAanroep() {
  const map = mkdtempSync('/tmp/wanderer-e2e-');
  try {
    const { privateKey, publicKey } = generateKeyPairSync('ed25519');
    const pad = join(map, 'sleutel.pem');
    writeFileSync(pad, privateKey.export({ format: 'pem', type: 'pkcs8' }), {
      mode: 0o600, flag: 'wx'
    });
    if ((statSync(pad).mode & 0o777) !== 0o600) {
      throw new Error('E2E-sleutelbestand moet mode 0600 hebben.');
    }
    const cli = spawnSync(process.execPath, [
      fileURLToPath(new URL('../wanderer/teken.js', import.meta.url)),
      '--sleutel', pad, '--world', 'iridium', '--transitie', 'samplesNormaliseren',
      '--notitie', 'CLI → Durable Object: één 🌿'
    ], { encoding: 'utf8', cwd: '/tmp', timeout: 10000 });
    if (cli.error || cli.status !== 0 || cli.stderr) {
      throw new Error('E2E-aanroep van wanderer/teken.js is mislukt.');
    }
    return JSON.stringify({
      ...JSON.parse(cli.stdout),
      publicKey: Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url').toString('base64')
    });
  } finally {
    // Ook bij een fout of time-out blijft geen privésleutel achter.
    rmSync(map, { recursive: true, force: true });
  }
}

export default defineWorkersConfig({
  test: {
    deps: {
      optimizer: {
        ssr: {
          enabled: true,
          include: ['ajv', 'ajv-formats']
        }
      }
    },
    poolOptions: {
      workers: {
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: {
          bindings: {
            PUBLIC_ORIGIN: 'http://localhost:8788',
            WANDERER_CLI_E2E: maakCliAanroep(),
            SITE_ORIGIN: 'https://greenbanaanas.com',
            OWNER_GITHUB_ID: '424242',
            GITHUB_CLIENT_ID: 'test-gh-client',
            GITHUB_CLIENT_SECRET: 'test-gh-secret',
            COOKIE_ENCRYPTION_KEY:
              '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
            RATE_LIMIT_HOURLY: '30',
            RATE_LIMIT_DAILY: '200'
          }
        }
      }
    }
  }
});
