import words from './wifi-detail-words.json' with { type: 'json' }
import { asset, picture, rectangle, surface, header, label, font } from '../menu/vibe.js'

const art = '/timesvibe/wifi-password-v16/'
const rows = [
  [...'1234567890'], [...'qwertyuiop'], ['shift', ...'asdfghjkl', 'erase'], [...'zxcvbnm@._'],
  [...'!?#$%&*+-='], [...'()[]{}<>/\\'], [...":;,'\"^~|`"],
]
const field = rows.length, submit = field + 1
// Simulation only. Each position records whether the key is hexadecimal.
// No original characters, credentials or host networking are needed.
const sessions = new WeakMap()
const valid = d => d.mask.length >= 8 && (d.mask.length < 64 || d.mask.every(Boolean))
const clamp = (value, max) => Math.max(0, Math.min(max, value))

export function startDetail(s, network) {
  Object.assign(s.setup, { network, step: 'detail' })
  sessions.set(s.setup, {
    open: !network[1], row: 0, mode: 'row', columns: rows.map(() => 0),
    cursor: 0, mask: [], upper: false, until: 0,
  })
}
function finish(s, result) {
  sessions.delete(s.setup)
  return result
}
function choose(s, d) {
  if (d.open && !d.row) return finish(s, 'back')
  if (d.open || d.row === submit) {
    if (d.open || valid(d)) d.until = Date.now() + 900
  } else if (d.mode === 'cursor') d.mode = 'row'
  else if (d.row === field) {
    d.mode = 'cursor'
    d.previous = d.cursor
  } else if (d.mode === 'row') d.mode = 'key'
  else {
    const key = rows[d.row][d.columns[d.row]]
    if (key === 'shift') d.upper = !d.upper
    else if (key === 'erase') {
      if (d.cursor) d.mask.splice(--d.cursor, 1)
    } else if (d.mask.length < 64) d.mask.splice(d.cursor++, 0, /^[a-f0-9]$/.test(key))
  }
  return true
}

export function detailInput(s, action, delta = 1) {
  const d = sessions.get(s.setup)
  if (!d) return 'back'
  if (action === 'back') {
    if (d.until) d.until = 0
    else if (d.mode === 'row') return finish(s, 'back')
    else {
      if (d.mode === 'cursor') d.cursor = d.previous
      d.mode = 'row'
    }
    return true
  }
  if (d.until) return
  if (action === 'enter') return choose(s, d)
  if (action !== 'turn') return
  if (d.open) d.row = clamp(d.row + delta, 1)
  else if (d.mode === 'cursor') d.cursor = clamp(d.cursor + delta, d.mask.length)
  else if (d.mode === 'key') d.columns[d.row] = clamp(d.columns[d.row] + delta, rows[d.row].length - 1)
  else d.row = (d.row + delta % (submit + 1) + submit + 1) % (submit + 1)
  return true
}
export function detailTick(s, now) {
  const d = sessions.get(s.setup)
  if (d?.until && now >= d.until) return finish(s, 'connect')
}

// Shared drawing and touch bounds on the 600 × 1024 display. The two
// category gaps follow the keyboard's independently spaced digit and symbol rows.
const groups = rows.map((row, r) => {
  const top = [328, 448, 532, 616, 744, 828, 912][r] * .8
  const unit = (543 - 6 * (Math.max(row.length, 10) - 1)) / (r === 2 ? 11.7 : 10)
  let left = 28.5 + (row.length === 9 ? (unit + 6) / 2 : 0)
  return { top, keys: row.map(key => {
    const width = key.length > 1 ? unit * 1.35 : unit
    const x = left
    left += width + 6
    return { key, x, width, y: top + 11.2 }
  }) }
})
export function detailTap(s, x, y) {
  const d = sessions.get(s.setup)
  if (!d) return 'back'
  if (d.until) return
  if (d.open) {
    if (y < 557 || y > 621 || x < 54 || x > 546 || Math.abs(x - 300) < 9) return
    d.row = Number(x > 300)
  } else if (x >= 19 && x <= 95 && y >= 23 && y <= 99) return finish(s, 'back')
  else if (y >= 153.6 && y <= 230.4 && x >= 36 && x <= 564 && (x <= 438 || x >= 456)) {
    if (x >= 456 && !valid(d)) return
    d.mode = 'row'
    d.row = x <= 438 ? field : submit
  } else {
    const r = groups.findIndex(g => y >= g.top + 11.2 && y <= g.top + 72)
    if (r < 0) return
    const i = groups[r].keys.findIndex(k => x >= k.x && x <= k.x + k.width)
    if (i < 0 || (rows[r][i] === 'erase' && !d.cursor)) return
    d.row = r
    d.columns[r] = i
    d.mode = 'key'
  }
  return choose(s, d)
}

