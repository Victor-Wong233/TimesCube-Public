import { asset, font, header, surface } from '../menu/vibe.js'
import { controls, visibleRecords } from './layout.js'
import { duration, elapsed, settle, timeText } from './timers.js'
import { monthDays, sampleEvents, source } from './calendar.js'
import { translator } from './words.js'

// TimesVibe 7584b152. The 800 × 1280 page maps to 600 × 1024 with
// independent position scales. Typography and square marks use the short axis.
const muted = '#414141'
const gray = '#757575'
const ink = '#000'
const digits = '"TimesVibe Chick Digits", '
const materials = {
  list: [800, 864, 48, 32, 704, 768],
  group: [752, 992, 24, 24, 704, 944],
}
function picture(c, path, x, y, w, h) {
  const img = asset('/timesvibe/' + path)
  if (!img) return false
  c.drawImage(img, x, y, w, h)
  return true
}

function box(c, x, y, w, h, r, fill, stroke, line = 3) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.lineWidth = line
    c.strokeStyle = stroke
    c.stroke()
  }
}

function panel(c, kind, y, height) {
  const [w, h, px, py, bw, bh] = materials[kind]
  const scaleX = 540 / bw,
    scaleY = height / bh
  const img = asset('/timesvibe/global-glass/visible/' + kind + '-panel.png')
  if (!img) return box(c, 30, y, 540, height, 24, '#cccccc', '#ededed', 1)
  // Keep corners and edge shadows at their original radius on shorter panels.
  const cuts = [0, py + 48, py + bh - 48, h]
  const cap = Math.min(scaleX, scaleY)
  const out = [y - py * cap, y + 48 * cap, y + height - 48 * cap, y + height + (h - py - bh) * cap]
  for (let i = 0; i < 3; i++)
    c.drawImage(
      img,
      0,
      cuts[i],
      w,
      cuts[i + 1] - cuts[i],
      30 - px * scaleX,
      out[i],
      w * scaleX,
      out[i + 1] - out[i],
    )
}

function text(c, value, x, y, size = 19.5, width = 508, color = ink, weight = 500, align = 'center') {
  c.textAlign = align
  c.textBaseline = 'middle'
  c.font = weight + ' ' + size + 'px ' + font
  c.fillStyle = color
  c.fillText(String(value), x, y, width)
}

function utilityDigits(c, value, y) {
  const widths = [...value].map((ch) => (/[0-9]/.test(ch) ? 74.4 : 38.4))
  let x = 300 - widths.reduce((a, b) => a + b) / 2
  c.font = '400 120px ' + digits + font
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.fillStyle = ink
  for (let i = 0; i < value.length; i++) {
    c.fillText(value[i], x + widths[i] / 2, y, widths[i])
    x += widths[i]
  }
}

function settings(c, selected) {
  if (!picture(c, 'global-glass/revision/header-circle.png', 501, 21, 84, 96))
    box(c, 516, 34, 54, 54, 27, '#dedede')
  if (!picture(c, 'operation-icons/action/40/settings-secondary.png', 528, 46, 30, 30))
    text(c, '⚙', 543, 61, 26, 50, muted)
  if (selected) box(c, 516, 34, 54, 54, 27, null, gray)
}

function quiet(c, r, label, selected, disabled = false) {
  const { x, y, w, h } = r
  box(
    c,
    x - w / 2,
    y - h / 2,
    w,
    h,
    h / 2,
    disabled ? '#c8c8c8' : null,
    selected ? gray : '#cccccc',
    selected ? 3 : 1,
  )
  text(c, label, x, y + 1, 19.5, w - 24, disabled ? gray : ink)
}

