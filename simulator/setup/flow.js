import { chooseLanguage, languageInput, languageTap, languageView } from './language.js'

// Local fixtures only. Neither a Wi-Fi adapter nor an App account is touched.
// The credential screen selects a scenario and accepts no keyboard or secret input.
const networks = ['Studio', 'Guest', 'Offline']
const stages = { scanning: 850, pairing: 750, connecting: 900, activating: 750, binding: 900 }

function go(q, step, focus = 0, now = Date.now()) {
  q.step = step
  q.focus = focus
  if (step in stages) q.since = now
  else delete q.since
}

export function startSetup(s, fromSettings = false) {
  s.page = 'setup'
  s.setup = { fromSettings }
  if (fromSettings) go(s.setup, 'network')
  else chooseLanguage(s.setup, s.deviceLanguage)
}

function exit(s) {
  if (s.setup.fromSettings) s.page = 'group'
  else {
    s.welcomed = true
    s.page = 'show'
  }
  delete s.setup
}

function networkActions(s) {
  const q = s.setup
  switch (q.step) {
    case 'network':
      if (!q.fromSettings) return ['app', 'scan', 'skip']
      return ['app', 'scan', s.bound ? 'unbind' : 'bind', ...(s.wifi ? ['disconnect'] : [])]
    case 'list':
      return [...networks, 'rescan']
    case 'password':
      return ['valid', 'invalid']
    case 'failed':
      return ['retry', 'change']
    case 'success':
      return q.app && !s.bound ? ['grant', 'later'] : ['done']
    case 'authorize':
      return ['grant', 'later']
    case 'offline':
      return ['scan', 'cancel']
    case 'bound':
    case 'unbound':
      return ['done']
    case 'unbind':
      return ['cancel', 'unbind']
    case 'disconnect':
      return ['cancel', 'disconnect']
    default:
      return ['cancel']
  }
}

function back(s) {
  const q = s.setup
  switch (q.step) {
    case 'language':
      break
    case 'network':
      if (q.fromSettings) exit(s)
      else chooseLanguage(q, s.deviceLanguage)
      break
    case 'disconnect':
      go(q, 'network', 3)
      break
    case 'authorize':
    case 'offline':
    case 'unbind':
      go(q, 'network', 2)
      break
    case 'binding':
      go(q, q.direct ? 'authorize' : 'success')
      break
    case 'bound':
    case 'unbound':
      select(s, 'done')
      break
    case 'list':
    case 'scanning':
      go(q, 'network', 1)
      break
    default:
      if (q.app) go(q, 'network')
      else go(q, 'list', networks.indexOf(q.ssid))
  }
}

function select(s, key) {
  const q = s.setup
  switch (key) {
    case 'skip':
      exit(s)
      break
    case 'cancel':
      back(s)
      break
    case 'disconnect':
      if (q.step === 'disconnect') {
        s.wifi = ''
        exit(s)
      } else go(q, 'disconnect')
      break
    case 'unbind':
      if (q.step === 'unbind') {
        s.bound = false
        s.google = false
        s.microsoft = false
        s.calendarSource = 'local'
        go(q, 'unbound')
      } else go(q, 'unbind')
      break
    case 'bind':
      q.direct = true
      q.error = ''
      go(q, s.wifi ? 'authorize' : 'offline')
      break
    case 'grant':
      go(q, 'binding')
      break
    case 'app':
      q.direct = false
      q.app = true
      q.ssid = networks[0]
      q.error = ''
      go(q, 'pairing')
      break
    case 'scan':
    case 'rescan':
      go(q, 'scanning')
      break
    case 'change':
      go(q, 'list', networks.indexOf(q.ssid))
      break
    case 'retry':
      go(q, q.error === 'wrong' ? 'password' : 'connecting')
      break
    case 'valid':
    case 'invalid':
      q.error = key === 'valid' ? '' : 'wrong'
      go(q, 'connecting')
      break
    case 'later':
    case 'done':
      if (q.step === 'success' || (q.step === 'bound' && !q.direct)) s.wifi = q.ssid
      if (q.step === 'bound') s.bound = true
      exit(s)
      break
    default:
      q.direct = false
      q.app = false
      q.ssid = key
      q.error = key === 'Offline' ? 'timeout' : ''
      go(q, key === 'Studio' ? 'password' : 'connecting')
  }
}

