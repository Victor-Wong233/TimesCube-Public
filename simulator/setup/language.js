import { languages, translate } from '../locale/catalog.js'

const codes = Object.keys(languages)
// 12 rows in the 720 × 1080 language panel, mapped to a 540 × 864 LCD region.
const rows = 12

export function chooseLanguage(q, code) {
  q.step = 'language'
  q.focus = Math.max(0, codes.indexOf(code))
  q.first = Math.max(0, q.focus - rows + 1)
}
export function languageInput(s, action, delta) {
  const q = s.setup
  if (action === 'turn') {
    q.focus = Math.max(0, Math.min(codes.length - 1, q.focus + delta))
    q.first = Math.max(q.focus - rows + 1, Math.min(q.first, q.focus))
  }
  if (action === 'enter') {
    s.deviceLanguage = codes[q.focus]
    return s.deviceLanguage
  }
}
export function languageView(s) {
  const wizard = s.page === 'setup'
  const focus = wizard ? s.setup.focus : s.choice
  const first = wizard ? s.setup.first : Math.max(0, focus - rows + 1)
  const list = codes.slice(first, first + rows).map((code, i) => ({
    label: languages[code],
    active: first + i === focus,
    saved: code === s.deviceLanguage,
    x: 300,
    y: 164 + i * 72,
    width: 540,
    height: 72,
    index: first + i,
    rect: true,
  }))
  return { list, title: translate('显示语言', codes[focus]) }
}
export function languageHit(s, x, y) {
  if (x < 30 || x >= 570 || y < 128 || y >= 992) return -1
  return languageView(s).list[Math.floor((y - 128) / 72)]?.index ?? -1
}
export function languageTap(s, hit) {
  const row = languageView(s).list.find(hit)
  if (row) {
    s.setup.focus = row.index
    return languageInput(s, 'enter')
  }
}