function centered(c, text, x, y, w, size, color = '#222', weight = 500) {
  label(c, text, x, y, w, size, color, weight, 'center')
}
function paintOpen(c, d, ssid, t) {
  c.fillStyle = 'rgba(0,0,0,.75)'
  c.fillRect(0, 0, 600, 1024)
  const sheet = asset('/timesvibe/dialog-surface/panel.png')
  if (sheet) {
    c.drawImage(sheet, 0, 0, 720, 76, 30, 377.6, 540, 60.8)
    c.drawImage(sheet, 0, 76, 720, 928, 30, 438.4, 540, 147.2)
    c.drawImage(sheet, 0, 1004, 720, 76, 30, 585.6, 540, 60.8)
  } else rectangle(c, 36, 384, 528, 256, 48, '#eee')
  centered(c, ssid, 300, 442, 450, 24, '#000', 600)
  centered(c, d.until ? t.busy : t.open, 300, 500, 468, 21, '#333', 400)
  for (const [i, text] of [t.cancel, t.confirm].entries()) {
    const selected = d.row === i, x = 54 + i * 255
    const path = '/timesvibe/popup-capsules/capsule-320-80' + (selected ? '-focus' : '') + '.png'
    if (!picture(c, path, x - 3, 553.6, 243, 70.4))
      rectangle(c, x, 557, 237, 64, 32, selected ? '#000' : '#ddd')
    centered(c, text, x + 118.5, 589, 201, 21, selected ? '#fff' : '#000')
  }
}
function keySurface(c, image, x, y, width) {
  if (!image) return rectangle(c, x, y, width, 60.8, 12, '#ffffff80')
  const sx = [0, 16, image.width - 16, image.width], sy = [0, 16, image.height - 16, image.height]
  const dx = [x, x + 12, x + width - 12, x + width], dy = [y, y + 12.8, y + 48, y + 60.8]
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
    c.drawImage(image, sx[i], sy[j], sx[i+1]-sx[i], sy[j+1]-sy[j], dx[i], dy[j], dx[i+1]-dx[i], dy[j+1]-dy[j])
}
function hints(c, lines) {
  c.save()
  c.font = '400 15px ' + font
  const wrapped = lines.map(line => {
    const result = []
    let part = ''
    for (const word of line.split(' ')) {
      if (part && c.measureText(part + ' ' + word).width > 528) {
        result.push(part)
        part = ''
      }
      part += (part ? ' ' : '') + word
    }
    return [...result, part]
  })
  const count = wrapped.flat().length, height = Math.min(24, 134 / count)
  let y = 899.2 - ((count - 1) * height + 12.8) / 2
  for (const group of wrapped) {
    for (const line of group) {
      centered(c, line, 300, y, 528, 15, '#666', 400)
      y += height
    }
    y += 6.4
  }
  c.restore()
}

export function paintDetail(c, s) {
  const d = sessions.get(s.setup), t = words[s.deviceLanguage] || words.en
  if (!d) return
  if (d.open) return paintOpen(c, d, s.setup.network[0], t)
  surface(c)
  header(c, t.title)
  if (!picture(c, art + 'field.png', 36, 153.6, 402, 76.8))
    rectangle(c, 36, 153.6, 402, 76.8, 36, '#ddd')
  if (d.row === field) rectangle(c, 36, 153.6, 402, 76.8, 36, null, '#222')
  if (d.mask.length) {
    c.save()
    c.beginPath()
    c.rect(72, 168, 330, 48)
    c.clip()
    c.font = '500 24px ' + font
    c.textBaseline = 'middle'
    c.textAlign = 'left'
    c.fillStyle = '#222'
    const text = '●'.repeat(d.mask.length), before = text.slice(0, d.cursor)
    const offset = c.measureText(before).width, caret = Math.min(357, 72 + offset)
    c.fillText(before, caret - offset, 192)
    c.fillRect(caret, 178, 1.5, 28)
    c.fillText(text.slice(d.cursor), caret + 1.5, 192)
    c.restore()
  }
  const enabled = valid(d) && !d.until, selected = enabled && d.row === submit
  if (selected || !picture(c, art + 'submit.png', 456, 153.6, 108, 76.8))
    rectangle(c, 456, 153.6, 108, 76.8, 36, selected ? '#222' : '#ddd')
  centered(c, t.confirm, 510, 192, 96, 19.5, selected ? '#fff' : enabled ? '#000' : '#888')
  if (d.until) centered(c, t.busy, 300, 246, 528, 15, '#555', 400)
  const image = asset(art + 'key.png')
  groups.forEach(({ top, keys }, r) => {
    if (d.mode === 'row' && d.row === r && !picture(c, art + 'group.png', 18, top, 564, 83.2))
      rectangle(c, 18, top, 564, 83.2, 18, null, '#777')
    keys.forEach(({ key, x, y, width }, i) => {
      const active = d.mode === 'key' && d.row === r && d.columns[r] === i
      if (active) rectangle(c, x, y, width, 60.8, 12, '#222')
      else keySurface(c, image, x, y, width)
      if (key === 'shift' && d.upper) rectangle(c, x, y, width, 60.8, 12, null, '#222')
      const cx = x + width / 2, cy = y + 30.4
      if (key.length > 1 && picture(c, art + key + (active ? '-focus' : '') + '.png', cx-10.5, cy-10.5, 21, 21)) return
      const text = key === 'shift' ? '⇧' : key === 'erase' ? '⌫' : d.upper ? key.toUpperCase() : key
      centered(c, text, cx, cy, width, 19.5, active ? '#fff' : '#222')
    })
  })
  hints(c, t.hints)
}
