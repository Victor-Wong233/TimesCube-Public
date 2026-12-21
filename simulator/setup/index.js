import { translate } from '../locale/catalog.js'
import { surface, header, panel, focus, label, picture, rectangle, bottomHint } from '../menu/vibe.js'
import { setupView } from './flow.js'
import { languageView } from './language.js'
import { words, calendarWarning } from './words.js'
import { networkCopy } from './network-copy.js'

export { startSetup, setupInput, setupTap, setupTick } from './flow.js'

const wifi = '/timesvibe/wifi-onboarding/'
const action = '/timesvibe/operation-icons/action/'
const mac = '02:54:43:00:00:01' // Local, unicast simulation fixture.
const center = (c, str, y, w, size, color = '#000', weight = 500) =>
  label(c, str, 300, y, w, size, color, weight, 'center')

function separator(c, x, y, width) {
  c.fillStyle = '#00000014'
  c.fillRect(x, Math.round(y) - 1, width, 1)
}

function listRow(c, row, name, size, x, width, last) {
  const y = row.y - row.height / 2
  if (row.active) focus(c, 30, y, 540, row.height)
  else if (!last) separator(c, x, y + row.height, 546 - x)
  label(c, name, x, row.y, width, size, row.active ? '#fff' : '#000')
}

// TimesVibe languageSelection. The first-use page has no Back button or title.
// Language names and the selected check follow the same geometry in Settings.
export function paintLanguage(c, s) {
  const view = languageView(s)
  surface(c)
  if (s.page === 'language') header(c, '')
  else picture(c, '/timesvibe/global-glass/spatial/title-safety.png', 0, 0, 600, 154)
  if (!picture(c, '/timesvibe/language-globe/0.png', 273, 37, 54, 54))
    center(c, view.title, 64, 360, 24, '#000', 600)
  panel(c, 30, 128, 540, 864)
  view.list.forEach((row, i) => {
    listRow(c, row, row.label, 19.5, 54, 434, i === view.list.length - 1)
    if (!row.saved) return
    const path = row.active ? action + '48/check-focus.png' : '/timesvibe/language-selection/check-black.png'
    if (!picture(c, path, 510, row.y - 18, 36, 36))
      label(c, '✓', 528, row.y, 36, 24, row.active ? '#fff' : '#000', 500, 'center')
  })
}

function topControl(c, row) {
  const search = row.key === 'scan'
  const shade = row.active ? '-focus' : ''
  const path = search
    ? wifi + 'wifi-search-solid' + shade + '.png'
    : action + '40/chevron-' + (row.active ? 'focus' : 'secondary') + '.png'
  if (!picture(c, '/timesvibe/global-glass/revision/header-circle' + shade + '.png', row.x - 42, 21, 84, 96))
    rectangle(c, row.x - 27, 34, 54, 54, 27, row.active ? '#000' : '#e3e3e3')
  if (!picture(c, path, row.x - 15, 46, 30, 30))
    label(c, search ? '⌕' : '›', row.x, row.y, 38, 28, row.active ? '#fff' : '#555', 500, 'center')
}

// Exact waiting panel, actions and lower download panel. Tapping the main
// surface or pressing the knob simulates the App side of setup.
function waiting(c, s, view, copy, w) {
  header(c, '')
  center(c, copy.waiting, 64, 288, 24, '#000', 600)
  for (const row of view.actions.slice(1)) {
    topControl(c, row)
    if (row.active) center(c, w[row.key], 108, 460, 15, '#242424', 400)
  }
  hero(c, 'waiting/0', copy.lead, copy.detail, s.deviceLanguage)
  panel(c, 30, 800, 540, 192)
  c.save()
  c.imageSmoothingEnabled = false
  const qr = picture(c, wifi + 'app-download-qr.png', 65, 841, 111, 111)
  c.restore()
  const x = qr ? 216 : 54
  label(c, copy.download, x, 878, 546 - x, 21)
  label(c, copy.steps, x, 915, 546 - x, 18, '#000', 400)
}

