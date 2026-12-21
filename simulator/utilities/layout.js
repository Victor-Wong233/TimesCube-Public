import { calendarActions } from './calendar.js'
import { timerActions } from './timers.js'

export const hit = (r, x, y, w = r.w, h = r.h) => Math.abs(r.x - x) < w / 2 && Math.abs(r.y - y) < h / 2

export function visibleRecords(t) {
  const top =
    t.view === 'records'
      ? Math.max(0, Math.min(t.focus - 2, t.laps.length - 5))
      : Math.max(0, t.laps.length - 5)
  return t.laps.slice(top, top + 5).map((time, index) => ({
    index: index + top,
    x: 300,
    y: 689 + index * 54,
    time,
  }))
}

const box = (key, x, y, w, h = 64) => ({ key, x, y, w, h })
const gear = (key) => box(key, 543, 61, 80, 77)
const row = (keys, y) =>
  keys.map((key, i) => {
    const step = Math.min(350, 552 / keys.length)
    return box(key, 300 + step * (i - (keys.length - 1) / 2), y, step - 12)
  })
const list = (keys, top, pitch = 91) => keys.map((key, i) => box(key, 300, top + pitch * i, 516, pitch - 6))

// All targets follow the rendered 600 × 1024 screen, including its 3D UV taps.
export function controls(s, now) {
  const t = s.tool
  if (t.route === 'scoreboard') {
    if (t.view === 'resetScore') return row(['cancel', 'confirm'], 572)
    const panels = [box('A', 300, 390, 468, 230), box('B', 300, 835, 468, 230)]
    if (t.edit) {
      const y = panels[t.edit.index].y
      return ['minus', 'confirm', 'plus'].map((key, i) => box(key, 156 + 144 * i, y, 144, 230))
    }
    return [...panels, gear('reset')]
  }
  if (t.edit)
    return [
      box('minus', 300, 354, 480, 94),
      box('plus', 300, 542, 480, 94),
      ...row(['cancel', 'confirm'], 673),
    ]
  if (t.route === 'calendar') {
    const keys = calendarActions(s, now)
    switch (t.view) {
      // Calendar fills the body. Open its actions from a date or month title.
      case 'main':
        return [box('sources', 300, 64, 408, 73)]
      case 'agenda':
        return [
          ...list(keys.slice(0, -5), 283, 90),
          ...row(['previous', 'today', 'next'], 538),
          ...row(['sources', 'back'], 634),
        ]
      case 'sources':
        return list(keys, 228)
      case 'account':
        return list(keys, 405)
      default:
        return row(keys, 614)
    }
  }
  if (t.view === 'records') return [box('back', 57, 61, 76, 76)]
  const keys = timerActions(t)
  if (t.view === 'settings') return list(keys, 170)
  if (t.route === 'stopwatch')
    return keys.map((key) => {
      if (key === 'records') return box(key, 300, 797, 540, 288)
      return box(key, ['reset', 'lap'].includes(key) ? 162 : 438, 602, 264)
    })
  if (t.route === 'countdown') return keys.map((key, i) => (i ? gear(key) : box(key, 300, 658, 336)))
  return keys.map((key, i) => {
    if (key === 'settings' || key === 'reset') return gear(key)
    return box(key, 300, 870 + i * 72, 336)
  })
}
