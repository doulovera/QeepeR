const assert = require('node:assert/strict')
const test = require('node:test')
const { setTimeout: delay } = require('node:timers/promises')
const {
  fixture,
  eventually,
  origin,
  callback,
  auth,
} = require('./worker-fixture.cjs')

test('workerd redirects, filters previews, counts concurrent GETs and reads without incrementing', async (t) => {
  const f = await fixture(t)
  const { key } = await f.core.createDynamicQRForUser(
    'alice',
    'https://example.org/東京?a=b#c',
  )
  const path = '/' + key
  const first = await f.request(path + '?ignored=1')
  assert.equal(first.status, 302)
  assert.equal(
    first.headers.get('location'),
    'https://example.org/%E6%9D%B1%E4%BA%AC?a=b#c',
  )
  assert.equal(first.headers.get('cache-control'), 'no-store')
  await f.core.setViewTrackingForUser('alice', key, true)
  assert.equal((await f.kv.getWithMetadata(key)).metadata.viewsEnabled, true)
  for (const opts of [
    { method: 'HEAD' },
    { headers: { 'User-Agent': 'WhatsApp/2.0' } },
    { headers: { 'User-Agent': 'Slackbot-LinkExpanding 1.0' } },
    { headers: { 'Sec-Purpose': 'prefetch' } },
    { headers: { 'Sec-Purpose': 'prerender' } },
    { headers: { 'X-Moz': 'prefetch' } },
    { headers: { 'X-Purpose': 'preview' } },
    ...['Mastodon/4.0', 'Viber', 'Embedly', 'Iframely', 'vkShare'].map(
      (agent) => ({ headers: { 'User-Agent': agent } }),
    ),
  ])
    assert.equal((await f.request(path, opts)).status, 302)
  const count = 8
  await Promise.all(
    Array.from({ length: count }, () =>
      f.request(path, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 10; CUBOT X30)' },
      }),
    ),
  )
  await eventually(() => f.records.get(key).views === count)
  assert.equal((await f.info(key)).views, count)
  assert.equal(f.events.length, count + 1)
  assert.equal(f.records.get(key).views, count)
})

test('app → KV → callback preserves totals across edits, opt-out, pause, resume and delete', async (t) => {
  const f = await fixture(t)
  const { key } = await f.core.createDynamicQRForUser(
    'alice',
    'https://example.org',
  )
  const visit = () => f.request('/' + key)
  await f.core.setViewTrackingForUser('alice', key, true)
  await visit()
  await eventually(() => f.records.get(key).views === 1)
  const stale = await f.kv.getWithMetadata(key)
  await f.core.setViewTrackingForUser('alice', key, false)
  assert.equal((await f.info(key)).views, null)
  await f.core.disableDynamicQRForUser('alice', key)
  assert.equal((await visit()).status, 404)
  await f.core.updateDynamicQRUrlForUser('alice', key, 'https://new.example/')
  await f.core.setViewTrackingForUser('alice', key, true)
  assert.equal((await visit()).status, 404)
  await f.core.enableDynamicQRForUser('alice', key)
  const fresh = await f.kv.getWithMetadata(key)
  await f.kv.put(key, stale.value, { metadata: stale.metadata })
  await visit()
  await f.kv.put(key, fresh.value, { metadata: fresh.metadata })
  assert.equal((await visit()).headers.get('location'), 'https://new.example/')
  await eventually(() => f.records.get(key).views === 2)
  assert.equal((await f.info(key)).views, 2)
  await f.core.deleteDynamicQRForUser('alice', key)
  assert.equal((await visit()).status, 404)
  assert.equal(f.records.has(key), false)
})

