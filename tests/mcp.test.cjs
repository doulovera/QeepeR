const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const test = require('node:test')
const { Timestamp } = require('firebase-admin/firestore')
const { sourceLoader, firestoreFixture, qrFixture } = require('./fixtures.cjs')

function keyFixture() {
  const fixture = firestoreFixture()
  const load = sourceLoader({
    '@/lib/firebase/admin': { adminDb: () => fixture.db },
  })
  return { ...fixture, service: load('@/data/services/api-key-service'), load }
}

test('API keys store only a hash and display metadata, scoped by owner', async () => {
  const f = keyFixture()
  const created = await f.service.createApiKeyForUser('alice', ' Claude ')
  assert.match(created.key, /^qk_live_[A-Za-z0-9_-]{43}$/)
  const hash = createHash('sha256').update(created.key).digest('hex')
  assert.equal(created.metadata.id, hash)
  const stored = f.docs.get(`/apiKeys/${hash}`)
  assert.equal(stored.hash, hash)
  assert.equal(stored.name, 'Claude')
  assert.equal(JSON.stringify(stored).includes(created.key), false)
  assert.equal('hash' in created.metadata, false)
  assert.equal((await f.service.listApiKeysForUser('alice')).length, 1)
  assert.deepEqual(await f.service.listApiKeysForUser('bob'), [])
  await assert.rejects(f.service.revokeApiKeyForUser('bob', hash), /not_found/)
  assert.equal((await f.service.resolveApiKey(created.key)).uid, 'alice')
  await f.service.revokeApiKeyForUser('alice', hash)
  assert.equal(await f.service.resolveApiKey(created.key), null)
  assert.equal(await f.service.resolveApiKey('qk_live_invalid'), null)
})

test('concurrent key creation respects the active cap; revocation frees a slot', async () => {
  const f = keyFixture()
  const results = await Promise.allSettled(
    Array.from({ length: 12 }, (_, i) =>
      f.service.createApiKeyForUser('alice', `key ${i}`),
    ),
  )
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 10)
  assert.equal(
    results.filter(
      (r) => r.status === 'rejected' && r.reason.code === 'key_limit',
    ).length,
    2,
  )
  await f.service.revokeApiKeyForUser('alice', results[0].value.metadata.id)
  await f.service.createApiKeyForUser('alice', 'replacement')
})

test('last-used writes are throttled, and deferred touches cannot revive a revoked key', async () => {
  const f = keyFixture()
  const { key, metadata } = await f.service.createApiKeyForUser(
    'alice',
    'client',
  )
  const first = await f.service.resolveApiKey(key)
  const second = await f.service.resolveApiKey(key)
  assert.equal(f.writes(), 0)
  await Promise.all([first.touchLastUsed(), second.touchLastUsed()])
  assert.equal(f.writes(), 1)
  await (await f.service.resolveApiKey(key)).touchLastUsed()
  assert.equal(f.writes(), 1)
  f.docs.get(`/apiKeys/${metadata.id}`).lastUsedAt = Timestamp.fromMillis(
    Date.now() - 61_000,
  )
  const stale = await f.service.resolveApiKey(key)
  await f.service.revokeApiKeyForUser('alice', metadata.id)
  const writesBefore = f.writes()
  await stale.touchLastUsed()
  assert.equal(f.writes(), writesBefore)
})

