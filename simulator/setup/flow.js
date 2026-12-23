import { chooseLanguage, languageInput, languageTap, languageView } from './language.js'

export const backButton = { x: 57, y: 61, width: 76, height: 76 }

export function startSetup(s, fromSettings = false) {
  s.page = 'setup'
  s.setup = { fromSettings, step: 'network', focus: 0 }
  if (!fromSettings) chooseLanguage(s.setup, s.deviceLanguage)
}

function network(q) {
  q.step = 'network'
  q.focus = 0
}

export function setupView(s) {
  const q = s.setup
  if (q.step === 'language') return languageView(s)
  const keys = q.step === 'unavailable' ? ['返回'] : q.fromSettings ? ['搜索 Wi-Fi'] : ['搜索 Wi-Fi', '跳过']
  return {
    actions: keys.map((key, i) => ({
      key, active: i === q.focus, x: 300, y: 476 + i * 75, width: 540, height: 66,
    })),
  }
}

export function setupInput(s, action, delta = 1) {
  const q = s.setup
  if (q.step === 'language') {
    const code = languageInput(s, action, delta)
    if (code) network(q)
    return code
  }
  const actions = setupView(s).actions
  if (action === 'turn') q.focus = Math.max(0, Math.min(actions.length - 1, q.focus + delta))
  if (action === 'back' || (action === 'enter' && q.step === 'unavailable')) {
    if (q.step === 'unavailable') network(q)
    else if (q.fromSettings) {
      s.page = 'group'
      delete s.setup
    } else chooseLanguage(q, s.deviceLanguage)
  } else if (action === 'enter') {
    if (actions[q.focus].key === '跳过') {
      s.welcomed = true
      s.page = 'show'
      delete s.setup
    } else {
      // The browser has no device transport. Do not infer device state from browser connectivity.
      q.step = 'unavailable'
      q.focus = 0
    }
  }
}

export function setupTap(s, x, y) {
  const hit = r => Math.abs(x - r.x) < r.width / 2 && Math.abs(y - r.y) < r.height / 2
  if (s.setup.step === 'language') {
    const code = languageTap(s, hit)
    if (code) network(s.setup)
    return code
  }
  if (hit(backButton)) return setupInput(s, 'back')
  const i = setupView(s).actions.findIndex(hit)
  if (i < 0) return
  s.setup.focus = i
  return setupInput(s, 'enter')
}