test('legacy KV and Firestore totals migrate without changing printed links', async (t) => {
  const f = await fixture(t)
  for (const [key, stored, legacy, expected] of [
    ['zero', null, '0', 0],
    ['kv', null, '5', 5],
    ['db', 7, null, 7],
    ['both', 8, '5', 8],
    ['bad', null, '12bad', null],
    ['off', null, 'null', null],
  ]) {
    const qr = f.qr(key)
    delete qr.version
    qr.views = stored
    await f.kv.put(key, qr.destinationUrl)
    if (legacy) await f.kv.put('views:' + key, legacy)
    assert.equal((await f.info(key)).views, expected)
    const [item] = (await f.core.listDynamicQRsForUser('alice')).filter(
      (item) => item.alias === key,
    )
    assert.equal(f.core.qrDetails(item).views, expected)
    assert.equal(
      (await f.kv.getWithMetadata(key)).metadata.viewsEnabled,
      expected !== null,
    )
    await f.request('/' + key)
    if (expected !== null)
      await eventually(() => f.records.get(key).views === expected + 1)
  }
})

test('unsupported legacy destinations stay editable, pausable and deletable', async (t) => {
  const f = await fixture(t)
  const add = async (key, url) => {
    const qr = f.qr(key)
    delete qr.version
    qr.destinationUrl = url
    await f.kv.put(key, url)
  }
  for (const [i, url] of [
    'www.example.com',
    'mailto:hi@example.com',
  ].entries()) {
    const keys = ['edit', 'pause', 'delete'].map((name) => name + i)
    for (const key of keys) await add(key, url)
    const items = await f.core.listDynamicQRsForUser('alice')
    for (const key of keys) {
      const item = items.find(({ alias }) => alias === key)
      assert.equal(item.destinationUrl, url)
      assert.equal(f.docs.has('qrSync/' + key), false)
      assert.equal((await f.request('/' + key)).status, 404)
    }
    const [edit, pause, remove] = keys
    await f.core.updateDynamicQRUrlForUser('alice', edit, 'https://new.example')
    assert.equal(
      (await f.request('/' + edit)).headers.get('location'),
      'https://new.example/',
    )
    await f.core.disableDynamicQRForUser('alice', pause)
    assert.equal(f.records.get(pause).disabled, true)
    await f.core.deleteDynamicQRForUser('alice', remove)
    assert.equal(f.records.has(remove), false)
  }
})

test('legacy destinations with credentials keep redirecting, but new ones are rejected', async (t) => {
  const f = await fixture(t)
  const url = 'https://user:pass@files.example/x'
  const qr = f.qr('old')
  delete qr.version
  qr.destinationUrl = url
  await f.kv.put('old', url)
  const location = async () =>
    (await f.request('/old')).headers.get('location')
  assert.equal(await location(), url)
  await f.core.listDynamicQRsForUser('alice')
  assert.equal(f.docs.has('qrSync/old'), false)
  assert.equal(await location(), url)
  await f.core.disableDynamicQRForUser('alice', 'old')
  await f.core.enableDynamicQRForUser('alice', 'old')
  assert.equal(await location(), url)
  await assert.rejects(
    f.core.createDynamicQRForUser('alice', url),
    /valid HTTP/,
  )
  await assert.rejects(
    f.core.updateDynamicQRUrlForUser('alice', 'old', url),
    /valid HTTP/,
  )
})

test('malformed URL escapes never reach alias handlers', async (t) => {
  const f = await fixture(t)
  for (const path of ['/%ZZ', '/%', '/code/%E0%A4%A/info']) {
    const res = await f.request(path, { headers: auth })
    assert.equal(res.status, 404, path)
    assert.equal(res.headers.get('cache-control'), 'no-store')
  }
  assert.deepEqual(f.events, [])
})

test('new same-host chains are rejected while existing chains still redirect', async (t) => {
  const f = await fixture(t)
  const target = origin + '/%6Fther?ref=1'
  await assert.rejects(
    f.core.createDynamicQRForUser('alice', target),
    /valid HTTP/,
  )
  f.qr('owned')
  await assert.rejects(
    f.core.updateDynamicQRUrlForUser('alice', 'owned', target),
    /valid HTTP/,
  )
  await f.kv.put('owned', target)
  assert.equal((await f.request('/owned')).headers.get('location'), target)
})

