import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

function git(cwd, ...args) {
  return execFileSync('git', args, {
    cwd, windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']
  }).trimEnd()
}

const normalize = p => p.normalize('NFC').toLowerCase()
const overlaps = (a, b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/')
const prefix = 'TimesCube-Claim: '
const refRoot = 'refs/remotes/origin/task/'

function active(dir) {
  git(dir, 'fetch', '--prune', 'origin')
  const refs = git(dir, 'for-each-ref', '--format=%(refname)', refRoot)
  return refs.split('\n').filter(Boolean).map(ref => {
    const id = ref.slice(refRoot.length)
    const range = 'origin/main..' + ref
    const log = git(dir, 'log', '-1', '--first-parent', '--format=%B', '--grep=^' + prefix, range)
    const claim = log.split('\n').find(line => line.startsWith(prefix))
    const { agent = '?', paths = [], session } = claim ? JSON.parse(claim.slice(prefix.length)) : {}
    const changed = git(dir, 'diff', '--no-renames', '--name-only', '-z', 'origin/main...' + ref)
    return { id, agent, session, paths: [...new Set([...paths, ...changed.split('\0').filter(Boolean)])] }
  })
}

function verify(tasks, current) {
  for (const t of tasks) {
    if (t.id === current.id && t.session && t.session === current.session) continue
    if (t.id === current.id) throw Error('任务已被领取 ' + t.id)
    if (!t.session) throw Error('未找到任务声明，请核对 task/' + t.id)
    for (const path of current.paths) {
      if (t.paths.some(p => overlaps(normalize(p), normalize(path)))) {
        throw Error(path + ' 与 task/' + t.id + ' (' + t.agent + ') 重叠，请先协调')
      }
    }
  }
}

function main() {
  const [command = 'list', id, agent, ...input] = process.argv.slice(2)
  const root = git(process.cwd(), 'rev-parse', '--show-toplevel')
  if (command === 'list' || command === 'check') {
    const tasks = active(root)
    if (!tasks.length) console.log('当前没有远端 task 分支')
    for (const t of tasks) console.log(t.id, t.agent, t.paths.join(' | '))
    if (command === 'check') {
      const branch = git(root, 'branch', '--show-current')
      const own = tasks.find(t => 'task/' + t.id === branch)
      if (!own?.session) throw Error('请在已领取的任务目录运行 check')
      const local = git(root, 'diff', '--name-only', '--no-renames', '-z',
        git(root, 'merge-base', 'origin/main', 'HEAD'))
      const extra = git(root, 'ls-files', '--others', '--exclude-standard', '-z')
      verify(tasks, { ...own, paths: [...own.paths, ...local.split('\0'), ...extra.split('\0')].filter(Boolean) })
      git(root, 'merge-base', '--is-ancestor', 'origin/main', 'HEAD')
      git(root, 'merge-base', '--is-ancestor', 'origin/' + branch, 'HEAD')
      console.log('与已登记任务无路径冲突，已包含远端主线和任务分支')
    }
    return
  }
  const valid = s => s && /^[a-z0-9][a-z0-9-]{0,47}$/.test(s)
  const paths = [...new Set(input.map(p => p.replaceAll('\\', '/').replace(/\/+$/, '')))]
  if (command !== 'start' || !valid(id) || !valid(agent) || !paths.length ||
      paths.some(p => /[:*?"<>|\x00-\x1f]/.test(p) || p.split('/').some(part => !part || part === '..' || part === '.'))) {
    throw Error('node tools/task.mjs start <任务短名> <agent> <相对路径> [更多路径]，短名用小写英文、数字和连字符')
  }
  const claim = { id, agent, paths, session: randomUUID() }
  verify(active(root), claim)
  const dir = resolve(root, '..', 'TimesCube-' + id + '-' + agent)
  if (existsSync(dir)) throw Error('已存在目录，保留原样 ' + dir)
  const url = git(root, 'remote', 'get-url', 'origin')
  const user = git(root, 'config', '--get', 'user.name')
  const email = git(root, 'config', '--get', 'user.email')
  mkdirSync(dir)
  console.log('独立目录 ' + dir)
  git(root, 'clone', '--quiet', '--branch', 'main', '--', url, dir)
  for (const [key, value] of Object.entries({
    'user.name': user, 'user.email': email, 'pull.ff': 'only', 'core.hooksPath': '.githooks'
  })) git(dir, 'config', '--local', key, value)
  const branch = 'task/' + id
  git(dir, 'switch', '-c', branch)
  git(dir, 'commit', '--allow-empty', '-m', 'Claim ' + id + ' (' + agent + ')',
    '-m', prefix + JSON.stringify(claim))
  // Different sessions have unique commits. A competing push cannot fast-forward this branch.
  git(dir, 'push', '-u', 'origin', branch)
  console.log('已推送 ' + branch + '，正在复查并发领取')
  verify(active(dir), claim)
  console.log('请在以下目录开始编辑\n' + dir)
}

try { main() } catch (e) {
  console.error(e.status ? 'Git 操作未完成，请检查身份、网络或分支是否有新提交。保留现有目录和分支。' : e.message)
  process.exitCode = 1
}