test('only the owner can remove a key, and only once it is revoked', async () => {
  const f = keyFixture()
  const revoked = await f.service.createApiKeyForUser('alice', 'old')
  const active = await f.service.createApiKeyForUser('alice', 'live')
  const foreign = await f.service.createApiKeyForUser('bob', 'bob old')
  await f.service.revokeApiKeyForUser('alice', revoked.metadata.id)
  await f.service.revokeApiKeyForUser('bob', foreign.metadata.id)
  const before = JSON.stringify([...f.docs])
  const writes = f.writes()

  await assert.rejects(
    f.service.deleteRevokedApiKeyForUser('alice', active.metadata.id),
    /not_revoked/,
  )
  await assert.rejects(
    f.service.deleteRevokedApiKeyForUser('alice', foreign.metadata.id),
    /not_found/,
  )
  await assert.rejects(
    f.service.deleteRevokedApiKeyForUser('bob', revoked.metadata.id),
    /not_found/,
  )
  const lookupCount = f.lookups.length
  for (const id of ['', 'id', '../users/alice', 'A'.repeat(64), null, 42])
    await assert.rejects(
      f.service.deleteRevokedApiKeyForUser('alice', id),
      /not_found/,
    )
  assert.equal(f.lookups.length, lookupCount) // never reaches Firestore
  await assert.rejects(
    f.service.deleteRevokedApiKeyForUser('alice', 'f'.repeat(64)),
    /not_found/,
  )
  await assert.rejects(
    f.service.deleteRevokedApiKeyForUser('', revoked.metadata.id),
    /Unauthorized/,
  )
  // Rejections write nothing, and the active key still works.
  assert.equal(f.writes(), writes)
  assert.equal(JSON.stringify([...f.docs]), before)
  assert.equal((await f.service.resolveApiKey(active.key)).uid, 'alice')

  await f.service.deleteRevokedApiKeyForUser('alice', revoked.metadata.id)
  assert.equal(f.docs.has(`/apiKeys/${revoked.metadata.id}`), false)
  assert.deepEqual(
    (await f.service.listApiKeysForUser('alice')).map(({ id }) => id),
    [active.metadata.id],
  )
  assert.equal((await f.service.listApiKeysForUser('bob')).length, 1)
  // Removing it again finds nothing to remove.
  await assert.rejects(
    f.service.deleteRevokedApiKeyForUser('alice', revoked.metadata.id),
    /not_found/,
  )
})

test('a removed key never comes back through auth, revocation or last-used writes', async () => {
  const f = keyFixture()
  const { key, metadata } = await f.service.createApiKeyForUser('alice', 'old')
  const doc = `/apiKeys/${metadata.id}`
  f.docs.get(doc).lastUsedAt = Timestamp.fromMillis(Date.now() - 61_000)
  const stale = await f.service.resolveApiKey(key)
  await f.service.revokeApiKeyForUser('alice', metadata.id)
  await f.service.deleteRevokedApiKeyForUser('alice', metadata.id)
  const writes = f.writes()

  assert.equal(await f.service.resolveApiKey(key), null)
  await stale.touchLastUsed()
  await assert.rejects(
    f.service.revokeApiKeyForUser('alice', metadata.id),
    /not_found/,
  )
  assert.equal(f.writes(), writes)
  assert.equal(f.docs.has(doc), false)
  assert.deepEqual(await f.service.listApiKeysForUser('alice'), [])
})

test('concurrent removals of one revoked key delete it exactly once', async () => {
  const f = keyFixture()
  const { metadata } = await f.service.createApiKeyForUser('alice', 'old')
  await f.service.revokeApiKeyForUser('alice', metadata.id)
  const writes = f.writes()
  const results = await Promise.allSettled([
    f.service.deleteRevokedApiKeyForUser('alice', metadata.id),
    f.service.deleteRevokedApiKeyForUser('alice', metadata.id),
  ])
  assert.deepEqual(
    results.map((r) => r.status),
    ['fulfilled', 'rejected'],
  )
  assert.equal(results[1].reason.code, 'not_found')
  assert.equal(f.writes(), writes + 1)
})

test('remove action uses the signed-in account, never a caller-supplied one', async () => {
  const calls = []
  class ApiKeyError extends Error {
    constructor(code) {
      super(code)
      this.code = code
    }
  }
  const actions = sourceLoader({
    '@/data/services/session-service': {
      getSessionUser: async () => ({ uid: 'alice' }),
    },
    '@/data/services/api-key-service': {
      ApiKeyError,
      async deleteRevokedApiKeyForUser(uid, id) {
        calls.push([uid, id])
        if (id === 'active') throw new ApiKeyError('not_revoked')
      },
    },
  })('@/data/actions/api-key-actions')
  assert.deepEqual(await actions.removeRevokedApiKey('old'), {
    ok: true,
    data: undefined,
  })
  assert.deepEqual(await actions.removeRevokedApiKey('active'), {
    ok: false,
    error: 'not_revoked',
  })
  assert.deepEqual(calls, [
    ['alice', 'old'],
    ['alice', 'active'],
  ])
})

