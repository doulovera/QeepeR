const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { createRequire } = require('node:module')
const path = require('node:path')
const test = require('node:test')
const ts = require('typescript')
const qr = require('qrcode')

const qrReq = createRequire(require.resolve('qrcode'))
const { PNG } = qrReq('pngjs')

function sourceLoader(mocks = {}) {
  const cache = new Map()
  function load(name) {
    if (Object.hasOwn(mocks, name)) return mocks[name]
    if (name === 'server-only') return {}
    if (!name.startsWith('@/')) return require(name)
    const filename = path.join(__dirname, '../src', `${name.slice(2)}.ts`)
    if (cache.has(filename)) return cache.get(filename).exports
    const mod = { exports: {} }
    cache.set(filename, mod)
    const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText
    const localRequire = (dep) =>
      dep.startsWith('.')
        ? load(
            `@/${path.relative(path.join(__dirname, '../src'), path.resolve(path.dirname(filename), dep))}`,
          )
        : load(dep)
    new Function('require', 'module', 'exports', code)(
      localRequire,
      mod,
      mod.exports,
    )
    return mod.exports
  }
  return load
}

test('fast 1-bit PNG encoder produces valid, decodable PNGs with colors and alpha', async () => {
  const load = sourceLoader()
  const { generateQr, generateQrPng, generateQrPngBase64, getMinQrSize } =
    load('@/utils/generate-qr')

  for (const content of [
    'hello',
    'https://qr.doulo.dev/abc12345',
    '12345678901234567890',
    'HELLO WORLD 123',
    'café 🚀 ñandú',
  ]) {
    const svg = await generateQr(content)
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
    assert.equal(await generateQr(content), svg)

    const dataUrl = await generateQrPng(content, {
      size: 256,
      dark: '#112233',
      light: '#fefefe',
    })
    assert.match(dataUrl, /^data:image\/png;base64,/)
    const decoded = PNG.sync.read(
      Buffer.from(dataUrl.split(',')[1], 'base64'),
    )
    assert.equal(decoded.width, 256)
    assert.equal(decoded.height, 256)
    // Corner pixel is quiet-zone light color #fefefe with full opacity.
    assert.equal(decoded.data[0], 0xfe)
    assert.equal(decoded.data[1], 0xfe)
    assert.equal(decoded.data[2], 0xfe)
    assert.equal(decoded.data[3], 0xff)
  }

  // Alpha colors emit valid tRNS chunk.
  const alphaUrl = await generateQrPng('alpha-test', {
    size: 128,
    dark: '#000000cc',
    light: '#ffffff00',
  })
  const alphaPng = PNG.sync.read(Buffer.from(alphaUrl.split(',')[1], 'base64'))
  assert.equal(alphaPng.width, 128)
  assert.equal(alphaPng.data[3], 0)

  // Min-size validation rejects too-small sizes in a single pass.
  const minSize = getMinQrSize('hello', { margin: 2 })
  const tooSmall = generateQrPngBase64(
    'hello',
    { size: minSize - 1, margin: 2 },
    true,
  )
  assert.deepEqual(tooSmall, { ok: false, minSize })

  // Same QR symbol version/size as default qrcode for numeric, alphanumeric, URLs, UTF-8.
  for (const s of ['12345', 'HELLO 123', 'https://example.com', 'ñandú']) {
    assert.equal(
      getMinQrSize(s),
      Math.ceil(qr.create(s).modules.size + 1),
    )
  }
})

test('session cache deduplicates concurrent checks, caches valid tokens, and evicts on logout', async () => {
  const load = sourceLoader()
  const cache = load('@/data/services/session-cache')

  let calls = 0
  const futureExp = Math.floor(Date.now() / 1000) + 3600
  const verify = async () => {
    calls++
    await new Promise((r) => setTimeout(r, 10))
    return { uid: 'alice', name: 'Alice', exp: futureExp }
  }

  const [a, b, c] = await Promise.all([
    cache.deduplicateSessionVerify('cookie-1', verify),
    cache.deduplicateSessionVerify('cookie-1', verify),
    cache.deduplicateSessionVerify('cookie-1', verify),
  ])
  assert.equal(calls, 1)
  assert.equal(a.uid, 'alice')
  assert.equal(b.uid, 'alice')
  assert.equal(c.uid, 'alice')

  // Warm cache hit does not call verify again.
  const d = await cache.deduplicateSessionVerify('cookie-1', verify)
  assert.equal(calls, 1)
  assert.equal(d.uid, 'alice')

  // Invalidation forces re-verification.
  cache.invalidateCachedSession('cookie-1')
  await cache.deduplicateSessionVerify('cookie-1', verify)
  assert.equal(calls, 2)

  // Expired token is never cached.
  let expCalls = 0
  const expiredVerify = async () => {
    expCalls++
    return { uid: 'bob', exp: Math.floor(Date.now() / 1000) - 10 }
  }
  await cache.deduplicateSessionVerify('expired-cookie', expiredVerify)
  await cache.deduplicateSessionVerify('expired-cookie', expiredVerify)
  assert.equal(expCalls, 2)
})