function stopwatch(c, t, now, tr, zh, buttons) {
  const stopped = t.paused || t.done
  const pose = t.running ? 'running' : stopped ? 'paused' : 'ready'
  // The approved relay loop spans source frames 177–223 over 1966.667 ms,
  // with 16 frames per texture. Advance by elapsed time, independent of tick.
  const frame = 177 + Math.floor(((elapsed(t, now) % 1966.667) * 47) / 1966.667)
  const motion = t.running && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const sprite = motion && asset('/timesvibe/stopwatch-frames/page-0' + Math.floor(frame / 16) + '.png')
  if (sprite)
    c.drawImage(sprite, (frame % 4) * 384, (Math.floor(frame / 4) % 4) * 384, 384, 384, 172.5, 121, 255, 255)
  else picture(c, 'stopwatch-frames/' + pose + '-static.png', 172.5, 121, 255, 255)
  utilityDigits(c, timeText(elapsed(t, now), true), 466)
  const keys = buttons.map((b) => b.key)
  const focus = t.view === 'records' ? 'records' : keys[t.focus]
  const left = stopped ? 'reset' : 'lap'
  const right = t.running ? 'pause' : stopped ? 'resume' : 'start'
  const label = (key) => (zh && key === 'reset' ? '复位' : zh && key === 'pause' ? '停止' : tr(key))
  quiet(c, { x: 162, y: 602, w: 264, h: 64 }, label(left), focus === left, !keys.includes(left))
  quiet(c, { x: 438, y: 602, w: 264, h: 64 }, label(right), focus === right, !keys.includes(right))
  panel(c, 'list', 653, 288)
  if (focus === 'records') box(c, 30, 653, 540, 288, 24, null, gray)
  if (!t.laps.length) text(c, tr('lapsEmpty'), 300, 689, 15, 487, muted, 400)
  for (const row of visibleRecords(t)) {
    const selected = t.view === 'records' && row.index === t.focus
    if (selected) box(c, 43, row.y - 24, 514, 48, 22, '#222')
    const fg = selected ? '#fff' : ink
    text(c, tr('lap') + ' ' + (row.index + 1), 57, row.y, 19.5, 218, fg, 500, 'left')
    text(c, timeText(row.time, true), 543, row.y, 19.5, 244, fg, 500, 'right')
  }
}

function timer(c, t, now, tr, zh, buttons) {
  const pom = t.route === 'pomodoro'
  const status =
    t.view === 'aborted' ? 'aborted' : t.done ? 'done' : t.paused ? 'paused' : t.running ? 'running' : 'ready'
  const time = timeText(duration(t) - elapsed(t, now))
  if (!pom) {
    picture(c, 'utility/puppy.svg', 111, 96, 378, 284)
    utilityDigits(c, time, 466)
    text(c, tr(status), 300, 582, 16.5, 500, ink, 400)
  } else {
    text(c, tr('task'), 300, 130)
    picture(c, 'utility/chick.svg', 180, 213, 240, 240)
    utilityDigits(c, time, 556)
    const count = t.plan.cycles || 1
    const steps = t.plan.cycles ? count * 2 : 1
    const current = (t.round - 1) * 2 + +(t.phase !== 'work')
    for (let i = 0; i < steps; i++) {
      const name = i % 2 ? (i === steps - 1 ? 'long-rest' : 'short-rest') : 'tomato'
      const x = 300 + (i - (steps - 1) / 2) * 66
      if (i === current && !t.done) box(c, x - 30, 659, 60, 58, 29, '#00000029')
      c.save()
      c.globalAlpha = i === current && !t.done ? 1 : i < current || t.done ? 0.75 : 0.4
      picture(c, 'pomodoro-mono/icons/' + name + '.svg', x - 21, 667, 42, 42)
      c.restore()
    }
    const line = zh && status === 'ready' ? '小鸡准备好了，一起专注吧' : tr(status)
    text(c, line, 300, 748, 16.5, 508, ink, 400)
    const complete = t.done || t.phase !== 'work' ? t.round : t.round - 1
    text(c, tr(t.phase) + ' · ' + complete + ' / ' + count, 300, 790, 15, 492, ink, 400)
  }
  buttons.forEach((r, i) => {
    if (r.x === 543) settings(c, i === t.focus)
    else {
      const label = pom && r.key === 'start' ? tr('start') + ' · ' + tr('work') : tr(r.key)
      quiet(c, r, label, i === t.focus)
    }
  })
}