test('cookie actions reject anonymous key management', async () => {
  const actions = sourceLoader({
    '@/data/services/session-service': { getSessionUser: async () => null },
    '@/data/services/api-key-service': {},
  })('@/data/actions/api-key-actions')
  for (const result of await Promise.all([
    actions.createApiKey('name'),
    actions.listApiKeys(),
    actions.revokeApiKey('id'),
    actions.removeRevokedApiKey('id'),
  ])) {
    assert.deepEqual(result, { ok: false, error: 'unauthorized' })
  }
})

test('core rejects foreign-account operations and unsafe URLs before worker writes', async () => {
  const f = qrFixture()
  f.qr('foreign', 'bob')
  f.docs.set('/users/alice//qrs/foreign', { alias: 'foreign' })
  for (const operation of [
    () => f.core.getOwnedQR('foreign', 'alice'),
    () =>
      f.core.updateDynamicQRUrlForUser(
        'alice',
        'foreign',
        'https://new.example',
      ),
    () => f.core.enableDynamicQRForUser('alice', 'foreign'),
    () => f.core.disableDynamicQRForUser('alice', 'foreign'),
    () => f.core.deleteDynamicQRForUser('alice', 'foreign'),
  ])
    await assert.rejects(operation(), /unauthorized/)
  for (const url of [
    'javascript:alert(1)',
    'ftp://example.com',
    'data:text/plain,test',
    'bad',
  ]) {
    await assert.rejects(
      f.core.createDynamicQRForUser('alice', url),
      /HTTP or HTTPS/,
    )
    await assert.rejects(
      f.core.updateDynamicQRUrlForUser('alice', 'foreign', url),
      /HTTP or HTTPS/,
    )
  }
  assert.deepEqual(f.events, [])
  assert.deepEqual(await f.core.listDynamicQRsForUser('alice'), [])
})

test('collisions retry without changing the existing QR, index, or redirect', async () => {
  const aliases = [Buffer.alloc(12, 1), Buffer.alloc(12, 2)]
  const first = aliases[0].toString('base64url')
  const f = qrFixture({
    mocks: {
      'node:crypto': {
        ...require('node:crypto'),
        randomBytes: () => aliases.shift(),
      },
    },
  })
  f.qr(first, 'bob')
  const { key } = await f.core.createDynamicQRForUser(
    'alice',
    'https://new.example',
  )
  assert.notEqual(key, first)
  assert.equal(f.records.get(first).userId, 'bob')
  assert.equal(f.worker.get(first), 'https://old.example')
  assert.deepEqual(f.events, ['PUT'])
})

test('failed final commits restore the authoritative state for every mutation', async () => {
  for (const method of [
    'create',
    'update',
    'disable',
    'enable',
    'delete',
    'tracking',
  ]) {
    const f = qrFixture()
    if (method !== 'create') f.qr('owned', 'alice', method === 'enable')
    const initial = new Map(f.worker)
    const tx = f.db.runTransaction.bind(f.db)
    let calls = 0
    f.db.runTransaction = (action) =>
      ++calls === 2 ? Promise.reject(new Error('commit failed')) : tx(action)
    const action = {
      create: () =>
        f.core.createDynamicQRForUser('alice', 'https://new.example'),
      update: () =>
        f.core.updateDynamicQRUrlForUser(
          'alice',
          'owned',
          'https://new.example',
        ),
      disable: () => f.core.disableDynamicQRForUser('alice', 'owned'),
      enable: () => f.core.enableDynamicQRForUser('alice', 'owned'),
      delete: () => f.core.deleteDynamicQRForUser('alice', 'owned'),
      tracking: () => f.core.setViewTrackingForUser('alice', 'owned', true),
    }
    await assert.rejects(action[method](), /commit failed/)
    assert.deepEqual(f.worker, initial, method)
    assert.equal(
      [...f.docs.keys()].some((k) => k.startsWith('qrSync/')),
      false,
    )
  }
})

test('a failed restore is retried after the lease expires and only for the owner', async (t) => {
  const f = qrFixture()
  f.qr('owned')
  f.state.offline = true
  t.mock.method(console, 'error', () => {})
  await assert.rejects(
    f.core.disableDynamicQRForUser('alice', 'owned'),
    /offline/,
  )
  assert.equal(f.records.get('owned').disabled, false)
  f.state.offline = false
  f.worker.delete('owned')
  f.docs.get('qrSync/owned').expires = 0
  await f.core.listDynamicQRsForUser('bob')
  assert.equal(f.worker.has('owned'), false)
  await f.core.listDynamicQRsForUser('alice')
  assert.equal(f.worker.get('owned'), 'https://old.example')
  assert.equal(f.docs.has('qrSync/owned'), false)
})