// No async callbacks can outlive Back or a new attempt. The display owns the clock.
// Only the user's final confirmation commits the connection.
export function setupTick(s, now = Date.now()) {
  if (s.page !== 'setup' || !s.on || !s.setup || !(s.setup.step in stages)) return false
  const q = s.setup
  while (q.step in stages && now - q.since >= stages[q.step]) {
    const end = q.since + stages[q.step]
    if (q.step === 'scanning') go(q, 'list', Math.max(0, networks.indexOf(s.wifi)))
    else if (q.step === 'pairing') go(q, 'connecting', 0, end)
    else if (q.step === 'binding') go(q, 'bound')
    else if (q.error) go(q, 'failed')
    else if (q.app && q.step === 'connecting') go(q, 'activating', 0, end)
    else go(q, 'success')
  }
  return true
}

export function setupInput(s, action, delta = 1) {
  const q = s.setup
  if (q.step === 'language') {
    const code = languageInput(s, action, delta)
    if (code) go(q, 'network')
    return code
  }
  const actions = networkActions(s)
  if (action === 'back') back(s)
  if (action === 'turn') q.focus = Math.max(0, Math.min(actions.length - 1, q.focus + delta))
  if (action === 'enter') select(s, actions[q.focus])
}

export const backButton = { x: 57, y: 61, width: 76, height: 76 }
// The row, caption and header controls share geometry with the hit tester.
function placement(q, key, i) {
  if (q.step === 'network' && !q.fromSettings) {
    if (key === 'app') return { x: 300, y: 454.4, width: 540, height: 627.2, rect: true }
    return { x: i === 1 ? 483 : 543, y: 60.8, width: 54, height: 54 }
  }
  if (q.step === 'network') return { x: 300, y: (443 + 88 * i) * 0.8, width: 540, height: 70.4, rect: true }
  if (q.step === 'list') return { x: 300, y: (268.5 + i * 121) * 0.8, width: 540, height: 96.8, rect: true }
  return { x: 300, y: (1056 + i * 96) * 0.8, width: 492, height: 64 }
}

export function setupView(s) {
  const q = s.setup
  if (q.step === 'language') return languageView(s)
  const actions = networkActions(s)
  const loading = q.step in stages
  return {
    actions: actions.map((key, i) => ({
      key,
      ...placement(q, key, i),
      active: q.focus === i,
      network: networks.includes(key),
    })),
    loading,
    progress: loading ? Math.min(1, Math.max(0, (Date.now() - q.since) / stages[q.step])) : 0,
  }
}

export function setupTap(s, x, y) {
  const hit = (row) => {
    if (row.rect)
      return (
        x >= row.x - row.width / 2 &&
        x < row.x + row.width / 2 &&
        y >= row.y - row.height / 2 &&
        y < row.y + row.height / 2
      )
    const r = row.height / 2
    const dx = Math.max(0, Math.abs(x - row.x) - (row.width / 2 - r))
    return dx ** 2 + (y - row.y) ** 2 <= r ** 2
  }
  if (s.setup.step === 'language') {
    const code = languageTap(s, hit)
    if (code) go(s.setup, 'network')
    return code
  }
  if (hit(backButton)) return back(s)
  if (s.setup.step === 'network' && !s.setup.fromSettings && x >= 30 && x < 570 && y >= 800 && y < 992)
    return select(s, 'app')
  const row = setupView(s).actions.find(hit)
  if (row) select(s, row.key)
}
