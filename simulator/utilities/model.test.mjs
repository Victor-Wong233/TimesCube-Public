import test from 'node:test'
import assert from 'node:assert/strict'
import { languages } from '../locale/catalog.js'
import { startTool, leaveTool, toolInput, toolTap, toolAlert, paintTool } from './index.js'
import { monthDays, sampleEvents, source } from './calendar.js'
import { controls } from './layout.js'
import { duration, elapsed, timeText, settle } from './timers.js'
import { words } from './words.js'

const at = new Date(2028, 1, 28, 11).getTime()
const minute = 60000
function open(route, state = {}) {
  const s = { choice: 4, ...state }
  startTool(s, route, at)
  return s
}
function play(s, ...events) {
  for (const event of events) {
    if (typeof event === 'number') toolInput(s, 'turn', event, at)
    else if (typeof event === 'string') toolInput(s, event, 1, at)
    else toolTap(s, event[0], event[1], at)
  }
}
function tap(s, key, offset = 0) {
  const target = controls(s, at + offset).find((b) => b.key === key)
  assert.ok(target, key + ' must be visible')
  toolTap(s, target.x, target.y, at + offset)
}

test('Pomodoro performs anchored phases, skips breaks, and never runs on another screen', () => {
  const s = open('pomodoro')
  const t = s.tool
  play(s, 1, 'enter', 'enter', -24, 'enter', 1, 'enter', -4, 'enter', 2, 'enter', 2, 'enter')
  assert.deepEqual(t.plan, { work: 1, short: 1, long: 15, cycles: 2 })
  play(s, 'back', -1, 'enter')
  assert.equal(t.running, true)
  assert.equal(settle(t, at + 61000), true)
  assert.equal(t.phase, 'short')
  assert.equal(elapsed(t, at + 61000), 1000)
  tap(s, 'skip', 62000)
  assert.equal(t.phase, 'work')
  assert.equal(t.round, 2)
  toolInput(s, 'back', 1, at + 122000)
  assert.equal(t.done, true, 'a return at the last work deadline counts as completion')
  assert.equal(t.view, 'main')
  tap(s, 'start', 123000)
  toolInput(s, 'back', 1, at + 129000)
  assert.equal(t.view, 'aborted')
  assert.equal(t.elapsed, 6000)
  toolInput(s, 'back')
  assert.equal(s.page, 'group')
  assert.equal(s.choice, 4)
  startTool(s, 'pomodoro')
  assert.equal(s.tool.plan.cycles, 2)
  assert.equal(s.tool.running, false)
  assert.equal(s.tool.elapsed, 0)
})

test('Pomodoro catches up after delayed rendering; focus-only preset removes breaks', () => {
  const s = open('pomodoro')
  const t = s.tool
  play(s, 'enter')
  settle(t, at + 129 * minute)
  assert.equal(t.round, 4)
  assert.equal(t.phase, 'long')
  assert.equal(elapsed(t, at + 129 * minute), 14 * minute)
  settle(t, at + 130 * minute)
  assert.equal(t.done, true)
  for (const key of ['settings', 'cycles', 'plus', 'confirm', 'back', 'start']) tap(s, key)
  assert.equal(t.plan.cycles, 0)
  toolInput(s, 'enter', 1, at + 25 * minute)
  assert.equal(t.done, true, 'a late press does not restart an expired timer')
})

test('Stopwatch laps, pause, resume, background continuity, 100 record limit and time ceiling', () => {
  const s = open('stopwatch')
  play(s, 'enter')
  tap(s, 'lap', 872)
  tap(s, 'pause', 1099)
  tap(s, 'records', 2010)
  assert.equal(s.tool.laps[0], 872)
  assert.equal(s.tool.view, 'records')
  play(s, 'back')
  tap(s, 'resume', 2100)
  for (let i = 1; i < 100; i++) tap(s, 'lap', 2100 + i * 10)
  assert.equal(s.tool.laps.length, 100)
  assert.deepEqual(
    controls(s, at + 4000).map((b) => b.key),
    ['pause', 'records'],
  )
  leaveTool(s)
  startTool(s, 'stopwatch', at + 4150)
  assert.equal(elapsed(s.tool, at + 4150), 3149)
  settle(s.tool, at + 360000000 + 2100)
  assert.equal(timeText(s.tool.elapsed, true), '99:59:59')
  assert.equal(timeText(3599999, true), '59:59.99')
  assert.equal(timeText(3600000, true), '01:00:00')
  assert.equal(s.tool.running, false)
  tap(s, 'reset')
  assert.equal(s.tool.elapsed, 0)
  assert.deepEqual(s.tool.laps, [])
})