test('Worker validates config and aliases, requires auth and rejects direct loops', async (t) => {
  const f = await fixture(t)
  const put = (key, url, headers = auth) =>
    f.request('/code/' + key + '/config', {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        version: 'v1',
        viewsEnabled: false,
        destinationUrl: url,
      }),
    })
  assert.equal((await put('test', 'https://example.org', {})).status, 401)
  assert.equal((await put('views:test', 'https://example.org')).status, 400)
  for (const url of [
    'bad',
    'ftp://example.org',
    origin + '/test?x=1',
    origin + '/%74est',
    123,
  ]) {
    assert.equal((await put('test', url)).status, 400)
  }
  await f.kv.put('test', 'ftp://example.org')
  assert.equal((await f.request('/test')).status, 404)
  assert.equal((await f.request('/views:test')).status, 404)
  assert.equal(
    (await f.request('/code/missing/info', { headers: auth })).status,
    404,
  )
  for (let i = 0; i < 2; i++)
    assert.equal(
      (await f.request('/code/test', { method: 'DELETE', headers: auth }))
        .status,
      200,
    )
  for (const [headers, key, status] of [
    [{}, 'test', 401],
    [auth, '../test', 400],
  ]) {
    const res = await f.service.handleViewRequest(
      new Request(callback, {
        method: 'POST',
        headers,
        body: JSON.stringify({ key, record: true, legacyViews: null }),
      }),
    )
    assert.equal(res.status, status)
  }
  f.qr('foreign', 'bob')
  await assert.rejects(
    f.core.setViewTrackingForUser('alice', 'foreign', true),
    /unauthorized/,
  )
  assert.equal(f.writes(), 0)
})

test('a redirecting callback never receives a follow-up request or breaks a scan', async (t) => {
  const f = await fixture(t)
  const { key } = await f.core.createDynamicQRForUser(
    'alice',
    'https://example.org',
  )
  await f.core.setViewTrackingForUser('alice', key, true)
  f.config.bounce = true
  assert.equal((await f.request('/' + key)).status, 302)
  await eventually(() => f.events.length > 0)
  await delay(100)
  assert.deepEqual(f.events, [callback])
  assert.equal(f.records.get(key).views, 0)
  const info = await f.request('/code/' + key + '/info', { headers: auth })
  assert.equal(info.status, 503)
  assert.deepEqual(f.events, [callback, callback])
})

test('a decoded QR PNG keeps its short URL after the destination changes', async (t) => {
  const { PNG } = require('pngjs')
  const decode = require('jsqr')
  const f = await fixture(t)
  const { key, shortUrl } = await f.core.createDynamicQRForUser(
    'alice',
    'https://first.example/',
  )
  const { generateQrPng } = f.load('@/utils/generate-qr')
  const png = await generateQrPng(shortUrl)
  const { width, height, data } = PNG.sync.read(
    Buffer.from(png.split(',')[1], 'base64'),
  )
  const scanned = decode(new Uint8ClampedArray(data), width, height)
  assert.equal(scanned?.data, origin + '/' + key)
  const open = () => f.request(new URL(scanned.data).pathname)
  assert.equal((await open()).headers.get('location'), 'https://first.example/')
  await f.core.updateDynamicQRUrlForUser(
    'alice',
    key,
    'https://second.example/',
  )
  assert.equal(
    (await open()).headers.get('location'),
    'https://second.example/',
  )
})

test('insecure callback configuration fails closed without sending credentials', async (t) => {
  const f = await fixture(t, {}, 'http://app.example/api/views')
  const response = await f.request('/code/link/config', {
    method: 'PUT',
    headers: auth,
    body: JSON.stringify({
      destinationUrl: 'https://example.com/',
      viewsEnabled: true,
      version: 'v1',
    }),
  })
  assert.equal(response.status, 503)
  assert.equal(await f.kv.get('link'), null)
  assert.deepEqual(f.events, [])
})