function score(c, t) {
  const prefix = 'scoreboard/'
  for (let i = 0; i < 2; i++) {
    const y = i ? 835 : 390
    const color = i ? '#2467d0' : '#c8323e'
    const focus = t.focus === i && t.view === 'main'
    picture(c, 'utility/' + (i ? 'blue' : 'red') + '.svg', 240, y - 283, 120, 150)
    if (!picture(c, prefix + 'panel-' + i + '.png', 54, y - 128, 492, 256))
      box(c, 66, y - 115, 468, 230, 53, i ? '#c4c7cf' : '#cec2c4')
    if (focus && !picture(c, prefix + 'outline-' + (t.edit ? i : 'focus') + '.png', 54, y - 128, 492, 256))
      box(c, 66, y - 115, 468, 230, 53, null, t.edit ? color : gray, 6)
    for (const [n, ch] of [...String(t.scores[i]).padStart(3, '0')].entries()) {
      const x = 156 + n * 144
      picture(c, prefix + 'digit-' + i + '.png', x - 78, y - 102, 156, 205)
      c.fillStyle = color
      c.font = '400 192px ' + digits + font
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      const m = c.measureText(ch)
      const dx = (m?.actualBoundingBoxLeft - m?.actualBoundingBoxRight) / 2 || 0
      c.fillText(ch, x + dx, y - 5, 132)
      picture(c, prefix + 'digit-details.png', x - 66, y - 90, 132, 180)
    }
  }
  settings(c, !t.edit && t.focus === 2)
}

function month(c, s, lang, now, tr) {
  panel(c, 'group', 115, 877)
  const day = new Intl.DateTimeFormat(lang, { weekday: 'short' })
  for (let i = 0; i < 7; i++)
    text(c, day.format(new Date(2023, 0, i + 1)), 300 + (i - 3) * 71, 153, 16.5, 62, muted, 400)
  c.fillStyle = '#b4b4b4'
  c.fillRect(66, 174, 468, 1.5)
  for (let i = 1; i < 7; i++) c.fillRect(300 + (i - 3.5) * 70.3 - 1, 187, 2, 766)
  for (let i = 1; i < 6; i++) c.fillRect(66, 173 + i * 132, 468, 2)
  for (const { date, x, y, today, selected } of monthDays(s, now)) {
    if (selected) box(c, x - 34, y - 65, 68, 130, 0, null, ink, 2.5)
    if (today) box(c, x - 16.5, y - 58, 33, 33, 17, ink)
    text(c, date.getDate(), x, y - 41.5, 19.5, 61, today ? '#fff' : ink)
    if (today && source(s) !== 'local') {
      const event = sampleEvents({ ...s, tool: { ...s.tool, date } }, now)[0]
      if (event) {
        text(c, tr(event[1]), x, y - 8, 15, 59)
        text(c, event[0].slice(0, 5), x, y + 14, 15, 59)
        text(c, '+1', x, y + 37, 15, 59)
      }
    }
  }
}

function minutes(value, field, tr, lang) {
  if (field === 'cycles') return value ? '× ' + value : tr('focusOnly')
  return new Intl.NumberFormat(lang, { style: 'unit', unit: 'minute', unitDisplay: 'short' }).format(value)
}

