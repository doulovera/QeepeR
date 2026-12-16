const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const ts = require('typescript')
const { Timestamp } = require('firebase-admin/firestore')

function sourceLoader(mocks = {}, fetch = globalThis.fetch) {
  const cache = new Map()
  function load(name) {
    if (Object.hasOwn(mocks, name)) return mocks[name]
    if (name === '@tanstack/react-start/server-only') return {}
    if (!name.startsWith('@/')) return require(name)
    const filename = path.join(__dirname, '../src', `${name.slice(2)}.ts`)
    if (cache.has(filename)) return cache.get(filename).exports
    const module = { exports: {} }
    cache.set(filename, module)
    const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText
    const localRequire = (dependency) =>
      dependency.startsWith('.')
        ? load(
            `@/${path.relative(path.join(__dirname, '../src'), path.resolve(path.dirname(filename), dependency))}`,
          )
        : load(dependency)
    new Function('require', 'module', 'exports', 'fetch', code)(
      localRequire,
      module,
      module.exports,
      fetch,
    )
    return module.exports
  }
  return load
}

function firestoreFixture() {
  const docs = new Map()
  const lookups = []
  let writes = 0
  let queue = Promise.resolve()
  const snapshot = (id) => ({
    id: id.split('/').at(-1),
    exists: docs.has(id),
    data: () => docs.get(id),
  })
  const db = {
    collection(name) {
      return {
        doc(id) {
          lookups.push(id)
          return {
            id: `${name}/${id}`,
            get: async () => snapshot(`${name}/${id}`),
          }
        },
        where(field, op, value) {
          assert.equal(op, '==')
          return {
            get: async () => ({
              docs: [...docs.keys()]
                .filter(
                  (id) =>
                    id.startsWith(`${name}/`) && docs.get(id)[field] === value,
                )
                .map(snapshot),
            }),
          }
        },
      }
    },
    runTransaction(action) {
      const result = queue.then(() =>
        action({
          get: (ref) => ref.get(),
          create(ref, data) {
            assert.equal(docs.has(ref.id), false)
            docs.set(ref.id, data)
          },
          set(ref, data) {
            docs.set(ref.id, { ...docs.get(ref.id), ...data })
          },
          update(ref, data) {
            writes++
            docs.set(ref.id, { ...docs.get(ref.id), ...data })
          },
          delete(ref) {
            writes++
            docs.delete(ref.id)
          },
        }),
      )
      queue = result.catch(() => {})
      return result
    },
  }
  return { db, docs, lookups, writes: () => writes }
}

function keyFixture() {
  const fixture = firestoreFixture()
  const load = sourceLoader({
    '@/lib/firebase/admin': { adminDb: () => fixture.db },
  })
  return { ...fixture, service: load('@/data/services/api-key-service'), load }
}

