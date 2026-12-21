import { lcd, languages } from '../locale/catalog.js'
import {
  adjusters,
  effectName,
  effectIndex,
  lightModes,
  choices,
  entries,
  intervals,
  menuGeometry,
  pageTitle,
  rows,
  stack,
  zoneLabels,
} from './geometry.js'
import { clockDate, presets } from '../model.js'
import { bottomHint, focus, header, icons, label, panel, picture, rectangle, surface } from './vibe.js'
import { paintLanguage } from '../setup/index.js'

const names = ['watchface', 'album', null, 'tools', 'settings']
const menuArt = '/timesvibe/menu-frosted-stack/'
function drawStack(c, cursor, showHint) {
  picture(c, menuArt + 'background.png', 0, 0, 600, 1024)
  for (const row of stack(cursor)) {
    c.save()
    c.translate(menuGeometry.x, row.y)
    c.scale(row.scale, row.scale)
    for (const selected of [false, true]) {
      const weight = selected ? row.focus : 1 - row.focus
      if (weight <= 0) continue
      c.globalAlpha = weight * row.opacity
      const tone = selected ? 'selected' : 'unselected'
      if (!picture(c, menuArt + tone + '.png', -270, -120, 540, 240))
        rectangle(c, -225, -75, 450, 150, 75, selected ? '#ebc9ac' : '#cccccc')
      if (names[row.index])
        picture(c, menuArt + 'icons/' + tone + '/' + names[row.index] + '.png', -180, -36, 72, 72)
      else picture(c, icons + 'entry/40/brightness-primary.png', -174, -30, 60, 60)
    }
    c.globalAlpha = row.opacity
    const gray = Math.round(Math.min(1, row.d) * 51 + 26 * Math.max(0, row.d - 1))
    label(c, lcd(row.name), -75, 0, 255, 27, 'rgb(' + gray + ',' + gray + ',' + gray + ')', 500)
    c.restore()
  }
  if (showHint) bottomHint(c, lcd('确认'), lcd('返回'))
}