function wifiSettings(c, s, view, copy, w) {
  header(c, 'WiFi')
  const details = [
    [copy.ssid, s.wifi || '—'],
    [copy.status, s.wifi ? w.success : w.idle],
    ['IP', s.wifi ? '192.0.2.8' : '—'],
    ['MAC', mac],
  ]
  for (const [i, [name, value]] of details.entries()) {
    const y = (168 + i * 64) * 0.8
    label(c, name, 48, y, 242, 16.5, '#333', 400)
    label(c, value, 552, y, 246, 16.5, '#000', 500, 'right')
    separator(c, 30, y + 25.6, 540)
  }
  panel(c, 30, 319.2, 540, view.actions.length * 70.4)
  view.actions.forEach((row, i) => {
    const key =
      row.key === 'disconnect' ? 'power' : row.key === 'app' || row.key === 'scan' ? 'wifi' : 'shield'
    const icon = action + '40/' + key + (row.active ? '-focus.png' : '-primary.png')
    const arrow = action + '32/chevron-' + (row.active ? 'focus' : 'muted') + '.png'
    listRow(c, row, w[row.key], 19.5, 96, 414, i === view.actions.length - 1)
    picture(c, icon, 54, row.y - 15, 30, 30)
    picture(c, arrow, 522, row.y - 12, 24, 24)
  })
  bottomHint(c, translate('确认', s.deviceLanguage), translate('返回', s.deviceLanguage))
}

function networkList(c, view, w) {
  header(c, w.list)
  panel(c, 30, 166.4, 540, 774.4)
  view.actions.forEach((row, i) => {
    listRow(c, row, row.network ? row.key : w.scan, 21, 54, 402, i === view.actions.length - 1)
    const tail = row.active ? '-focus.png' : '.png'
    const icon = row.network ? ['signal-3-locked', 'signal-2', 'signal-1'][i] : 'wifi-search-solid'
    picture(c, wifi + icon + tail, 516, row.y - 15, 30, 30)
  })
}

function hero(c, frame, heading, detail, code) {
  panel(c, 30, 140.8, 540, 627.2)
  const offset = detail ? 0 : 17.6
  picture(c, wifi + frame + '.png', 127.5, 250.5 + offset, 345, 315)
  center(c, heading, 617.6 + offset, 492, 24)
  if (detail) center(c, detail, 656, 492, 18, '#333', 400)
  center(c, translate('模拟器', code) + '  ·  MAC  ' + mac, 742.4, 492, 18, '#777', 400)
}

function progression(c, s, view, copy, w) {
  const q = s.setup
  const headings = {
    password: [w.password, q.ssid],
    scanning: [w.scanning],
    pairing: [w.pairing, copy.app],
    connecting: [w.connecting, q.ssid],
    activating: [w.activating, q.ssid],
    failed: [w[q.error], q.ssid],
    success: [w.success + ' · ' + q.ssid, q.app && !s.bound ? w.pending : s.bound ? w.bound : ''],
    offline: [w.offline],
    disconnect: [w.disconnect + ' ?', s.wifi],
    authorize: [w.pending, copy.app],
    binding: [w.binding, copy.app],
    bound: [w.bound, copy.app],
    unbind: [w.unbind + ' ?', s.google || s.microsoft ? calendarWarning[s.deviceLanguage] : copy.app],
    unbound: [w.unbound, copy.app],
  }
  const [headline, detail] = headings[q.step]
  const frame = ['success', 'bound', 'unbound'].includes(q.step)
    ? 'confirmation/28'
    : q.step === 'scanning'
      ? 'search/0'
      : view.loading
        ? 'connecting/0'
        : 'waiting/0'
  header(c, q.step === 'success' ? w.success : q.step === 'failed' ? w[q.error] : w[q.step] || w.title)
  hero(c, frame, headline, detail, s.deviceLanguage)
  for (const row of view.actions) {
    const src = wifi + (row.active ? 'action-capsule-focus.png' : 'action-capsule.png')
    if (!picture(c, src, 51, row.y - 35.2, 498, 70.4))
      rectangle(c, 54, row.y - 32, 492, 64, 32, row.active ? '#000' : '#eee')
    center(
      c,
      row.key === 'done' ? translate('完成', s.deviceLanguage) : w[row.key],
      row.y,
      444,
      19.5,
      row.active ? '#fff' : '#000',
      400,
    )
  }
}

export function paintSetup(c, s) {
  if (s.setup.step === 'language') return paintLanguage(c, s)
  const view = setupView(s)
  const w = words[s.deviceLanguage]
  const copy = networkCopy(s.deviceLanguage)
  c.save()
  surface(c)
  if (s.setup.step === 'network') {
    if (s.setup.fromSettings) wifiSettings(c, s, view, copy, w)
    else waiting(c, s, view, copy, w)
  } else if (s.setup.step === 'list') networkList(c, view, w)
  else progression(c, s, view, copy, w)
  c.restore()
}
