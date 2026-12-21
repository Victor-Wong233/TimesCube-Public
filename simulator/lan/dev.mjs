import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { interfaces, serve, snapshot } from './session.mjs'

const run = promisify(execFile)
const require = createRequire(import.meta.url)
async function build(root) {
  const cache = resolve(root, '../.local')
  await mkdir(cache, { recursive: true })
  if ((await realpath(cache)) !== cache) throw Error('Expected a local build directory')
  const dir = await mkdtemp(join(cache, 'phone-'))
  try {
    // Vite's dev environment and the user's current dist build remain untouched.
    const bin = resolve(require.resolve('vite/package.json'), '../bin/vite.js')
    await run(process.execPath, [bin, 'build', root, '--outDir', dir, '--logLevel', 'error'], {
      windowsHide: true,
      cwd: resolve(root, '..'),
      env: { ...process.env, NODE_ENV: 'production' },
      timeout: 90000,
    })
    return snapshot(dir)
  } finally {
    if ((await realpath(dir)) === dir && resolve(dir, '..') === cache) {
      await rm(dir, { recursive: true, force: true })
    }
  }
}

function localControl(req) {
  // Reject foreign origins (including local pages from a different port) and DNS rebinding.
  const peer = req.socket.remoteAddress
  const port = req.socket.localPort
  const host = req.headers.host
  const site = req.headers['sec-fetch-site']
  return (
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer) &&
    ['127.0.0.1:' + port, 'localhost:' + port, '[::1]:' + port].includes(host) &&
    req.headers.origin === 'http://' + host &&
    (!site || site === 'same-origin') &&
    req.headers['x-timescube-control'] === 'phone'
  )
}

export function phonePreview(root, networks = interfaces) {
  let current, busy, closed, expired, lastQR
  function stop() {
    current?.close()
    current = lastQR = null
  }
  function status() {
    const state = { choices: networks(), expired, busy }
    if (!current) return state
    const session = current.status()
    if (session.url) {
      if (!lastQR) {
        const qr = require('qrcode-generator')(0, 'M')
        qr.addData(session.url)
        qr.make()
        lastQR = qr.createDataURL(5)
      }
      session.qr = lastQR
    } else lastQR = null
    return { ...state, session }
  }

  async function handle(req, res, next) {
    const path = '/__timescube/phone/'
    if (!req.url.startsWith(path)) return next()
    const send = (code, result = {}) => {
      res
        .writeHead(code, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'Cross-Origin-Resource-Policy': 'same-origin',
        })
        .end(JSON.stringify(result))
    }
    if (req.method !== 'POST') return send(405)
    if (!localControl(req)) return send(403)
    const action = req.url.slice(path.length)
    if (action === 'status') return send(200, status())
    if (busy || closed) return send(409)
    if (action === 'stop') {
      stop()
    } else if (action === 'renew' && current) {
      current.renew()
      lastQR = null
    } else if (action === 'start' || action === 'update') {
      if (action === 'start' && current) return send(409)
      const host = action === 'start' ? req.headers['x-timescube-address'] : current?.host
      if (!networks().some((i) => i.host === host)) return send(400)
      busy = true
      try {
        require.resolve('qrcode-generator')
        const files = await build(root)
        if (closed || (action === 'update' && !current)) return send(409)
        if (current) current.update(files)
        else {
          const target = req.socket.localPort + 10000
          current = await serve(host, files, {
            port: target <= 65535 ? target : 0,
            onExpiry() {
              current = lastQR = null
              expired = true
            },
          })
          if (closed) stop()
          expired = false
        }
      } catch {
        return send(500)
      } finally {
        busy = false
      }
    } else return send(400)
    send(200, status())
  }

  return {
    name: 'timescube-phone',
    configureServer(server) {
      server.middlewares.use(handle)
      server.httpServer?.once('close', () => {
        closed = true
        stop()
      })
    },
  }
}
