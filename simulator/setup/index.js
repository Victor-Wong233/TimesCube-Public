import { lcd } from '../locale/catalog.js'
import { surface, header, panel, focus, label, picture, bottomHint } from '../menu/vibe.js'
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


export function paintSetup(c, s) {
  if (s.setup.step === 'language') return paintLanguage(c, s)
  surface(c)
  header(c, 'Wi-Fi')
  const { actions } = setupView(s)
  if (s.setup.step === 'unavailable') {
    center(c, lcd('设备未连接'), 267, 500, 25, '#000', 600)
    center(c, lcd('请先连接设备'), 316, 500, 19, '#444')
  } else {
    const info = [['当前网络', '—'], ['连接状态', lcd('未连接')], ['IP', '—'], ['MAC', '—']]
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