test('owner detail and edit requests recover expired publications without a list request', async () => {
  const f = qrFixture()
  f.qr('owned')
  const abandon = () => {
    f.worker.delete('owned')
    f.docs.set('qrSync/owned', { uid: 'alice', token: 'expired', expires: 0 })
  }
  abandon()
  await assert.rejects(f.core.getOwnedQR('owned', 'bob'), /unauthorized/)
  assert.equal(f.worker.has('owned'), false)
  await f.core.getOwnedQR('owned', 'alice')
  assert.equal(f.worker.get('owned'), 'https://old.example')
  abandon()
  await f.core.updateDynamicQRUrlForUser(
    'alice',
    'owned',
    'https://new.example',
  )
  assert.equal(f.worker.get('owned'), 'https://new.example')
  assert.equal(f.docs.has('qrSync/owned'), false)
})

test('paused edits stay local and quota rejection never touches worker', async () => {
  const f = qrFixture()
  f.qr('disabled', 'alice', true)
  await f.core.updateDynamicQRUrlForUser(
    'alice',
    'disabled',
    'https://new.example',
  )
  await f.core.setViewTrackingForUser('alice', 'disabled', true)
  assert.equal(f.records.get('disabled').views, 0)
  assert.equal(f.records.get('disabled').destinationUrl, 'https://new.example')
  f.state.quota = { ok: false, error: 'enabled_limit', limit: 5 }
  await assert.rejects(
    f.core.enableDynamicQRForUser('alice', 'disabled'),
    /limit reached \(5\)/,
  )
  await assert.rejects(
    f.core.createDynamicQRForUser('alice', 'https://new.example'),
    /limit reached \(5\)/,
  )
  assert.deepEqual(f.events, [])
})

function routeFixture() {
  const f = qrFixture()
  const deferred = []
  const { handleMcpRequest } = sourceLoader({
    '@/data/mcp/server': f.load('@/data/mcp/server'),
    '@/data/services/api-key-service': {
      resolveApiKey: async (key) =>
        key === 'valid'
          ? { uid: 'alice', touchLastUsed: async () => {} }
          : null,
    },
  })('@/data/mcp/handler')
  async function request(
    method,
    params = {},
    headers = {},
    httpMethod = 'POST',
  ) {
    return handleMcpRequest(
      new Request('https://app.example/api/mcp', {
        method: httpMethod,
        headers: {
          authorization: 'Bearer valid',
          accept: 'application/json, text/event-stream',
          'content-type': 'application/json',
          ...headers,
        },
        ...(httpMethod === 'POST'
          ? { body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }
          : {}),
      }),
      (task) => deferred.push(task),
    )
  }
  async function call(name, args = {}) {
    const response = await request('tools/call', { name, arguments: args })
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('mcp-session-id'), null)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const body = await response.json()
    assert.equal(body.error, undefined, JSON.stringify(body))
    return body.result
  }
  return { ...f, request, call, deferred }
}

test('HTTP auth requires bearer keys, rejects foreign origins and uses no sessions', async () => {
  const f = routeFixture()
  for (const authorization of ['', 'Bearer revoked', 'Basic valid']) {
    const response = await f.request('tools/list', {}, { authorization })
    assert.equal(response.status, 401)
    assert.match(response.headers.get('www-authenticate'), /^Bearer /)
  }
  assert.equal(
    (await f.request('tools/list', {}, { origin: 'https://evil.example' }))
      .status,
    403,
  )
  assert.equal((await f.request('tools/list', {}, {}, 'GET')).status, 405)
  assert.equal((await f.request('tools/list', {}, {}, 'DELETE')).status, 405)
  const initialized = await f.request('initialize', {
    protocolVersion: '2025-11-25',
    capabilities: {},
    clientInfo: { name: 'test', version: '1' },
  })
  assert.equal(initialized.status, 200)
  assert.equal(initialized.headers.get('mcp-session-id'), null)
  const response = await f.request('tools/list')
  const { result } = await response.json()
  assert.equal(result.tools.length, 9)
  assert.equal(
    result.tools.find((t) => t.name === 'delete_dynamic_qr').annotations
      .destructiveHint,
    true,
  )
  assert.equal(
    result.tools.find((t) => t.name === 'list_dynamic_qrs').annotations
      .readOnlyHint,
    true,
  )
  assert.ok(f.deferred.length > 0)
})

