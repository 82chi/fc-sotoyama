// Isolated production-build host for browser tests. Never load the real .env.local.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { createRequire } = require('node:module');

async function startLocalApp() {
  const directory = process.env.QUALITY_APP_DIR;
  if (!directory || !path.isAbsolute(directory)) throw new Error('QUALITY_APP_DIR must point to an isolated build copy.');
  if (fs.readdirSync(directory).some(name => /^\.env(?:\.|$)/.test(name) && name !== '.env.example')) {
    throw new Error('Do not run quality tests in a directory with environment files.');
  }
  if (!fs.existsSync(path.join(directory, '.next/BUILD_ID'))) throw new Error('Isolated production build is required.');
  const baseUrl = 'http://127.0.0.1:3401';
  const keys = ['DATABASE_URL', 'NEXT_PUBLIC_APP_URL', 'NEXT_TELEMETRY_DISABLED', 'NODE_ENV'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  process.env.DATABASE_URL = 'postgresql://quality:quality@127.0.0.1:1/quality_unreachable';
  process.env.NEXT_PUBLIC_APP_URL = baseUrl;
  process.env.NEXT_TELEMETRY_DISABLED = '1';
  process.env.NODE_ENV = 'production';
  const originalFetch = global.fetch;
  global.fetch = (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
    if (url.origin !== baseUrl || url.pathname.startsWith('/api/')) throw new Error('Server-side external/API fetch prohibited in quality tests.');
    return originalFetch(input, init);
  };
  const isolatedRequire = createRequire(path.join(directory, 'package.json'));
  const app = isolatedRequire('next')({ dev: false, dir: directory, hostname: '127.0.0.1', port: 3401 });
  await app.prepare();
  const handler = app.getRequestHandler();
  const server = http.createServer((request, response) => {
    if (request.url.startsWith('/api/')) { response.writeHead(503); response.end('Real API disabled by quality host'); return; }
    handler(request, response);
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(3401, '127.0.0.1', resolve); });
  return {
    baseUrl,
    async stop() {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
      await app.close();
      global.fetch = originalFetch;
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key]; else process.env[key] = value;
      }
    },
  };
}

async function installLocalTransport(context, baseUrl, apiHandler) {
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== baseUrl) { await route.abort(); throw new Error('External browser request prohibited.'); }
    if (url.pathname.startsWith('/api/')) {
      if (apiHandler) return apiHandler(route, url);
      await route.abort(); throw new Error('Unexpected API request in README test.');
    }
    // The test owns the prepared server's lifecycle; use real loopback HTTP for pages/assets.
    return route.continue();
  });
}

module.exports = { startLocalApp, installLocalTransport };
