const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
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
        get: async () => ({
          docs: [...docs.keys()]
            .filter((k) => k.startsWith(name + '/'))
            .map(snapshot),
        }),
        doc(id) {
          lookups.push(id)
          return {
            id: `${name}/${id}`,
            collection: (child) => db.collection(name + '/' + id + '/' + child),
            get: async () => snapshot(`${name}/${id}`),
          }
        },
        where(field, op, value) {
          if (op === 'in')
            return {
              get: async () => ({
                docs: value
                  .map((k) => snapshot(name + '/' + k))
                  .filter((s) => s.exists),
              }),
            }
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

function qrFixture({ fetch, mocks } = {}) {
  const { db, docs, writes } = firestoreFixture()
  const events = []
  const worker = new Map()
  const state = { plan: 'free', signedIn: true, quota: { ok: true } }
  const records = {
    get: (key) => docs.get('/qrs/' + key),
    has: (key) => docs.has('/qrs/' + key),
    get size() {
      return [...docs.keys()].filter((key) => key.startsWith('/qrs/')).length
    },
  }
  const qr = (key, owner = 'alice', disabled = false) => {
    const data = {
      userId: owner,
      destinationUrl: 'https://old.example',
      disabled,
      createdAt: Timestamp.now(),
      views: null,
      version: 'original',
    }
    docs.set('/qrs/' + key, data)
    docs.set('/users/' + owner + '//qrs/' + key, { alias: key })
    if (!disabled) worker.set(key, data.destinationUrl)
    return data
  }

  const load = sourceLoader(
    {
      '@/lib/firebase/admin': { adminDb: () => db },
      '@/lib/env': {
        workerEnv: () => ({ url: 'https://qr.example', token: 'worker-token' }),
      },
      '@/data/models/Users': { User: { getPlan: async () => state.plan } },
      '@/data/services/session-service': {
        getSessionUser: async () => (state.signedIn ? { uid: 'alice' } : null),
      },
      '@/data/services/quota-service': {
        checkCanCreateQR: async () => state.quota,
        checkCanEnableQR: async () => state.quota,
        getPlanLimits: async () => ({ enabled: 5, total: 10 }),
      },
      'node:timers/promises': { setTimeout: async () => {} },
      ...mocks,
    },
    fetch ??
      (async (url, init) => {
        const [, , key] = new URL(url).pathname.split('/')
        events.push(init.method)
        if (state.offline) throw new Error('offline')
        if (init.method === 'DELETE') worker.delete(key)
        if (init.method === 'PUT')
          worker.set(key, JSON.parse(init.body).destinationUrl)
        return Response.json({ success: true, views: null })
      }),
  )
  return {
    core: load('@/data/services/dynamic-qr-core'),
    load,
    qr,
    state,
    records,
    worker,
    events,
    db,
    docs,
    writes,
  }
}

module.exports = { sourceLoader, firestoreFixture, qrFixture }
