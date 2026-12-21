import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { phonePreview } from './lan/dev.mjs'
const here = fileURLToPath(new URL('.', import.meta.url))
export default defineConfig({
  plugins: [
    phonePreview(here),
    {
      name: 'timescube-local-clips',
      configureServer(server) {
        server.middlewares.use('/chamber-video', async (req, res) => {
          const match = /^\/(betta|goldfish|shark)\.webm$/.exec(req.url)
          if (!match) {
            res.writeHead(404).end()
            return
          }
          try {
            const data = await readFile(
              new URL('../.local/chamber-video/' + match[1] + '.webm', import.meta.url),
            )
            const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
            const start = range ? Number(range[1]) : 0
            const end = Math.min(data.length - 1, range?.[2] ? Number(range[2]) : data.length - 1)
            if (start > end) {
              res.writeHead(416).end()
              return
            }
            if (range) res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + data.length)
            res.writeHead(range ? 206 : 200, {
              'Content-Type': 'video/webm',
              'Accept-Ranges': 'bytes',
              'Content-Length': end - start + 1,
              'Cache-Control': 'private, max-age=300',
            })
            res.end(req.method === 'HEAD' ? undefined : data.subarray(start, end + 1))
          } catch {
            res.writeHead(404).end()
          }
        })
      },
    },
  ],
  server: {
    headers: { 'X-TimesCube': createHash('sha256').update(here).digest('hex').slice(0, 12) },
    fs: { allow: [here, fileURLToPath(new URL('../node_modules', import.meta.url))] },
  },
})
