import { wrap, menu, choices, adjusters, settings } from './items.js'
export * from './items.js'

const distances = [0, 123.2, 231.2, 325.52]
export const menuGeometry = { x: 300, y: 528, width: 450, height: 150, duration: 160 }
export function stack(cursor) {
  const { width, height, y } = menuGeometry
  return menu
    .map((name, index) => {
      const offset = wrap(index - cursor + menu.length / 2, menu.length) - menu.length / 2
      const d = Math.abs(offset)
      const i = Math.floor(d)
      const scale = 0.9 ** d
      const gap = distances[i] + (distances[i + 1] - distances[i]) * (d - i)
      const fade = Math.max(0, Math.min(1, (menu.length / 2 - d) * 2))
      return {
        name,
        index,
        d,
        scale,
        y: y + Math.sign(offset) * gap,
        width: width * scale,
        height: height * scale,
        focus: Math.max(0, 1 - d),
        opacity: fade ** 3 * (10 - 15 * fade + 6 * fade ** 2),
      }
    })
    .sort((a, b) => b.d - a.d || a.y - b.y)
}
function contains(x, y, row) {
  const r = row.height / 2
  const dx = Math.max(0, Math.abs(x - 300) - (row.width / 2 - r))
  return dx * dx + (y - row.y) ** 2 <= r * r
}
export function menuHit(x, y, cursor = 0) {
  const rows = stack(cursor)
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i]
    if (row.opacity > 0.5 && contains(x, y, row)) return row.index
  }
  return -1
}
// The settled positions and typography use the TimesVibe V6 design grid.
// One source of geometry drives the LCD, device UV clicks and walkthrough.
export function sections(s) {
  if (s.page === 'group' && s.cursor === 4)
    return settings.map(([title, list]) => [title, list.length])
  if (s.page === 'slideshow')
    return [
      ['播放速度', 1],
      ['显示偏好', 3],
      ['小组件', 3],
    ]
  if (s.page === 'dateTime') return [['日期格式', 2]]
  if (s.page === 'group' && s.cursor === 2)
    return [
      ['屏幕光', 2],
      ['底座 RGB 氛围灯', 4],
    ]
  return [['', choices(s).length]]
}
const systemStart = settings.slice(0, -1).reduce((n, [, items]) => n + items.length, 0)
// A swipe pages through the long settings list. Physical and virtual dials still move one row.
export function swipeSteps(s, direction) {
  if (s.page !== 'group' || s.cursor !== 4) return direction
  if (direction > 0) return s.choice < systemStart - 1 ? systemStart - s.choice : 0
  return s.choice >= systemStart - 1 ? -s.choice : 0
}
export function rows(s) {
  const result = []
  const tools = s.page === 'group' && s.cursor === 3
  const device = s.page === 'group' && s.cursor === 4
  if (s.page === 'about')
    return [0, 1].map(index => ({index, y: 115 + index * 77, h: 66, panel: 1, active: index === s.choice}))
  const count = choices(s).length
  const start = !device && count > 11 ? Math.max(0, Math.min(s.choice - 5, count - 11)) : 0
  let y = tools ? 128 : 115,
    index = start
  const h = tools ? 96.8 : device ? 66 : 70.4
  for (const [title, n] of sections(s)) {
    if (title) y += 35
    const size = Math.min(n, 11)
    for (let i = 0; i < size; i++) {
      const extra = s.page === 'slideshow' && index === 3 ? 19.2 : 0
      result.push({
        y,
        h: h + extra,
        panelExtra: s.page === 'slideshow' && index === 1 ? 19.2 : 0,
        index,
        active: index === s.choice,
        heading: i === 0 ? title : '',
        panel: tools ? 1 : i === 0 ? size : 0,
        separator: !tools && i > 0,
      })
      index++
      y += h + extra + (tools ? 12.8 : 0)
    }
    y += 26
  }
  if (device) {
    // Keep the focused row in view, with the last two sections visible together at the end.
    const bottom = result.at(-1).y + h
    const scroll = s.choice >= systemStart - 1 ? bottom - 895 : 0
    for (const r of result) r.y -= scroll
  }
  return result
}
export const hitBack = (x, y) => x >= 0 && x <= 100 && y >= 10 && y <= 105
export const speedTrack = { left: 108, width: 384 }
export const sliderX = 66,
  sliderWidth = 468
export const sliderValue = (x) => Math.min(1, Math.max(0, (x - sliderX) / sliderWidth))
export function targetAt(s, x, y, cursor = s.cursor) {
  if (!Number.isFinite(x + y) || x < 0 || x > 600 || y < 0 || y > 1024) return -1
  if (s.page === 'show') return 'press'
  if (s.page === 'menu') return menuHit(x, y, cursor)
  if (s.page === 'setup') return 'setup'
  if (hitBack(x, y)) return 'back'
  if (adjusters.includes(s.page)) return y >= 148 && y < 242 ? 'brightness' : -1
  if (s.page === 'group' && s.cursor === 4 && (y < 110 || y > 943)) return -1
  if (choices(s).length)
    return x >= 30 && x <= 570 ? (rows(s).find((r) => r.y <= y && r.y + r.h > y)?.index ?? -1) : -1
  return -1
}
