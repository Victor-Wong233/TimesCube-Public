import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { open, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const here = fileURLToPath(new URL('.', import.meta.url))
const id = createHash('sha256').update(here).digest('hex').slice(0, 12)
const root = new URL('../', import.meta.url)
const port = Number(process.env.TIMESCUBE_PORT || 4820)
const address = 'http://127.0.0.1:' + port + '/'
async function ready() {
  try {
    const page = await fetch(address, { signal: AbortSignal.timeout(1500) })
    if (page.headers.get('x-timescube') !== id) throw Error('端口已占用，请设置 TIMESCUBE_PORT')
    return page.ok
  } catch (e) {
    if (e.cause?.code === 'ECONNREFUSED') return false
    throw e
  }
}
if (!(await ready())) {
  await mkdir(new URL('.local/', root), { recursive: true })
  const log = await open(new URL('.local/preview.log', root), 'a')
  const child = spawn(
    process.execPath,
    [
      fileURLToPath(new URL('node_modules/vite/bin/vite.js', root)),
      'simulator',
      '--host',
      '127.0.0.1',
      '--strictPort',
      '--port',
      String(port),
    ],
    { cwd: fileURLToPath(root), detached: true, windowsHide: true, stdio: ['ignore', log.fd, log.fd] },
  )
  child.unref()
  await log.close()
  for (let n = 0; n < 45 && !(await ready()); n++) await delay(250)
  if (!(await ready())) throw Error('启动失败，请查看 .local/preview.log')
}
console.log(address)
