import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

test('多个终端独立领取、冲突检测与未提交文件保护', t => {
  const base = mkdtempSync(join(tmpdir(), 'timescube-test-'))
  t.after(() => rmSync(base, { recursive: true, force: true, maxRetries: 3 }))
  const hub = join(base, 'hub.git')
  const a = join(base, '电脑 A')
  const b = join(base, '电脑 B')
  const run = (cwd, exe, args, ok = true) => {
    const result = spawnSync(exe, args, { cwd, windowsHide: true, encoding: 'utf8',
      env: { ...process.env, GIT_CONFIG_GLOBAL: join(base, 'empty-config') } })
    assert.equal(result.status, ok ? 0 : 1, result.stdout + result.stderr)
    return result.stdout + result.stderr
  }
  const git = (cwd, ...args) => run(cwd, 'git', args)
  const task = (dir, args, ok) => run(dir, process.execPath, [
    fileURLToPath(new URL('task.mjs', import.meta.url)), ...args
  ], ok)
  git(base, 'init', '--bare', '-b', 'main', hub)
  for (const dir of [a, b]) {
    git(base, 'clone', hub, dir)
    git(dir, 'config', 'user.name', 'Test')
    git(dir, 'config', 'user.email', 'test@example.invalid')
    if (dir === a) {
      git(a, 'commit', '--allow-empty', '-m', 'init')
      git(a, 'push', 'origin', 'main')
    }
  }
  writeFileSync(join(a, 'draft'), 'unfinished')
  task(a, ['start', 'night', 'claude', 'docs/night'])
  assert.match(task(b, ['list']), /night claude docs\/night/)
  assert.match(task(b, ['start', 'night', 'codex', 'src'], false), /已被领取/)
  assert.match(task(b, ['start', 'other', 'codex', 'Docs/Night/a.md'], false), /重叠/)
  assert.match(task(b, ['start', 'other', 'codex', 'docs'], false), /重叠/)
  task(b, ['start', 'viewer', 'codex', 'src'])
  const viewer = join(base, 'TimesCube-viewer-codex')
  task(viewer, ['check'])
  writeFileSync(join(viewer, 'docs'), 'competing path')
  assert.match(task(viewer, ['check'], false), /重叠/)
  assert.ok(existsSync(join(a, 'draft')))
  assert.equal(git(a, 'branch', '--show-current').trim(), 'main')
})
