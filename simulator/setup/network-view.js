import words from './network-words.json' with { type: 'json' }
import { lcd, lcdLanguage } from '../locale/catalog.js'
import { surface, header, label, panel, focus, icons, picture, bottomHint } from '../menu/vibe.js'

// The 800-wide TimesVibe layout uses an 88px row, 44px section title
// including its bottom gap, and 32px between sections.
const height = 66
const top = 108
const title = 33
const groupGap = 24
const action = icons + 'action/'

export function networkRows(s) {
  const q = s.setup
  const rows = []
  function add(kind, key, y, item, hidden = false) {
    rows.push({ kind, key, x: 300, y, width: 540, height, hidden, active: rows.length === q.focus, item })
  }
  if (q.step === 'network') {
    add('addNetwork', '添加新的Wi-Fi网络', 333)
    add('binding', '设备绑定码', 399)
    if (!q.fromSettings) add('skip', '跳过', 465)
    return rows
  }
  const results = q.results || []
  let start = top + title
  if (s.networkName) {
    const current = results.find(item => item[0] === s.networkName)
    add('current', s.networkName, start + height / 2, current || s.networkItem)
    start += height + groupGap + title
  }
  const offset = rows.length
  const capacity = Math.floor((976 - start) / height)
  const first = Math.max(0, q.focus - offset - capacity + 1)
  function available(kind, key, item) {
    const i = rows.length - offset - first
    add(kind, key, start + (i + 0.5) * height, item, i < 0 || i >= capacity)
  }
  available('search', '搜索Wi-Fi')
  for (const item of results) if (item[0] !== s.networkName) available('ssid', item[0], item)
  return rows
}

function separator(c, y) {
  c.fillStyle = '#00000019'
  c.fillRect(54, y, 492, 1)
}

function home(c, s, copy, rows) {
  const connected = Boolean(s.networkName)
  // Simulator-only addressing, shared with the original setup screen.
  const info = [
    [copy.currentNetwork, s.networkName || '—'],
    [copy.connectionStatus, connected ? copy.statusConnected : copy.statusDisconnected],
    ['IP', connected ? '192.0.2.8' : '—'],
    ['MAC', '02:54:43:00:00:01'],
  ]
  panel(c, 30, 300, 540, height * rows.length)
  info.forEach(([name, value], i) => {
    const y = 126 + i * 48
    label(c, name, 48, y, 231, 16.5, '#454545', 400)
    label(c, value, 552, y, 249, 16.5, '#000', 500, 'right')
    c.fillStyle = '#00000019'
    c.fillRect(30, y + 30, 540, 1)
  })
  for (const r of rows) {
    const y = r.y - height / 2

    if (r.active) focus(c, 30, y, 540, height)
    const icon = { addNetwork: 'wifi', binding: 'shield' }[r.kind]
    if (icon) {
      picture(c, action + '40/' + icon + (r.active ? '-focus.png' : '-primary.png'), 54, r.y - 15, 30, 30)
      picture(c, action + '32/chevron-' + (r.active ? 'focus' : 'muted') + '.png', 522, r.y - 12, 24, 24)
    }
    label(c, copy[r.kind], icon ? 96 : 54, r.y, 414, 19.5, r.active ? '#fff' : '#000')
  }
}

function indicators(c, r, scanning) {
  const tone = r.active ? 'focus' : 'primary'
  if (r.kind === 'search') {
    c.save()
    c.translate(534, r.y)
    if (scanning && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      c.rotate((performance.now() % 1000) * Math.PI / 500)
    picture(c, action + '32/sync-' + tone + '.png', -12, -12, 24, 24)
    c.restore()
    return
  }
  const [, security, signal] = r.item || []
  const level = signal > 0 ? Math.min(3, Math.max(1, Math.round(signal))) : 0
  const icon = level ? 'signal-' + level + (security ? '-locked' : '') : security ? 'locked' : ''
  if (icon) picture(c, '/timesvibe/wifi-onboarding/' + icon + (r.active ? '-focus' : '') + '.png', 516, r.y - 15, 30, 30)
  if (r.active && security && security !== '802.1X' && security !== 'unsupported')
    picture(c, action + '40/keyboard-focus.png', 474, r.y - 15, 30, 30)
}

function section(c, name, rows, scanning, empty) {
  const y = rows[0].y - height / 2
  label(c, name, 69, y - 21, 540, 18)
  panel(c, 30, y, 540, (rows.length + Number(Boolean(empty))) * height)
  rows.forEach((r, i) => {
    if (r.active) focus(c, 30, r.y - height / 2, 540, height)
    else if (i && !rows[i - 1].active) separator(c, r.y - height / 2)
    label(c, r.text || r.key, 54, r.y, 408, 19.5, r.active ? '#fff' : '#000')
    indicators(c, r, scanning)
  })
  if (empty) label(c, empty, 54, y + height * 1.5, 492, 19.5, '#484848')
}

export function paintNetwork(c, s) {
  const q = s.setup
  const copy = words[lcdLanguage()] || words.en
  const rows = networkRows(s)
  surface(c)
  header(c, q.step === 'network' ? copy.title : copy.addNetwork)
  if (q.step === 'network') {
    home(c, s, copy, rows)
    return bottomHint(c, lcd('确认'), lcd('返回'))
  }
  if (s.networkName) section(c, copy.connected, [rows.shift()])
  rows[0].text = copy.search
  const empty = q.results?.length === 0 && !q.scanning && q.scanned !== false
  section(c, copy.availableNetworks, rows.filter(r => !r.hidden), q.scanning, empty && copy.empty)
}