function qrFixture() {
  const events = []
  const records = new Map()
  const worker = new Map()
  const state = {
    plan: 'free',
    signedIn: true,
    failSave: false,
    failUpdate: false,
    failDisabled: false,
    failDelete: false,
    quota: { ok: true },
  }
  let nextKey = 0
  const qr = (key, owner = 'alice', disabled = false) => {
    const data = {
      alias: key,
      userId: owner,
      destinationUrl: 'https://old.example',
      disabled,
      createdAt: Timestamp.now(),
      views: null,
    }
    records.set(key, data)
    if (!disabled) worker.set(key, data.destinationUrl)
    return data
  }
  const load = sourceLoader({
    '@/utils/get-worker-url': {
      getWorkerUrl: (key) => `https://qr.example/${key}`,
    },
    '@/data/models/Users': { User: { getPlan: async () => state.plan } },
    '@/data/services/session-service': {
      getSessionUser: async () => (state.signedIn ? { uid: 'alice' } : null),
    },
    '@/data/models/QRs': {
      QRs: {
        countByUser: async (uid) => ({
          total: [...records.values()].filter((qr) => qr.userId === uid).length,
          enabled: [...records.values()].filter(
            (qr) => qr.userId === uid && !qr.disabled,
          ).length,
        }),
      },
    },
    '@/data/services/quota-service': {
      checkCanCreateQR: async () => state.quota,
      checkCanEnableQR: async () => state.quota,
      getPlanLimits: async () => ({ enabled: 5, total: 10 }),
    },
    '@/data/services/qr-db-service': {
      getOneQRInDB: async (key) => records.get(key),
      listUserQrs: async () => [...records.values()], // includes stale foreign index entries
      addQR: async (key, { url, uid }) => {
        events.push('save')
        if (state.failSave) return undefined
        const data = {
          alias: key,
          userId: uid,
          destinationUrl: url,
          disabled: false,
          createdAt: Timestamp.now(),
          views: null,
        }
        records.set(key, data)
        return data
      },
      updateQRUrlInDB: async (key, url) => {
        events.push('db-url')
        if (state.failUpdate) return false
        records.get(key).destinationUrl = url
        return true
      },
      updateDisableQRInDB: async (key, value) => {
        events.push('db-disabled')
        if (state.failDisabled) return false
        records.get(key).disabled = value
        return true
      },
      deleteQRInDB: async (key) => {
        events.push('db-delete')
        return state.failDelete ? false : records.delete(key)
      },
    },
    '@/data/services/qr-object-service': {
      createWorkerQR: async (url, override) => {
        events.push('worker-create')
        const key = override?.key ?? `qr${++nextKey}`
        worker.set(key, url)
        return { key, url: `https://qr.example/${key}` }
      },
      deleteWorkerQR: async (key) => {
        events.push('worker-delete')
        return worker.delete(key) ? 'deleted' : 'missing'
      },
      setWorkerViewTracking: async (key, enabled) => {
        events.push(enabled ? 'views-on' : 'views-off')
        return { enabled: !enabled, legacyViews: null }
      },
      updateUrlWorkerQR: async (key, url) => {
        events.push('worker-url')
        worker.set(key, url)
        return true
      },
    },
  })
  return {
    core: load('@/data/services/dynamic-qr-core'),
    load,
    qr,
    state,
    records,
    worker,
    events,
  }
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

test('create rollback deletes the worker link when Firestore save fails', async () => {
  const f = qrFixture()
  f.state.failSave = true
  await assert.rejects(
    f.core.createDynamicQRForUser('alice', 'https://new.example'),
    /save QR/,
  )
  assert.deepEqual(f.events, ['worker-create', 'save', 'worker-delete'])
  assert.equal(f.worker.size, 0)
})

test('URL update rollback restores the old active destination; disabled QR skips worker', async () => {
  const f = qrFixture()
  f.qr('owned')
  f.state.failUpdate = true
  await assert.rejects(
    f.core.updateDynamicQRUrlForUser('alice', 'owned', 'https://new.example'),
  )
  assert.deepEqual(f.events, ['worker-url', 'db-url', 'worker-url'])
  assert.equal(f.worker.get('owned'), 'https://old.example')
  f.events.length = 0
  f.qr('disabled', 'alice', true)
  f.state.failUpdate = false
  await f.core.updateDynamicQRUrlForUser(
    'alice',
    'disabled',
    'http://new.example',
  )
  assert.deepEqual(f.events, ['db-url'])
})

test('disable/delete rollback restores existing links but never restores missing ones', async () => {
  for (const operation of ['disable', 'delete']) {
    for (const exists of [true, false]) {
      const f = qrFixture()
      f.qr('owned')
      if (!exists) f.worker.delete('owned')
      f.state[operation === 'disable' ? 'failDisabled' : 'failDelete'] = true
      await assert.rejects(
        f.core[
          operation === 'disable'
            ? 'disableDynamicQRForUser'
            : 'deleteDynamicQRForUser'
        ]('alice', 'owned'),
      )
      assert.deepEqual(f.events, [
        'worker-delete',
        operation === 'disable' ? 'db-disabled' : 'db-delete',
        ...(exists ? ['worker-create'] : []),
      ])
      assert.equal(f.worker.has('owned'), exists)
    }
  }
})

test('enable rollback removes a new link; quota rejection never touches worker', async () => {
  const f = qrFixture()
  f.qr('disabled', 'alice', true)
  f.state.failDisabled = true
  await assert.rejects(f.core.enableDynamicQRForUser('alice', 'disabled'))
  assert.deepEqual(f.events, ['worker-create', 'db-disabled', 'worker-delete'])
  f.events.length = 0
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

// Exercise the real Worker routes, app callback and persistence logic together.
// The fake Firestore serializes transactions and the fake KV only stores strings.
function viewsFixture() {
  const { db, docs, writes } = firestoreFixture()
  const destination = 'https://destination.example'
  const kv = new Map([['test', destination]])
  const tasks = []
  const events = []
  const env = {
    TOKEN_KEY: 'worker-token',
    VIEWS_URL: 'https://app.example/api/views',
    KV: {
      get: async (key) => kv.get(key) ?? null,
      put: async (key, value) => kv.set(key, value),
      delete: async (key) => kv.delete(key),
    },
  }
  const ctx = { waitUntil: (task) => tasks.push(task) }
  const load = sourceLoader(
    {
      '@/lib/firebase/admin': { adminDb: () => db },
      '@/lib/env': {
        workerEnv: () => ({
          url: 'https://worker.example',
          token: env.TOKEN_KEY,
        }),
      },
    },
    async (url, init) => {
      const request = new Request(url, init)
      if (url === env.VIEWS_URL) {
        events.push(JSON.parse(init.body))
        return service.handleViewRequest(request)
      }
      assert.equal(new URL(url).origin, 'https://worker.example')
      return worker.fetch(request, env, ctx)
    },
  )
  const worker = load('@/../functions/index').default
  const service = load('@/data/services/qr-views')
  const qr = () => docs.get('/qrs/test')
  docs.set('/qrs/test', {
    userId: 'alice',
    disabled: false,
    views: null,
    destinationUrl: destination,
  })
  return {
    kv,
    env,
    events,
    docs,
    db,
    writes,
    qr,
    service,
    destination,
    set: (enabled) => service.setViewTrackingForUser('alice', 'test', enabled),
    request: (path, init) => worker.request(path, init, env, ctx),
    flush: () => Promise.all(tasks.splice(0)),
  }
}

test('only opted-in GET redirects count, including concurrent visits and zero', async () => {
  const f = viewsFixture()
  for (const value of [undefined, 'null', 'bad', '12bad', '-1']) {
    if (value) f.kv.set('views:test', value)
    const response = await f.request('/test')
    assert.equal(response.status, 302)
    assert.equal(response.headers.get('location'), f.destination)
  }
  await f.flush()
  assert.equal(f.events.length, 0)
  assert.equal(f.writes(), 0)

  await f.set(true)
  assert.equal(f.qr().views, 0)
  assert.equal((await f.request('/test', { method: 'HEAD' })).status, 302)
  assert.equal((await f.request('/missing')).status, 404)
  assert.equal((await f.request('/views:test')).status, 404)
  await f.flush()
  assert.equal(f.events.length, 0)

  await Promise.all(Array.from({ length: 8 }, () => f.request('/test')))
  await f.flush()
  assert.equal(f.qr().views, 8)
  const info = await f.request('/code/test/info', {
    headers: { Authorization: 'Bearer worker-token' },
  })
  assert.deepEqual((await info.json()).response, {
    views: 8,
    viewsDisabled: false,
    destinationUrl: f.destination,
  })
  assert.equal(f.qr().views, 8)
})

test('legacy totals survive disabling tracking, pausing, and re-enabling', async () => {
  const f = viewsFixture()
  f.kv.set('views:test', '5')
  await f.request('/test')
  await f.flush()
  assert.equal(f.qr().views, 6)
  await f.set(false)
  await f.request('/test')
  await f.flush()
  assert.equal(f.events.length, 1)
  // A stale Worker can still see the old flag after an opt-out or pause.
  f.kv.set('views:test', '5')
  await f.request('/test')
  await f.flush()
  assert.equal(f.qr().views, 6)
  await f.set(true)
  f.qr().disabled = true
  await f.request('/test')
  await f.flush()
  assert.equal(f.qr().views, 6)
  f.qr().disabled = false
  await f.request('/test')
  await f.flush()
  assert.equal(f.qr().views, 7)
  f.docs.delete('/qrs/test')
  await f.request('/test')
  await f.flush()
  assert.equal(f.qr(), undefined)
})

test('tracking requires ownership and authenticated Worker requests', async () => {
  const f = viewsFixture()
  await assert.rejects(
    f.service.setViewTrackingForUser('bob', 'test', true),
    /unauthorized/,
  )
  const response = await f.request('/code/test/views', {
    method: 'PUT',
    body: JSON.stringify({ enabled: true }),
  })
  assert.equal(response.status, 401)
  assert.equal(f.kv.has('views:test'), false)
  for (const [token, key, status] of [
    ['other-secret', 'test', 401],
    ['worker-token', '../test', 400],
  ]) {
    const result = await f.service.handleViewRequest(
      new Request(f.env.VIEWS_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key, record: true, legacyViews: 0 }),
      }),
    )
    assert.equal(result.status, status)
  }
  assert.equal(f.writes(), 0)
})

test('counter failures preserve redirects and failed setting changes roll back', async (t) => {
  const f = viewsFixture()
  f.db.runTransaction = async () => {
    throw new Error('offline')
  }
  await assert.rejects(f.set(true), /offline/)
  assert.equal(f.kv.has('views:test'), false)
  f.kv.set('views:test', '0')
  await assert.rejects(f.set(false), /offline/)
  assert.equal(f.kv.get('views:test'), '0')
  const log = t.mock.method(console, 'error', () => {})
  const response = await f.request('/test')
  assert.equal(response.headers.get('location'), f.destination)
  await f.flush()
  assert.equal(log.mock.callCount(), 1)
  assert.equal(f.writes(), 0)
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
  await f.core.disableDynamicQRForUser('alice', qr.alias)
  assert.equal(f.events.includes('views-off'), false)
  await f.core.deleteDynamicQRForUser('alice', qr.alias)
  assert.deepEqual(f.events.slice(-2), ['db-delete', 'views-off'])
})
