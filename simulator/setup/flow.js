import { chooseLanguage, languageInput, languageTap, languageView } from './language.js'

export const backButton = { x: 57, y: 61, width: 76, height: 76 }

export function startSetup(s, fromSettings = false) {
  s.page = 'setup'
  s.setup = { fromSettings, step: 'network', focus: 0 }
  if (!fromSettings) chooseLanguage(s.setup, s.deviceLanguage)
}

// TimesVibe device fixtures. No access to host networks, credentials or accounts.
const basic = [
  ['Divoom', 'WPA2', 3], ['Home-5G', 'WPA3', 2], ['Cafe-Free', '', 2], ['Office-Enterprise', '802.1X', 1],
]
export function nearby(count = 4) {
  if (count === 0) return []
  if (count !== 36) return basic
  return basic.concat(Array.from({ length: 32 }, (_, i) => [
    i ? 'Nearby-WiFi-' + String(i + 1).padStart(2, '0') : 'Divoom-Office-Meeting-Room-5G',
    ['WPA2', 'WPA3', ''][i % 3], 3 - i % 3,
  ]))
}
function network(q) {
  Object.assign(q, { step: 'network', focus: 0, first: 0 })
}
export function provision(s, name) {
  s.networkName = name
  if (s.page !== 'setup' || s.setup.step === 'language') return
  if (name && !s.setup.fromSettings) {
    s.welcomed = true
    s.page = 'show'
    delete s.setup
  } else network(s.setup)
}
function scan(s) {
  Object.assign(s.setup, { step: 'scanning', focus: 0, first: 0, ready: Date.now() + 750, results: nearby(s.scanCount) })
}
export function scanTick(s, now) {
  const q = s.setup
  if (s.page !== 'setup' || q?.step !== 'scanning' || now < q.ready) return false
  q.step = q.results.length ? 'list' : 'empty'
  return true
}
export function setupView(s) {
  const q = s.setup
  if (q.step === 'language') return languageView(s)
  const list = q.step === 'list'
  const keys = list ? [...q.results.map(r => r[0]), '重试']
    : q.step === 'empty' ? ['重试']
    : q.step === 'scanning' || q.step === 'unsupported' ? ['返回']
    : ['搜索 Wi-Fi', ...(s.networkName ? ['断开连接'] : []), ...(q.fromSettings ? [] : ['跳过'])]
  return { actions: keys.map((key, i) => ({
    key, active: i === q.focus, x: 300, y: list ? 158 + (i - q.first) * 73 : 476 + i * 75,
    width: 540, height: 66, hidden: list && (i < q.first || i >= q.first + 11),
  })) }
}
export function setupInput(s, action, delta = 1) {
  const q = s.setup
  if (q.step === 'language') {
    const code = languageInput(s, action, delta)
    if (code) {
      network(q)
      if (s.networkName) provision(s, s.networkName)
    }
    return code
  }
  const actions = setupView(s).actions
  if (action === 'turn') {
    q.focus = Math.max(0, Math.min(actions.length - 1, q.focus + delta))
    q.first = Math.min(q.focus, Math.max(q.first || 0, q.focus - 10))
    return
  }
  const key = actions[q.focus]?.key
  if (action === 'back' || (action === 'enter' && key === '返回')) {
    if (q.step === 'unsupported') Object.assign(q, {step:'list', focus:q.prior, first:q.priorFirst})
    else if (q.step !== 'network') network(q)
    else if (q.fromSettings) {
      s.page = 'group'
      delete s.setup
    } else chooseLanguage(q, s.deviceLanguage)
  } else if (action === 'enter') {
    if (key === '跳过') {
      s.welcomed = true
      s.page = 'show'
      delete s.setup
    } else if (key === '断开连接') provision(s, '')
    else if (key === '搜索 Wi-Fi' || key === '重试') scan(s)
    else if (q.step === 'list') {
      if (q.results[q.focus][1] === '802.1X')
        Object.assign(q, { step:'unsupported', prior:q.focus, priorFirst:q.first, focus:0 })
      else provision(s, key)
    }
  }
}
export function setupTap(s, x, y) {
  const hit = r => !r.hidden && Math.abs(x - r.x) < r.width / 2 && Math.abs(y - r.y) < r.height / 2
  if (s.setup.step === 'language') {
    const code = languageTap(s, hit)
    if (code) {
      network(s.setup)
      if (s.networkName) provision(s, s.networkName)
    }
    return code
  }
  if (hit(backButton)) return setupInput(s, 'back')
  const i = setupView(s).actions.findIndex(hit)
  if (i < 0) return
  s.setup.focus = i
  return setupInput(s, 'enter')
}