test('QRs model uses single-query user lookup, projection count, and direct updates', async () => {
  const ops = []
  const docs = new Map([
    [
      'k1',
      {
        userId: 'alice',
        destinationUrl: 'https://a.example',
        disabled: false,
      },
    ],
    [
      'k2',
      {
        userId: 'alice',
        destinationUrl: 'https://b.example',
        disabled: true,
      },
    ],
    [
      'k3',
      {
        userId: 'bob',
        destinationUrl: 'https://c.example',
        disabled: false,
      },
    ],
  ])

  const mockDb = {
    collection(name) {
      return {
        doc(id) {
          return {
            id,
            get: async () => {
              ops.push(`get:${name}/${id}`)
              const d = docs.get(id)
              return { exists: !!d, id, data: () => d }
            },
            update: async (fields) => {
              ops.push(`update:${name}/${id}`)
              Object.assign(docs.get(id), fields)
            },
          }
        },
        where(field, op, value) {
          let projected = null
          const q = {
            select(...fields) {
              projected = fields
              return q
            },
            get: async () => {
              ops.push(`where:${field}${op}${value}:select=${projected?.join(',') ?? '*'}`)
              return {
                docs: [...docs.entries()]
                  .filter(([, d]) => d[field] === value)
                  .map(([id, d]) => ({ id, data: () => d })),
              }
            },
          }
          return q
        },
      }
    },
  }

  const load = sourceLoader({ '@/lib/firebase/admin': { _db: mockDb } })
  const { QRs } = load('@/data/models/QRs')

  const links = await QRs.getLinksByUser('alice')
  assert.equal(links.length, 2)
  assert.deepEqual(ops, ['where:userId==alice:select=*'])

  ops.length = 0
  const counts = await QRs.countByUser('alice')
  assert.deepEqual(counts, { enabled: 1, total: 2 })
  assert.deepEqual(ops, ['where:userId==alice:select=disabled'])

  ops.length = 0
  await QRs.updateUrlByAlias('k1', 'https://new.example')
  await QRs.updateDisabledByAlias('k1', true)
  // Direct updates perform zero prior document reads.
  assert.deepEqual(ops, ['update:/qrs/k1', 'update:/qrs/k1'])
  assert.equal(docs.get('k1').destinationUrl, 'https://new.example')
  assert.equal(docs.get('k1').disabled, true)
})

test('MCP fast dispatcher handles ping, notifications, unknown tools, and parse errors', async () => {
  const load = sourceLoader({
    '@/data/services/dynamic-qr-core': {
      QRQuotaError: class extends Error {},
      QRUserError: class extends Error {},
    },
  })
  const { handleMcpRequest } = load('@/data/mcp/server')

  const post = (body) =>
    handleMcpRequest(
      new Request('https://app.example/api/mcp', {
        method: 'POST',
        headers: {
          accept: 'application/json, text/event-stream',
          'content-type': 'application/json',
        },
        body: typeof body === 'string' ? body : JSON.stringify(body),
      }),
      'alice',
    )

  const ping = await post({ jsonrpc: '2.0', id: 7, method: 'ping' })
  assert.equal(ping.status, 200)
  assert.deepEqual(await ping.json(), { jsonrpc: '2.0', id: 7, result: {} })

  const notif = await post({
    jsonrpc: '2.0',
    method: 'notifications/initialized',
  })
  assert.equal(notif.status, 202)

  const missing = await post({
    jsonrpc: '2.0',
    id: 8,
    method: 'tools/call',
    params: { name: 'does_not_exist', arguments: {} },
  })
  assert.equal(missing.status, 200)
  assert.equal((await missing.json()).result.isError, true)

  const badJson = await post('{not-json')
  assert.equal(badJson.status, 400)
  assert.equal((await badJson.json()).error.code, -32700)
})
