import { lcd } from '../locale/catalog.js'
import { asset, surface, header, panel, focus, label, picture, bottomHint } from '../menu/vibe.js'
import { setupView } from './flow.js'
import { languageView } from './language.js'

export { startSetup, setupInput, setupTap } from './flow.js'

const action = '/timesvibe/operation-icons/action/'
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
  const frame = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.floor(performance.now() / 50) % 120
  const globe = (i) => picture(c, '/timesvibe/language-globe/' + i + '.png', 273, 37, 54, 54)
  for (let i = 1; i <= 5; i++) asset('/timesvibe/language-globe/' + (frame + i) % 120 + '.png')
  if (!globe(frame) && !globe(0))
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


export function paintSetup(c, s) {
  if (s.setup.step === 'language') return paintLanguage(c, s)
  surface(c)
  const q = s.setup
  header(c, q.step === 'list' ? lcd('选择网络') : 'Wi-Fi')
  const { actions } = setupView(s)
  if (q.step === 'list') {
    const visible = actions.filter(r => !r.hidden)
    panel(c, 30, 121, 540, visible.length * 73)
    for (const [i, r] of visible.entries()) {
      const item = q.results[q.first + i]
      listRow(c, {...r, height:73}, item ? r.key : lcd(r.key), 19, item ? 104 : 54, 338, i === visible.length - 1)
      if (!item) continue
      const color = r.active ? '#fff' : '#111'
      for (let j = 0; j < 3; j++) {
        c.fillStyle = j < item[2] ? color : '#999'
        c.fillRect(54 + 9 * j, r.y + 5 - 7 * j, 6, 7 + 7 * j)
      }
      label(c, (s.networkName === r.key ? '✓ ' : '') + item[1], 546, r.y, 95, 16, color, 500, 'right')
    }
    if (actions.length > visible.length)
      label(c, (q.focus + 1) + ' / ' + actions.length, 300, 947, 260, 15, '#444', 400, 'center')
    bottomHint(c, lcd('确认'), lcd('返回'))
    return
  }
  if (q.step !== 'network') {
    const title = {scanning:'正在搜索…',empty:'未发现网络',unsupported:'网络安全模式不兼容'}[q.step]
    center(c, lcd(title), 290, 500, 25, '#111', 600)
  } else {
    const info = [['当前网络', s.networkName || '—'], ['连接状态', lcd(s.networkName ? '已连接' : '未连接')], ['IP', s.networkName ? '192.0.2.8' : '—'], ['MAC', s.networkName ? '02:54:43:00:00:01' : '—']]
    panel(c, 30, 115, 540, 272)
    info.forEach(([key, value], i) => {
      const y = 149 + i * 68
      if (i) separator(c, 54, y - 34, 492)
      label(c, lcd(key), 54, y, 245, 19.5, '#444')
      label(c, value, 546, y, 232, 19.5, '#111', 500, 'right')
    })
  }
  for (const r of actions) {
    panel(c, 30, r.y - 33, 540, 66)
    const scan = r.key === '搜索 Wi-Fi'
    listRow(c, r, lcd(r.key), 19.5, scan ? 96 : 54, 415, true)
    if (scan) picture(c, action + '40/wifi-' + (r.active ? 'focus' : 'primary') + '.png', 54, r.y - 15, 30, 30)
    picture(c, action + '32/chevron-' + (r.active ? 'focus' : 'muted') + '.png', 522, r.y - 12, 24, 24)
  }
  bottomHint(c, lcd('确认'), lcd('返回'))
}