test('Countdown draft cancellation, bounds, pausing and one background alert even after screen off', () => {
  const s = open('countdown')
  play(s, 1, 'enter', 500)
  assert.equal(s.tool.edit.value, 120)
  play(s, 'back')
  assert.equal(duration(s.tool), 5 * minute)
  play(s, 'enter', -500, 'enter')
  assert.equal(duration(s.tool), minute)
  play(s, 'enter')
  tap(s, 'pause', 20000)
  tap(s, 'resume', 30000)
  leaveTool(s)
  startTool(s, 'scoreboard', at + 31000)
  assert.equal(toolAlert(s, at + 69999), false)
  assert.equal(toolAlert(s, at + 92000), true)
  assert.equal(toolAlert(s, at + 120000), false)
  assert.equal(s.tool.route, 'scoreboard')
  startTool(s, 'countdown', at + 120000)
  assert.equal(s.tool.done, true)
  tap(s, 'start', 120000)
  assert.equal(toolAlert(s, at + 180000), false)
  toolInput(s, 'enter', 1, at + 180000)
  assert.equal(s.tool.done, true)
  assert.equal(timeText(1), '00:01')
  tap(s, 'reset')
  assert.equal(s.tool.done, false)
})

test('Scores save instantly, clamp to range and reset only after explicit approval', () => {
  const s = open('scoreboard')
  play(s, 'enter', 12, -3, 'back', 1, 'enter', 1024, 'enter')
  assert.deepEqual(s.scores, [9, 999])
  tap(s, 'reset')
  play(s, 'enter')
  assert.deepEqual(s.scores, [9, 999])
  tap(s, 'reset')
  tap(s, 'confirm')
  assert.deepEqual(s.scores, [0, 0])
  tap(s, 'B')
  tap(s, 'minus')
  assert.equal(s.tool.change, 0)
  tap(s, 'plus')
  play(s, 'back', 'back')
  assert.deepEqual(s.scores, [0, 1])
  assert.equal(s.page, 'group')
})

test('Calendar follows preview time, leap days and month boundaries, allows touch and dial navigation', () => {
  const s = open('calendar', { timeOffset: 86400000 })
  const days = monthDays(s, at)
  assert.equal(days.length, 42)
  assert.equal(days[0].date.getDay(), 0)
  assert.equal(days.find((d) => d.today).date.getDate(), 29)
  play(s, 1, 'enter')
  assert.equal(s.tool.date.getDate(), 1)
  assert.equal(s.tool.date.getMonth(), 2)
  assert.deepEqual(sampleEvents(s, at), [])
  tap(s, 'previous')
  assert.equal(s.tool.date.getMonth(), 1)
  play(s, 'enter')
  tap(s, 'today')
  const cell = monthDays(s, at).find((d) => d.today)
  play(s, [cell.x, cell.y])
  assert.equal(s.tool.view, 'agenda')
  play(s, [57, 61], [57, 61])
  assert.equal(s.page, 'group')
})

test('Calendar enforces network and binding, handles cancelled grants, source changes, details and revocation', () => {
  const s = open('calendar')
  play(s, 'enter', 3, 'enter', 1, 'enter')
  assert.equal(s.tool.view, 'offline')
  s.wifi = 'Lab'
  play(s, 'back', 'enter')
  assert.equal(s.tool.view, 'unbound')
  s.bound = true
  play(s, 'back', 'enter', 'enter')
  assert.equal(source(s), 'local')
  play(s, 'enter', 1, 'enter', 'enter')
  assert.equal(source(s), 'google')
  assert.equal(sampleEvents(s, at).length, 2)
  play(s, 'enter', 'enter')
  assert.equal(s.tool.view, 'detail')
  play(s, 'back', 'back')
  for (const key of ['sources', 'microsoft', 'allow', 'back']) tap(s, key)
  assert.equal(source(s), 'microsoft')
  assert.equal(s.google, true)
  s.wifi = ''
  assert.equal(sampleEvents(s, at)[1][1], 'work')
  for (const key of ['sources', 'microsoft', 'unlink', 'cancel']) tap(s, key)
  assert.equal(s.microsoft, true)
  tap(s, 'unlink')
  tap(s, 'confirm')
  assert.equal(source(s), 'local')
  assert.equal(s.microsoft, false)
  assert.equal(s.google, true)
  assert.deepEqual(sampleEvents(s, at), [])
})

test('All utility messages have 19 language columns and all views draw without undefined labels', () => {
  for (const row of Object.values(words)) {
    assert.equal(row.split('|').length, Object.keys(languages).length)
    assert.ok(row.split('|').every((item) => item.trim()))
  }
  const context = new Proxy(
    {
      measureText: () => ({ width: 80, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 80 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      fillText(value) {
        assert.doesNotMatch(value, /undefined|NaN|\[object/)
      },
    },
    { get: (target, key) => target[key] ?? (() => {}) },
  )
  for (const deviceLanguage of Object.keys(languages)) {
    for (const route of ['pomodoro', 'stopwatch', 'countdown', 'scoreboard', 'calendar']) {
      const s = open(route, { deviceLanguage })
      paintTool(context, s, at)
      play(s, 'enter')
      paintTool(context, s, at + 1200)
      if (route === 'pomodoro') {
        play(s, 'enter', 1, 'enter', 1, 'enter')
        paintTool(context, s, at)
      }
    }
  }
})