function subpage(c, s, now, tr, lang, buttons) {
  const t = s.tool
  if (t.edit) {
    const { field, value } = t.edit
    text(c, tr(t.route === 'countdown' ? 'duration' : field), 300, 237, 21)
    for (const dir of [-1, 0, 1]) {
      const v = field === 'cycles' ? (value + dir + 5) % 5 : value + dir
      if (field !== 'cycles' && (v < 1 || v > 120)) continue
      if (!dir) box(c, 60, 406, 480, 84, 42, '#d6d6d6', gray, 2)
      text(c, minutes(v, field, tr, lang), 300, 448 + dir * 94, dir ? 22.5 : 30, 460, dir ? muted : ink)
    }
    for (const r of buttons.slice(2)) quiet(c, r, tr(r.key), r.key === 'confirm')
    return
  }
  if (t.view === 'resetScore') {
    text(c, tr('reset') + ' ?', 300, 418, 26)
    text(c, t.scores.join('  :  '), 300, 478, 32)
  }
  if (t.route === 'calendar') {
    if (t.view === 'agenda' || t.view === 'detail') {
      const src = source(s)
      const label = tr(src) + (src === 'local' ? '' : ' · ' + tr(s.wifi ? 'demo' : 'cached'))
      text(c, label, 300, 162, 17, 506, muted)
      if (t.view === 'detail') {
        text(c, tr(t.event[1]), 300, 362, 28)
        text(c, t.event[0], 300, 425, 24)
      } else if (!sampleEvents(s, now).length) text(c, tr('empty'), 300, 316, 23)
    } else if (t.view === 'sources') text(c, tr('demo'), 300, 146, 16, 508, muted)
    else {
      text(c, tr(t.provider) + ' · ' + tr('demo'), 300, 213, 19.5)
      const key = t.view === 'account' ? 'linked' : t.view === 'revoke' ? 'unlink' : t.view
      text(c, tr(key) + (key === 'unlink' ? ' ?' : ''), 300, t.view === 'account' ? 265 : 406, 24)
    }
  }
  const list = t.view === 'settings' || t.view === 'sources' || t.view === 'account'
  if (list) panel(c, 'list', buttons[0].y - 54, 108 + (buttons.length - 1) * 91)
  buttons.forEach((r, i) => {
    const { x, y, key } = r
    const label = key === 'back' && t.view === 'linked' ? tr('done') : tr(key)
    if (list || key.startsWith('event')) {
      if (i === t.focus) box(c, 42, y - 41, 516, 82, 28, null, gray, 3)
      const event = key.startsWith('event') ? sampleEvents(s, now)[i] : null
      text(c, event ? tr(event[1]) : label, 65, y, 19.5, 260, ink, 500, 'left')
      let detail = ''
      if (event) detail = event[0]
      else if (t.view === 'settings' && key !== 'back') detail = minutes(t.plan[key], key, tr, lang)
      else if (t.view === 'sources' && key !== 'back')
        detail = (s[key] ? tr('linked') : '') + (source(s) === key ? '  ✓' : '')
      if (detail) text(c, detail, 532, y, 19.5, 196, muted, 400, 'right')
    } else quiet(c, r, label, t.focus === i)
  })
}

export function paintTool(c, s, now = Date.now()) {
  const t = s.tool
  const lang = s.deviceLanguage ?? 'zh-Hans'
  const tr = translator(lang),
    zh = lang === 'zh-Hans'
  if (t.running) settle(t, now)
  const main = t.view === 'main'
  const calendarGrid = t.route === 'calendar' && main
  let title = tr(['records', 'settings', 'sources'].includes(t.view) ? t.view : t.route)
  if (zh && t.route === 'pomodoro' && t.view !== 'settings') title = '番茄时钟'
  if (t.route === 'stopwatch') title = zh ? '计时器' : tr('stopwatch')
  if (calendarGrid || t.view === 'agenda' || t.view === 'detail') {
    const options = calendarGrid ? { year: 'numeric', month: 'long' } : { dateStyle: 'full' }
    title = new Intl.DateTimeFormat(lang, { ...options, calendar: 'gregory' }).format(t.date)
  }
  c.save()
  c.letterSpacing = '0px'
  surface(c)
  header(c, title)
  const buttons = controls(s, now)
  if (calendarGrid) month(c, s, lang, now, tr)
  else if (t.route === 'scoreboard' && main) score(c, t)
  else if (t.route === 'stopwatch') stopwatch(c, t, now, tr, zh, buttons)
  else if (['pomodoro', 'countdown'].includes(t.route) && !t.edit && t.view !== 'settings')
    timer(c, t, now, tr, zh, buttons)
  else subpage(c, s, now, tr, lang, buttons)
  if (!calendarGrid && t.route !== 'scoreboard' && !buttons.some((r) => r.y > 900))
    text(
      c,
      zh ? '旋转选择 · 按压进入 · ↩ 返回' : tr('hint') + ' · ↩ ' + tr('back'),
      300,
      979,
      15,
      528,
      muted,
      400,
    )
  c.restore()
}
