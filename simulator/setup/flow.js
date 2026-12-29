import { networkRows } from './network-view.js'
import { startDetail, detailInput, detailTap, detailTick } from './wifi-detail.js'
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
function network(s, focus = 0) {
  s.setup = { step: 'network', focus, fromSettings: s.setup.fromSettings }
}
export function provision(s, name) {
  s.networkName = name
  if (s.page !== 'setup' || s.setup.step === 'language') return
  if (s.setup.step==='appWifi' && !name) return
  if (name && (!s.setup.fromSettings || s.setup.step==='appWifi')) {
    s.feedback = ''
    s.setup = {step:'success', started:Date.now(), focus:0}
  } else network(s)
}
function scan(s) {
  const q = s.setup
  if (q.scanning) return
  Object.assign(q, {scanning:true, scanned:false, results:[], ready:Date.now()+750, count:s.scanCount})
}
function finish(s, result) {
  if (result !== 'back' && result !== 'connect') return !!result
  const q = s.setup
  const name = q.list.selected
  s.setup = q.list
  delete s.setup.selected
  if (result === 'connect') provision(s, name)
  return true
}
export function scanTick(s, now) {
  const q = s.setup
  if (s.page !== 'setup') return false
  if (q.step === 'success') {
    if (!s.screenAwake) { q.started = now; return false }
    if (now - q.started >= 3000) {
      s.welcomed = true
      s.page = 'show'
      delete s.setup
    }
    return true
  }
  if (q.step === 'detail') return finish(s, detailTick(s, now))
  if (!q.scanning) return false
  if (now >= q.ready) Object.assign(q, {scanning:false, scanned:true, results:nearby(q.count)})
  return true
}
export function setupView(s) {
  if (['success','appWifi'].includes(s.setup.step)) return {actions: []}
  if (s.setup.step === 'language') return languageView(s)
  if (s.networkName && s.networkItem?.[0] !== s.networkName)
    s.networkItem = nearby(36).find(item => item[0] === s.networkName)
  return {actions: networkRows(s)}
}
export function setupInput(s, action, delta = 1) {
  const q = s.setup
  if (q.step === 'success' || (q.step==='appWifi' && action!=='back')) return
  if (q.step === 'language') {
    const code = languageInput(s, action, delta)
    if (code) {
      network(s)
      if (s.networkName) provision(s, s.networkName)
    }
    return code
  }
  if (q.step === 'detail') {
    finish(s, detailInput(s,action,delta))
    return
  }
  if (q.step === 'binding') {
    if (action === 'back' || action === 'enter') network(s,1)
    return
  }
  const { actions } = setupView(s)
  if (action === 'turn') {
    q.focus = Math.max(0, Math.min(actions.length - 1, q.focus + delta))
    return
  }
  if (action === 'back') {
    if (q.step === 'list') network(s)
    else if (q.fromSettings) {
      s.page = 'group'
      delete s.setup
    } else chooseLanguage(q, s.deviceLanguage)
    return
  }
  if (action !== 'enter') return
  const row = actions[q.focus]
  switch (row?.kind) {
    case 'addNetwork':
      Object.assign(q,{step:'list',focus:Number(!!s.networkName),scanned:false,results:[]})
      break
    case 'search': scan(s); break
    case 'binding': q.step = 'binding'; break
    case 'skip':
      s.welcomed = true
      s.page = 'show'
      delete s.setup
      break
    case 'current':
      if (!q.results.some(r=>r[0]===row.key)) return
      // A connected result can also be selected to re-enter its password.
    case 'ssid':
      if (row.item[1] === '802.1X') {
        s.feedback = '网络安全模式不兼容'
        s.until = Date.now()+1800
        return
      }
      q.selected = row.key
      s.setup = {fromSettings:q.fromSettings,focus:0,step:'detail',list:q,network:row.item}
      startDetail(s,row.item)
      s.setup.list = q
      break
  }
}
export function setupTap(s, x, y) {
  if (s.setup.step === 'success') return
  const hit = r => !r.hidden && Math.abs(x - r.x) < r.width / 2 && Math.abs(y - r.y) < r.height / 2
  if (s.setup.step === 'language') {
    const code = languageTap(s, hit)
    if (code) {
      network(s)
      if (s.networkName) provision(s, s.networkName)
    }
    return code
  }
  if (s.setup.step === 'detail') {
    finish(s, detailTap(s,x,y))
    return
  }
  if (hit(backButton)) return setupInput(s, 'back')
  if (s.setup.step === 'binding') return
  const i = setupView(s).actions.findIndex(hit)
  if (i < 0) return
  s.setup.focus = i
  return setupInput(s, 'enter')
}
