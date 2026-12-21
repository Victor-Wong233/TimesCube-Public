import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { extname, join } from 'node:path'

const local = '127.0.0.1'
const privateIp = (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
export function interfaces() {
  return Object.entries(networkInterfaces())
    .flatMap(([name, items]) =>
      items
        .filter((i) => i.family === 'IPv4' && !i.internal && privateIp(i.address))
        .map((i) => ({ name, host: i.address })),
    )
    .sort(
      (a, b) =>
        Number(/vmware|virtual|wsl|vpn/i.test(a.name)) - Number(/vmware|virtual|wsl|vpn/i.test(b.name)),
    )
}

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
}
const entries = ['index.html', 'art/album.png', 'art/orbit.png', 'cube.svg', 'models/TimesCube.glb']
const asset = /^[\w.-]+-[\w-]{8,}\.(?:js|css|woff2)$/
// Vite emits a flat assets directory. Include only the hashed UI bundle
// and its two font notices. Exclude arbitrary text, originals and dotfiles.
const artwork = /^\w[\w-]*-[\w-]{8}\.(?:png|webp|svg|ttf)$/
const notice = /^(?:OPPO-LICENSE|NOTICE)-[\w-]{8}\.txt$/

// Only capture a complete static simulator. No request path ever reaches the filesystem.
export function snapshot(dir) {
  const files = new Map()
  function check(path) {
    if (realpathSync(path) !== path || lstatSync(path).isSymbolicLink()) throw Error('Unexpected link')
  }
  function add(name) {
    const path = join(dir, name)
    check(path)
    const info = lstatSync(path)
    if (!info.isFile() || info.nlink !== 1) throw Error('Unexpected asset')
    files.set('/' + name, { type: types[extname(name)], data: readFileSync(path) })
  }
  check(dir)
  const assets = join(dir, 'assets')
  check(assets)
  for (const name of entries) add(name)
  for (const file of readdirSync(assets)) {
    if (asset.test(file) || artwork.test(file) || notice.test(file) || /^frame-[\w-]{8,}\.svg$/.test(file))
      add('assets/' + file)
  }
  const html = files.get('/index.html').data.toString('utf8')
  const scripts = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
  if (!scripts.some((f) => f.endsWith('.js')) || !scripts.every((f) => files.has(f))) {
    throw Error('Missing simulator assets')
  }
  return files
}

const token = () => randomBytes(24).toString('hex')
const lifetime = 8 * 60 * 60 * 1000

export async function serve(host, files, { port = 0, onExpiry } = {}) {
  if (host !== local && !interfaces().some((i) => i.host === host)) throw Error('Select a local interface')
  const cookieName = 'timescube_' + token().slice(0, 12)
  let claim, cookie, used, timer, previous
  const server = createServer((req, res) => {
    const peer = req.socket.remoteAddress
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    if (req.headers.host !== address || !(peer === local || privateIp(peer))) return res.writeHead(403).end()
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end()
    const admitted = req.headers.cookie?.split(/;\s*/).includes(cookie)
    if ((!used || admitted) && req.url === claim && req.method === 'GET') {
      used = true
      res
        .writeHead(303, {
          Location: '/?mobile=1',
          'Set-Cookie': cookie + '; Path=/; HttpOnly; SameSite=Lax',
        })
        .end()
      return
    }
    if (!admitted) return res.writeHead(403).end()
    const route = req.url.split('?')[0]
    const file = files.get(route === '/' ? '/index.html' : route) || previous?.get(route)
    if (!file) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': file.type, 'Content-Length': file.data.length })
    res.end(req.method === 'HEAD' ? undefined : file.data)
  })
  // Keep the browser origin stable for language and ruler settings when the address is free.
  try {
    server.listen(port, host)
    await once(server, 'listening')
  } catch (error) {
    if (!port || !['EADDRINUSE', 'EACCES'].includes(error.code)) throw error
    server.listen(0, host)
    await once(server, 'listening')
  }
  const address = host + ':' + server.address().port
  const expires = Date.now() + lifetime
  function close() {
    clearTimeout(timer)
    server.close()
    server.closeAllConnections()
  }
  timer = setTimeout(() => {
    close()
    onExpiry?.()
  }, lifetime)
  timer.unref()
  function renew() {
    claim = '/join/' + token()
    cookie = cookieName + '=' + token()
    used = false
  }
  renew()
  return {
    host,
    close,
    renew,
    status() {
      return { host, address, expires, used, url: used ? null : 'http://' + address + claim }
    },
    update(next) {
      // Preserve lazy chunks for one revision, so the current tab works until the phone refreshes.
      previous = new Map([...files].filter(([key]) => key.startsWith('/assets/') && !next.has(key)))
      files = next
    },
  }
}