const glyphs = {
  night: 'moon',
  temperature: 'thermometer',
  slideshow: 'slideshow',
  wifi: 'wifi',
  dateTime: 'clock',
  language: 'language',
  specs: 'info',
  screenBrightness: 'brightness',
  baseLight: 'sun',
  baseMode: 'grid',
  baseEffect: 'repeat',
  baseBrightness: 'brightness',
  crop: 'photo',
  interval: 'repeat',
  stamp: 'clock',
  hour24: 'clock',
  dateFormat: 'calendar',
  autoTime: 'sync',
  date: 'calendar',
  time: 'clock',
  timeZone: 'language',
  pomodoro: 'timer',
  stopwatch: 'clock',
  countdown: 'hourglass',
  scoreboard: 'score',
  calendar: 'calendar',
}
function toggle(c, y, on, active) {
  rectangle(c, 477, y - 18, 68, 36, 18, active ? '#fff' : on ? '#222' : '#aaa')
  rectangle(c, on ? 512 : 480, y - 15, 30, 30, 15, active ? '#000' : '#fff')
}
function row(c, r, title, route, value, opts = {}) {
  const y = r.y + r.h / 2,
    active = r.active,
    ink = active ? '#fff' : '#000'
  if (r.heading) label(c, lcd(r.heading), 69, r.y - 22, 470, 18)
  if (r.panel) panel(c, 30, r.y, 540, r.h * r.panel)
  if (r.separator && !active) rectangle(c, 96, r.y, 448, 1, 0, '#00000020')
  if (active) focus(c, 30, r.y, 540, r.h)
  const icon = glyphs[route],
    variant = active ? 'focus' : 'primary'
  if (icon)
    picture(
      c,
      icons + (opts.tools ? 'entry' : 'action') + '/40/' + icon + '-' + variant + '.png',
      54,
      y - 15,
      30,
      30,
    )
  if (opts.tint) rectangle(c, 54, y - 12, 24, 24, 12, opts.tint)
  const x = icon || opts.tint ? 96 : 54
  label(c, lcd(title), x, y, (value ? 329 : 462) - x, 19.5, ink, active ? 600 : 500)
  if (typeof opts.on === 'boolean') toggle(c, y, opts.on, active)
  else {
    if (value)
      label(c, value, opts.readonly ? 544 : 510, y, opts.readonly ? 205 : 172, 19.5, ink, 500, 'right')
    if (!opts.readonly || opts.checked) {
      const name = opts.checked ? 'check' : 'chevron'
      picture(
        c,
        icons + 'action/32/' + name + '-' + (active ? 'focus' : opts.checked ? 'primary' : 'muted') + '.png',
        522,
        y - 12,
        24,
        24,
      )
    }
  }
}
const two = (n) => String(n).padStart(2, '0')
function status(s, route) {
  const d = clockDate(s)
  switch (route) {
    case 'nightStart':
    case 'nightEnd':
      return two(s[route]) + ':00'
    case 'nightLevel':
    case 'baseBrightness':
    case 'screenBrightness':
      return s[route] + '%'
    case 'date':
      return [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())].join('/')
    case 'time':
      return two(d.getHours()) + ':' + two(d.getMinutes())
    case 'dateFormat':
      return choices({ page: 'dateFormat' })[s.dateFormat]
    case 'wifi':
      return s.wifi || lcd('未连接')
    case 'timeZone':
      return zoneLabels[s.timeZone]
    case 'language':
      return languages[s.deviceLanguage]
    case 'interval':
      return s.interval ? s.interval + ' s' : lcd('已关闭')
    case 'crop':
      return lcd(s.crop === 'cover' ? '填满屏幕' : '完整显示')
    case 'screenColor':
      return lcd(choices({ page: 'screenColor' })[s.color])
    case 'baseEffect':
      return lcd(effectName(s))
    case 'baseMode':
      return lcd(lightModes[s.baseMode])
    default:
      return ''
  }
}
function duo(c) {
  const ramp = c.createLinearGradient(54, 0, 78, 0)
  ramp.addColorStop(0, '#11e1ff')
  ramp.addColorStop(1, '#ee68ff')
  return ramp
}
function picker(c, s) {
  const labels = choices(s),
    items = entries(s)
  const saved = {
    crop: +(s.crop === 'contain'),
    interval: intervals.indexOf(s.interval),
    timeZone: s.timeZone,
    dateFormat: s.dateFormat,
    screenColor: s.color,
    baseMode: s.baseMode,
    baseEffect: effectIndex(s),
  }[s.page]
  for (const r of rows(s)) {
    const i = r.index,
      route = items[i]?.[1]
    row(c, r, labels[i], route, status(s, route), {
      tools: s.cursor === 3,
      checked: saved === i,
      readonly: saved !== undefined,
      tint:
        route === 'screenColor'
          ? presets[s.color]
          : s.page === 'screenColor'
            ? presets[i]
            : s.page === 'baseEffect' && !s.baseMode
              ? i
                ? presets[i - 1]
                : duo(c)
              : null,
      on: ['nightOn', 'autoTime', 'hour24', 'stamp', 'baseLight'].includes(route) ? s[route] : undefined,
    })
  }
  if (s.page === 'group' && s.cursor === 4 && s.choice === 3)
    label(c, 'App   ·   ' + lcd(s.bound ? '已绑定' : '未绑定'), 300, 887, 490, 18, '#333', 500, 'center')
  if (s.cursor !== 3) bottomHint(c, lcd('确认'), lcd('返回'))
}
function slider(c, y, ratio, color = false) {
  focus(c, 30, y - 44, 540, 88)
  const x = 66 + 468 * ratio
  if (color) {
    const gradient = c.createLinearGradient(66, 0, 534, 0)
    for (const [stop, tint] of [
      [0, '#48CBEA'],
      [0.5, 'white'],
      [1, '#F3BD52'],
    ])
      gradient.addColorStop(stop, tint)
    rectangle(c, 66, y - 2.25, 468, 4.5, 2.25, gradient)
  } else {
    rectangle(c, 66, y - 2.25, 468, 4.5, 2, '#444')
    rectangle(c, 66, y - 2.25, x - 66, 4.5, 2, '#aaa')
  }
  rectangle(c, x - 9, y - 9, 18, 18, 9, '#ccc')
  rectangle(c, x - 6, y - 6, 12, 12, 6, '#000')
}
function adjust(c, s) {
  const hour = ['nightStart', 'nightEnd'].includes(s.page)
  const color = s.page === 'temperature'
  const value = color ? s.choice : s[s.page]
  label(
    c,
    lcd(
      color
        ? '较冷'
        : s.page === 'screenBrightness'
          ? '屏幕光'
          : s.page === 'baseBrightness'
            ? '底座 RGB 氛围灯'
            : pageTitle(s),
    ),
    66,
    128,
    215,
    18,
  )
  label(
    c,
    color ? lcd('较暖') : hour ? two(value) + ':00' : value + '%',
    534,
    128,
    230,
    18,
    '#000',
    500,
    'right',
  )
  slider(c, 195, value / (hour ? 23 : 100), color)
  bottomHint(c, lcd('确认'), lcd('返回'))
}
function editDate(c, s) {
  const width = 540 / s.fields.length
  panel(c, 30, 215, 540, 380)
  for (const [i, v] of s.fields.entries()) {
    const x = 30 + width * (i + 0.5)
    if (i === s.choice) focus(c, x - width / 2, 368, width, 76)
    const year = s.page === 'date' && i === 0
    const min = s.page === 'time' ? 0 : year ? 2000 : 1
    const max =
      s.page === 'time' ? (i === 0 ? 23 : 59) : [2099, 12, new Date(s.fields[0], s.fields[1], 0).getDate()][i]
    for (let d = -2; d <= 2; d++) {
      const n = v + d
      if (year && (n < min || n > max)) continue
      const current = ((n - min + max - min + 1) % (max - min + 1)) + min
      label(
        c,
        two(current),
        x,
        406 + 72 * d,
        width - 22,
        d ? 25 : 32,
        d ? '#666' : i === s.choice ? 'white' : 'black',
        500,
        'center',
      )
    }
  }
  panel(c, 30, 628, 540, 85)
  label(c, lcd('应用'), 300, 671, 460, 21, 'black', 600, 'center')
  bottomHint(c, lcd('确认'), lcd('返回'))
}
export function paintMenu(c, s, motion) {
  c.save()
  if (s.page === 'language') paintLanguage(c, s)
  else if (s.page === 'menu') drawStack(c, motion?.cursor ?? s.cursor, motion?.showHint ?? true)
  else {
    surface(c)
    header(c, lcd(pageTitle(s)))
    if (s.page === 'date' || s.page === 'time') editDate(c, s)
    else if (s.page === 'temperature' || adjusters.includes(s.page)) adjust(c, s)
    else if (s.page === 'specs') {
      const specs = [
        [lcd('设备规格'), 'TimesCube'],
        [lcd('显示屏'), '7″ IPS'],
        [lcd('逻辑画布'), '600 × 1024'],
        [lcd('存储空间'), '4 Gb'],
      ]
      specs.forEach(([name, val], i) =>
        row(
          c,
          { y: 115 + i * 70.4, h: 70.4, panel: i ? 0 : 4, separator: i > 0, active: i === s.choice },
          name,
          null,
          val,
          { readonly: true },
        ),
      )
      bottomHint(c, lcd('确认'), lcd('返回'))
    } else if (choices(s).length) picker(c, s)
  }
  c.restore()
}
