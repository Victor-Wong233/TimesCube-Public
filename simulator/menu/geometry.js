import { wrap, menu, choices, adjusters } from './items.js'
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
      return {
        name,
        index,
        d,
        scale,
        y: y + Math.sign(offset) * gap,
        width: width * scale,
        height: height * scale,
        focus: Math.max(0, 1 - d),
        opacity: Math.min(1, (menu.length / 2 - d) * 2),
      }
    })
    .sort((a, b) => b.d - a.d)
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
    return [
      ['显示', 3],
      ['连接', 1],
      ['偏好', 2],
      ['系统', 1],
    ]
  if (s.page === 'slideshow')
    return [
      ['显示方式', 2],
      ['小组件', 1],
    ]
  if (s.page === 'dateTime')
    return [
      ['时间', s.autoTime ? 1 : 3],
      ['日期格式', 2],
      ['时区', 1],
    ]
  if (s.page === 'group' && s.cursor === 2)
    return [
      ['屏幕光', 2],
      ['底座 RGB 氛围灯', 4],
    ]
  return [['', choices(s).length]]
}
export function rows(s) {
  const result = []
  const tools = s.page === 'group' && s.cursor === 3
  const count = choices(s).length
  const start = count > 11 ? Math.max(0, Math.min(s.choice - 5, count - 11)) : 0
  let y = tools ? 128 : 115,
    index = start
  const h = tools ? 96.8 : 70.4
  for (const [title, n] of sections(s)) {
    if (title) y += 35
    const size = Math.min(n, 11)
    for (let i = 0; i < size; i++) {
      result.push({
        y,
        h,
        index,
        active: index === s.choice,
        heading: i === 0 ? title : '',
        panel: tools ? 1 : i === 0 ? size : 0,
        separator: !tools && i > 0,
      })
      index++
      y += h + (tools ? 12.8 : 0)
    }
    y += 26
  }
  return result
}
export const hitBack = (x, y) => x >= 0 && x <= 100 && y >= 10 && y <= 105
export const sliderX = 66,
  sliderWidth = 468
export const sliderValue = (x) => Math.min(1, Math.max(0, (x - sliderX) / sliderWidth))
export function targetAt(s, x, y, cursor = s.cursor) {
  if (!Number.isFinite(x + y) || x < 0 || x > 600 || y < 0 || y > 1024) return -1
  if (s.page === 'show') return 'press'
  if (s.page === 'menu') return menuHit(x, y, cursor)
  if (s.page === 'setup') return 'setup'
  if (hitBack(x, y)) return 'back'
  if (s.page === 'date' || s.page === 'time') {
    if (y > 215 && y < 596) return Math.min(s.fields.length - 1, Math.floor((x * s.fields.length) / 600))
    return y >= 628 && y <= 730 ? 'press' : -1
  }
  if (s.page === 'temperature' || adjusters.includes(s.page)) return y >= 148 && y < 242 ? 'brightness' : -1
  if (choices(s).length)
    return x >= 30 && x <= 570 ? (rows(s).find((r) => r.y <= y && r.y + r.h > y)?.index ?? -1) : -1
  return s.page === 'specs' ? -1 : 'press'
}
