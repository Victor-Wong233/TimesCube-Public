import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const run = (args, input) => execFileSync('git', args, {
  cwd: root, windowsHide: true, maxBuffer: 128 * 1024 * 1024, input
})
const git = (...args) => run(args)
const sha = data => createHash('sha256').update(data).digest('hex')
const manifest = join(root, '.local', 'hardware-sources.json')
const sources = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : []
assert.ok(Array.isArray(sources))
if (process.argv[2] === '--local') assert.ok(sources.length, '请先准备本机原件清单，参见 hardware/README.md')
const hashes = new Set()
const names = new Set()
const sizes = new Set()
const key = name => name.normalize('NFC').toLowerCase()
for (const { name, bytes, sha256 } of sources) {
  assert.match(name, /^[^/\\]+$/)
  assert.ok(Number.isSafeInteger(bytes) && bytes > 0)
  assert.match(sha256, /^[a-f0-9]{64}$/)
  assert.ok(!names.has(key(name)), '清单重复 ' + name)
  names.add(key(name))
  hashes.add(sha256)
  sizes.add(bytes)
}

// Inspect the index, including force-added and renamed copies. No local originals needed.
const entries = git('ls-files', '--stage', '-z').toString().split('\0').filter(Boolean)
const files = entries.map(line => line.slice(line.indexOf('\t') + 1))
const ids = entries.map(line => line.split(' ', 3)[1])
const lengths = run(['cat-file', '--batch-check=%(objectsize)'], ids.join('\n') + '\n')
  .toString().trim().split('\n').map(Number)
const seen = new Set()
for (const [i, file] of files.entries()) {
  const lower = key(file)
  assert.ok(!seen.has(lower), '跨平台文件名冲突 ' + file)
  seen.add(lower)
  assert.ok(!/(?:^|\/)(?:\.npmrc|\.netrc|id_rsa|id_ed25519|hardware-sources\.json|hardware\/sources\.json)$|\.(pfx|p12|ppk|kdbx)$/i.test(lower), '请排除本机资料 ' + file)
  assert.ok(!/(^|\/)(项目资料|\.local)\/|\.(stp|step|dwg|blend\d*|key|pem)$/.test(lower)
    && !names.has(basename(lower)) && !/^\.env($|\.(?!example$))/.test(basename(lower)),
    '请移出暂存区 ' + file)
  if (sizes.has(lengths[i])) assert.ok(!hashes.has(sha(git('cat-file', 'blob', ids[i]))), '发现原件副本 ' + file)
}
// Only examine staged bytes. Never print a possible secret.
const objects = run(['cat-file', '--batch'], ids.join('\n') + '\n')
let offset = 0
for (const [i, file] of files.entries()) {
  const start = objects.indexOf(10, offset) + 1
  const data = objects.subarray(start, start + lengths[i])
  offset = start + lengths[i] + 1
  const value = file + '\n' + data.toString('utf8')
  assert.ok(!/(?:[a-z]:[\\/]+(?:users|documents and settings)[\\/]+|\/(?:Users|home)\/[^/\s]+\/|\\\\(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.)/i.test(value), '本机路径或共享地址 ' + file)
  assert.ok(!/(?:-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----|github_pat_[A-Za-z0-9_]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|https?:\/\/[^\s\/:@]+:[^\s\/@]+@)/.test(value), '疑似凭据 ' + file)
  if (!data.includes(0) && value.includes('@')) {
    // Only the licensed PC guide contact field may contain the product support address.
    const checked = file === 'simulator/menu/pc-words.json'
      ? value.replace(/"contactEmail": "developer@divoom\.com"/g, '')
      : value
    for (const [email] of checked.matchAll(/[\w.+-]{1,64}@[\w.-]+\.[a-z]{2,}\b/gi)) {
      assert.ok(/(?:\.invalid|@example\.(?:org|com|net)|@users\.noreply\.github\.com)$/i.test(email), '检查公开邮箱 ' + file)
    }
  }
}
for (const file of ['README.md', 'AGENTS.md', 'GEMINI.md', 'CLAUDE.md', '.agents/rules/timescube.md']) {
  assert.ok(files.includes(file), '缺少入口 ' + file)
}
console.log('Git 索引检查通过，共 ' + files.length + ' 个文件')
if (process.argv[2] === '--local') {
  const dir = resolve(root, process.argv[3] || '项目资料')
  for (const { name, bytes, sha256 } of sources) {
    const path = join(dir, name)
    assert.equal(statSync(path).size, bytes, name)
    assert.equal(sha(readFileSync(path)), sha256, name)
    console.log('SHA-256 一致  ' + name)
  }
}
