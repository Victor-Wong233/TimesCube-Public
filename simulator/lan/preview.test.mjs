import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { phonePreview } from './dev.mjs'
import { serve, snapshot } from './session.mjs'

const host = '127.0.0.1'
const root = fileURLToPath(new URL('../', import.meta.url))

test('The snapshot admits hashed artwork, fonts and font notices only in assets/', (t) => {
  const parent = realpathSync(tmpdir())
  const dir = mkdtempSync(join(parent, 'timescube-assets-'))
  t.after(() => {
    assert.equal(realpathSync(dir), dir)
    assert.equal(dirname(dir), parent)
    rmSync(dir, { recursive: true })
  })
  for (const folder of ['art', 'models', 'assets', 'assets/source']) mkdirSync(join(dir, folder))
  writeFileSync(join(dir, 'index.html'), '<script src="/assets/index-1x2y3z4A.js"></script>')
  for (const file of ['art/album.png', 'art/orbit.png', 'cube.svg', 'models/TimesCube.glb', 'assets/index-1x2y3z4A.js'])
    writeFileSync(join(dir, file), 'fixture')
  const allowed = {
    '0-1x2y3z4A.png': 'image/png',
    'face-frame-12_4T_69.webp': 'image/webp',
    'globe-zx5dC_9X.svg': 'image/svg+xml',
    'OPPO-Sans-4-gH-i4J1t.ttf': 'font/ttf',
    'TimesVibeChickDigits-Regular-k9p6A9f_.ttf': 'font/ttf',
    'OPPO-LICENSE-4a3b2c1d.txt': 'text/plain; charset=utf-8',
    'NOTICE-ZXTY34gj.txt': 'text/plain; charset=utf-8',
  }
  const blocked = ['notes-1x2y3z4A.txt', 'source/art-1x2y3z4A.png', 'OPPO-Sans-4.ttf', 'NOTICE.txt',
    'photo.png', '.hidden-1x2y3z4A.webp', 'short-1234567.svg', 'photo-1x2y3z4A.png.bak', 'source-1x2y3z4A.json']
  for (const file of [...Object.keys(allowed), ...blocked]) writeFileSync(join(dir, 'assets', file), file)
  const files = snapshot(dir)
  for (const [file, type] of Object.entries(allowed)) {
    const entry = files.get('/assets/' + file)
    assert.equal(entry?.type, type, file)
    assert.equal(entry.data.toString(), file)
  }
  for (const file of blocked) assert.equal(files.has('/assets/' + file), false, file)
})

