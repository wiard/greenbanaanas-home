import { defineWorkersConfig } from '@cloudflare/vitest-pool-workers/config';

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
