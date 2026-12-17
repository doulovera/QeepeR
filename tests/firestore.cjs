const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { randomUUID } = require('node:crypto')
const { createServer } = require('node:net')
const test = require('node:test')
const { Firestore } = require('firebase-admin/firestore')
const { fixture, eventually } = require('./worker-fixture.cjs')

// Always start a private, ephemeral emulator. Never consume project credentials.
async function start(t) {
  const jar = process.env.FIRESTORE_EMULATOR_JAR
  assert.ok(
    jar,
    'Set FIRESTORE_EMULATOR_JAR to the local Firestore emulator JAR',
  )
  const portProbe = createServer().listen(0, '127.0.0.1')
  await once(portProbe, 'listening')
  const port = portProbe.address().port
  portProbe.close()
  await once(portProbe, 'close')
  const projectId = 'demo-qeeper'
  const java = spawn(
    'java',
    [
      '-jar',
      jar,
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--project_id',
      projectId,
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  )
  t.after(() => java.kill())
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error('Firestore emulator did not start')),
      20000,
    )
    java.once('error', reject)
    java.once('exit', (code) => {
      clearTimeout(timeout)
      reject(new Error('Firestore emulator exited ' + code))
    })
    const handle = (chunk) => {
      if (chunk.toString().includes('Dev App Server is now running')) {
        clearTimeout(timeout)
        resolve()
      }
    }
    java.stdout.on('data', handle)
    java.stderr.on('data', handle)
  })
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:' + port
  const db = new Firestore({ projectId })
  t.after(() => db.terminate())
  return db
}

test('Miniflare and Firestore emulator agree across concurrent scans, account reads, pause and deletion', async (t) => {
  const db = await start(t)
  const f = await fixture(t, { '@/lib/firebase/admin': { adminDb: () => db } })
  const uid = randomUUID()
  const { key } = await f.core.createDynamicQRForUser(
    uid,
    'https://example.com/',
  )
  await f.core.setViewTrackingForUser(uid, key, true)
  const scan = () => f.request('/' + key)
  const results = await Promise.all(Array.from({ length: 4 }, scan))
  for (const r of results) assert.equal(r.status, 302)
  await eventually(
    async () => (await db.collection('qrs').doc(key).get()).data().views === 4,
  )
  assert.equal((await f.info(key)).views, 4)
  assert.equal((await f.core.listDynamicQRsForUser(uid))[0].views, 4)

  // Abort the final Firestore transaction after publication, before commit.
  const transact = db.runTransaction.bind(db)
  let transactions = 0
  const fault = t.mock.method(db, 'runTransaction', (action) => {
    if (++transactions !== 2) return transact(action)
    return transact(async (tx) => {
      await action(tx)
      assert.equal(await f.kv.get(key), 'https://new.example/')
      throw new Error('Injected commit failure')
    })
  })
  try {
    await assert.rejects(
      f.core.updateDynamicQRUrlForUser(uid, key, 'https://new.example/'),
      /Injected commit failure/,
    )
  } finally {
    fault.mock.restore()
  }
  assert.equal((await db.collection('qrSync').doc(key).get()).exists, false)
  const restored = await f.core.getOwnedQR(key, uid)
  assert.equal(restored.destinationUrl, 'https://example.com/')
  assert.equal(restored.views, 4)
  assert.equal(await f.kv.get(key), restored.destinationUrl)
  assert.equal(
    (await f.kv.getWithMetadata(key)).metadata.version,
    restored.version,
  )

  await f.core.disableDynamicQRForUser(uid, key)
  assert.equal((await scan()).status, 404)
  await f.core.enableDynamicQRForUser(uid, key)
  assert.equal((await f.info(key)).views, 4)
  await f.core.deleteDynamicQRForUser(uid, key)
  assert.equal((await scan()).status, 404)
  assert.deepEqual(await f.core.listDynamicQRsForUser(uid), [])
  assert.equal((await db.collection('qrSync').get()).empty, true)
})