test('Only the local workbench can publish or update the isolated phone snapshot', async (t) => {
  // Exercise the real build and HTTP lifecycle without listening on a LAN interface.
  const desktop = createServer()
  const plugin = phonePreview(root, () => [{ host, name: 'Loopback' }])
  plugin.configureServer({
    httpServer: desktop,
    middlewares: {
      use(handler) {
        desktop.on('request', handler)
      },
    },
  })
  desktop.listen(0, host)
  await once(desktop, 'listening')
  t.after(() => desktop.close())
  const origin = 'http://' + host + ':' + desktop.address().port
  const endpoint = origin + '/__timescube/phone/'
  const control = (action, extra) =>
    fetch(endpoint + action, {
      method: 'POST',
      headers: {
        origin,
        'x-timescube-control': 'phone',
        'x-timescube-address': host,
        ...extra,
      },
    })
  async function ok(action) {
    const res = await control(action)
    assert.equal(res.status, 200, action)
    assert.equal(res.headers.get('cache-control'), 'no-store')
    return res.json()
  }
  assert.equal((await fetch(endpoint + 'start')).status, 405)
  assert.equal((await control('start', { origin: 'https://example.org' })).status, 403)
  assert.equal((await control('status', { 'sec-fetch-site': 'cross-site' })).status, 403)
  assert.equal((await control('start', { 'x-timescube-control': '' })).status, 403)
  assert.equal((await control('start', { 'x-timescube-address': '0.0.0.0' })).status, 400)
  assert.equal((await ok('status')).session, undefined)

  const start = Date.now()
  const first = (await ok('start')).session
  assert.match(first.qr, /^data:image\/gif;base64,/)
  assert.ok(first.expires >= start + 8 * 60 * 60 * 1000)
  assert.equal((await control('start')).status, 409)
  const base = new URL(first.url).origin
  assert.equal((await fetch(base)).status, 403)
  assert.equal((await fetch(first.url, { method: 'HEAD' })).status, 403)
  assert.equal((await fetch(first.url, { method: 'POST' })).status, 405)
  assert.equal((await ok('status')).session.used, false)

  const claim = await fetch(first.url, { redirect: 'manual' })
  assert.equal(claim.status, 303)
  assert.equal(claim.headers.get('location'), '/?mobile=1')
  const header = claim.headers.get('set-cookie')
  assert.match(header, /HttpOnly; SameSite=Lax/)
  const cookie = header.split(';')[0]
  const get = (path) => fetch(base + path, { headers: { cookie } })
  assert.equal((await fetch(first.url)).status, 403)
  const status = (await ok('status')).session
  assert.equal(status.used, true)
  assert.equal(status.url, null)
  assert.equal(status.qr, undefined)
  const page = await get('/?mobile=1')
  assert.equal(page.status, 200)
  assert.equal(page.headers.get('referrer-policy'), 'no-referrer')
  const html = await page.text()
  const resources = Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g), (m) => m[1])
  assert.ok(resources.length)
  const dependencies = new Set()
  for (const path of [...resources, '/art/album.png', '/models/TimesCube.glb', '/cube.svg']) {
    const res = await get(path)
    assert.equal(res.status, 200, path)
    if (/\.(js|css)$/.test(path)) {
      const links = (await res.text()).match(/\/assets\/[\w.-]+\.(?:ttf|woff2|svg|png|webp|txt)\b/g)
      for (const link of links || []) dependencies.add(link)
    } else await res.arrayBuffer()
  }
  for (const path of dependencies) {
    const res = await fetch(base + path, { method: 'HEAD', headers: { cookie } })
    assert.equal(res.status, 200, path)
    assert.ok(Number(res.headers.get('content-length')) > 0, path)
  }
  for (const path of [
    '/main.js',
    '/package.json',
    '/hardware/sources.json',
    '/.local/step.json',
    '/chamber-video/betta.webm',
    '/models/TimesCube.blend',
    '/assets/notes.js',
    '/__timescube/phone/status',
  ])
    assert.equal((await get(path)).status, 404, path)
  const updated = (await ok('update')).session
  assert.equal(updated.expires, first.expires)
  assert.equal(updated.used, true)
  assert.equal((await get('/')).status, 200)
  const fresh = (await ok('renew')).session
  assert.ok(fresh.url && fresh.url !== first.url)
  assert.equal((await get('/')).status, 403)
  assert.equal((await fetch(first.url)).status, 403)
  assert.equal((await fetch(fresh.url, { redirect: 'manual' })).status, 303)
  assert.equal((await ok('stop')).session, undefined)
  await assert.rejects(fetch(base))
})

test('An occupied preview port is left untouched, and free addresses can be reused', async (t) => {
  const owner = createServer((_req, res) => res.end('existing service'))
  owner.listen(0, host)
  await once(owner, 'listening')
  t.after(() => owner.close())
  const port = owner.address().port
  const preview = await serve(host, new Map(), { port })
  t.after(() => preview.close())
  const fallback = new URL(preview.status().url).port
  assert.notEqual(Number(fallback), port)
  assert.equal(await (await fetch('http://' + host + ':' + port)).text(), 'existing service')
  preview.close()
  const resumed = await serve(host, new Map(), { port: Number(fallback) })
  t.after(() => resumed.close())
  assert.equal(new URL(resumed.status().url).port, fallback)
})

test('Renewing an invitation does not extend the original eight-hour window', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let expired = false
  const preview = await serve(host, new Map(), {
    onExpiry: () => {
      expired = true
    },
  })
  t.after(() => preview.close())
  const origin = new URL(preview.status().url).origin
  t.mock.timers.tick(8 * 3600000 - 1)
  assert.equal(expired, false)
  preview.renew()
  t.mock.timers.tick(1)
  assert.equal(expired, true)
  t.mock.timers.reset()
  await assert.rejects(fetch(origin))
})