test('MCP generates SVG/real PNG images, filters image-free lists and rejects invalid inputs', async () => {
  const f = routeFixture()
  const svg = await f.call('generate_static_qr', { content: 'hello' })
  assert.match(svg.structuredContent.svg, /<svg/)
  const png = await f.call('generate_static_qr', {
    content: 'hello',
    format: 'png',
    size: 256,
  })
  const bytes = Buffer.from(
    png.content.find((c) => c.type === 'image').data,
    'base64',
  )
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG')
  assert.equal(bytes.readUInt32BE(16), 256)
  assert.equal(
    (await f.call('generate_static_qr', { content: 'hello', size: 100000 }))
      .isError,
    true,
  )
  f.qr('owned')
  f.qr('disabled', 'alice', true)
  f.qr('foreign', 'bob')
  f.docs.set('/users/alice//qrs/foreign', { alias: 'foreign' })
  const listed = await f.call('list_dynamic_qrs', {
    disabled: true,
    search: 'OLD.EXAMPLE',
  })
  assert.deepEqual(
    listed.structuredContent.qrs.map((qr) => qr.key),
    ['disabled'],
  )
  assert.equal('svg' in listed.structuredContent.qrs[0], false)
  assert.equal(
    (await f.call('get_dynamic_qr', { key: 'foreign' })).isError,
    true,
  )
  const owned = await f.call('get_dynamic_qr', { key: 'owned', format: 'png' })
  assert.equal(owned.structuredContent.destinationUrl, 'https://old.example')
  assert.equal(
    owned.content.some((c) => c.type === 'image'),
    true,
  )
})

test('MCP binds mutations to the authenticated account and reports readable quota errors', async () => {
  const f = routeFixture()
  const created = await f.call('create_dynamic_qr', {
    url: 'https://new.example',
    uid: 'bob',
  })
  const key = created.structuredContent.key
  assert.equal(f.records.get(key).userId, 'alice')
  await f.call('update_dynamic_qr_url', { key, url: 'https://updated.example' })
  assert.equal(f.records.get(key).destinationUrl, 'https://updated.example')
  await f.call('disable_dynamic_qr', { key })
  assert.equal(f.records.get(key).disabled, true)
  f.state.quota = { ok: false, error: 'enabled_limit', limit: 5 }
  const quota = await f.call('enable_dynamic_qr', { key })
  assert.equal(quota.isError, true)
  assert.equal(quota.structuredContent.limit, 5)
  assert.match(quota.content[0].text, /limit reached \(5\)/)
  f.state.quota = { ok: true }
  await f.call('enable_dynamic_qr', { key })
  const usage = await f.call('get_plan_usage')
  assert.deepEqual(usage.structuredContent, {
    plan: 'free',
    enabled: 1,
    total: 1,
    limits: { enabled: 5, total: 10 },
  })
  await f.call('delete_dynamic_qr', { key })
  assert.equal(f.records.has(key), false)
  assert.equal(f.worker.has(key), false)
})

test('web actions preserve short link, SVG, list, boolean and quota-result contracts', async () => {
  const f = qrFixture()
  const actions = f.load('@/data/actions/dynamic-code-actions')
  const created = await actions.createDynamicQR('https://new.example')
  assert.equal(created.ok, true)
  const { list, activeLimit } = await actions.getQrDashboard()
  assert.deepEqual(created.data, {
    alias: list[0].alias,
    shortUrl: list[0].shortUrl,
  })
  assert.equal(list[0].destinationUrl, 'https://new.example')
  assert.equal(typeof list[0].createdAt, 'string')
  assert.match(list[0].svg, /<svg/)
  assert.equal(activeLimit, 5)
  assert.equal(await actions.disableDynamicQR(list[0].alias), true)
  f.state.quota = { ok: false, error: 'enabled_limit', limit: 5 }
  assert.deepEqual(await actions.enableDynamicQR(list[0].alias), {
    ok: false,
    error: 'enabled_limit',
    limit: 5,
  })
  assert.deepEqual(await actions.createDynamicQR('https://new.example'), {
    ok: false,
    error: 'enabled_limit',
    limit: 5,
  })
  f.state.quota = { ok: true }
  assert.deepEqual(await actions.enableDynamicQR(list[0].alias), {
    ok: true,
    data: null,
  })
  assert.equal(
    await actions.updateUrlDynamicQR(list[0].alias, 'https://updated.example'),
    true,
  )
  assert.equal(await actions.deleteDynamicQR(list[0].alias), true)
})

