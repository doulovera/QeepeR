const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const { execFileSync } = require('node:child_process')
const { mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const { Miniflare, Response: WorkerResponse } = require('miniflare')
const { qrFixture } = require('./fixtures.cjs')

const compatibilityDate = '2023-12-01'

// Bundle exactly what Wrangler would deploy, outside the user's Wrangler config.
function bundleWorker() {
  const cwd = mkdtempSync(join(tmpdir(), 'qeeper-worker-'))
  try {
    execFileSync(
      process.execPath,
      [
        require.resolve('wrangler/bin/wrangler.js'),
        'deploy',
        resolve(__dirname, '../functions/index.ts'),
        '--dry-run',
        '--compatibility-date',
        compatibilityDate,
        '--name',
        'qeeper-test',
        '--outdir',
        'out',
      ],
      { cwd, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } },
    )
    return readFileSync(join(cwd, 'out/index.js'), 'utf8')
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}

const script = bundleWorker()
const origin = 'https://qr.example'
const callback = 'https://app.example/api/views'
const auth = { Authorization: 'Bearer worker-token' }

async function fixture(t, mocks, viewsUrl = callback) {
  const events = []
  const config = { bounce: false }
  const mf = new Miniflare({
    modules: true,
    script,
    compatibilityDate,
    kvNamespaces: ['KV'],
    bindings: { TOKEN_KEY: 'worker-token', VIEWS_URL: viewsUrl },
    outboundService: async (req) => {
      events.push(req.url)
      assert.equal(req.url, callback)
      if (config.bounce)
        return new WorkerResponse(null, {
          status: 302,
          headers: { Location: 'https://elsewhere.example/' },
        })
      const response = await service.handleViewRequest(
        new Request(req.url, {
          method: req.method,
          headers: Object.fromEntries(req.headers),
          body: await req.text(),
        }),
      )
      return new WorkerResponse(await response.text(), {
        status: response.status,
        headers: Object.fromEntries(response.headers),
      })
    },
  })
  t.after(() => mf.dispose())
  const request = (path, opts = {}) =>
    mf.dispatchFetch(origin + path, { redirect: 'manual', ...opts })
  const f = qrFixture({
    mocks,
    fetch: (url, opts) => {
      assert.equal(new URL(url).origin, origin)
      return request(new URL(url).pathname, opts)
    },
  })
  const service = f.load('@/data/services/qr-views')
  const kv = await mf.getKVNamespace('KV')
  const info = async (key) =>
    (await (await request('/code/' + key + '/info', { headers: auth })).json())
      .response
  return { ...f, kv, request, events, config, service, info }
}

// waitUntil is asynchronous. Wait for the counter rather than relying on timing.
async function eventually(condition) {
  const deadline = Date.now() + 12000
  while (!(await condition()) && Date.now() < deadline) await delay(20)
  assert.ok(await condition())
}

module.exports = { fixture, eventually, origin, callback, auth }