test('web create action reports a missing session without creating a code', async () => {
  const f = qrFixture()
  const actions = f.load('@/data/actions/dynamic-code-actions')
  f.state.signedIn = false
  assert.deepEqual(await actions.createDynamicQR('https://new.example'), {
    ok: false,
    error: 'unauthorized',
  })
  assert.equal(f.records.size, 0)
  assert.equal(f.worker.size, 0)
})

test('typed links become web URLs or are rejected', () => {
  const { toWebUrl } = sourceLoader()('@/utils/to-web-url')
  assert.equal(toWebUrl(' example.com/a?b=1 '), 'https://example.com/a?b=1')
  assert.equal(toWebUrl('http://example.com'), 'http://example.com')
  for (const value of ['', 'two words', 'a%20b', 'ftp://example.com']) {
    assert.equal(toWebUrl(value), null)
  }
})

test('short content keeps the same QR grid as the sample', () => {
  const { generateQrSvg } = sourceLoader()('@/utils/generate-qr')
  const grid = (content) => generateQrSvg(content).match(/viewBox="([^"]+)"/)[1]
  assert.equal(grid('h'), '0 0 33 33')
  assert.equal(grid('https://qr.doulo.dev'), '0 0 33 33')
})

test('unlimited plan usage returns JSON nulls for both limits', async () => {
  const f = routeFixture()
  f.state.plan = 'unlimited'
  const result = await f.call('get_plan_usage')
  assert.deepEqual(result.structuredContent.limits, {
    enabled: null,
    total: null,
  })
})

test('dashboard and MCP distinguish zero from off, and only deletion clears tracking', async () => {
  const f = qrFixture()
  const qr = f.qr('tracked')
  const actions = f.load('@/data/actions/dynamic-code-actions')
  for (const [views, viewsEnabled, expected] of [
    [null, undefined, null],
    [0, true, 0],
    [7, false, null],
    [7, true, 7],
  ]) {
    Object.assign(qr, { views, viewsEnabled })
    assert.equal(f.core.qrDetails(qr).views, expected)
    assert.equal((await actions.getQrDashboard()).list[0].views, expected)
  }
  await f.core.disableDynamicQRForUser('alice', 'tracked')
  assert.equal(f.records.get('tracked').views, 7)
  await f.core.deleteDynamicQRForUser('alice', 'tracked')
  assert.equal(f.records.has('tracked'), false)
})

test('an in-flight publication excludes competing edits and preserves new views', async () => {
  const started = Promise.withResolvers()
  const finish = Promise.withResolvers()
  const f = qrFixture({
    fetch: async () => {
      started.resolve()
      await finish.promise
      return Response.json({ success: true })
    },
  })
  const qr = f.qr('owned')
  Object.assign(qr, { viewsEnabled: true, views: 5 })
  const update = f.core.updateDynamicQRUrlForUser(
    'alice',
    'owned',
    'https://new.example/',
  )
  await started.promise
  try {
    await assert.rejects(
      f.core.disableDynamicQRForUser('alice', 'owned'),
      /changed during update/,
    )
    qr.views++
  } finally {
    finish.resolve()
  }
  await update
  assert.equal(f.records.get('owned').views, 6)
  assert.equal(f.records.get('owned').disabled, false)
  assert.equal(f.records.get('owned').destinationUrl, 'https://new.example/')
})

test('losing the first Worker response retries the same version', async () => {
  const attempts = []
  const f = qrFixture({
    fetch: async (url, init) => {
      attempts.push([url, init.body])
      if (attempts.length === 1) throw new Error('timeout')
      return Response.json({ success: true })
    },
  })
  const { key } = await f.core.createDynamicQRForUser(
    'alice',
    'https://new.example/',
  )
  assert.equal(attempts.length, 2)
  assert.deepEqual(attempts[0], attempts[1])
  assert.equal(f.records.get(key).version, JSON.parse(attempts[0][1]).version)
})
