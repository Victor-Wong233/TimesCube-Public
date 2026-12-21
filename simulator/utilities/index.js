import { duration, elapsed, newTimer, resetTimer, settle, timerAction } from './timers.js'
import { calendarAction, calendarBack, monthDays, today } from './calendar.js'
import { controls, hit, visibleRecords } from './layout.js'

export { paintTool } from './paint.js'

const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const cycle = (i, n) => ((i % n) + n) % n

// Active sessions are transient. Keep only background-capable timers across
// navigation. The Pomodoro retains its plan, never its unfinished session.
export function startTool(s, route, now = Date.now()) {
  let t = { route, focus: 0, view: 'main' }
  if (route === 'scoreboard') {
    t.scores = s.scores ??= [0, 0]
  } else if (route === 'calendar') {
    t.date = today(s, now)
  } else {
    t = s.timers?.[route] ?? newTimer(route)
    if (route === 'pomodoro' && s.tomatoPlan) t.plan = s.tomatoPlan
    settle(t, now)
    t.focus = 0
    t.view = 'main'
    delete t.edit
  }
  s.page = 'tool'
  s.tool = t
}

export function leaveTool(s) {
  const t = s.tool
  if (!t) return
  if (t.route === 'pomodoro') s.tomatoPlan = t.plan
  else if (t.route === 'stopwatch' || t.route === 'countdown') {
    s.timers ??= {}
    s.timers[t.route] = t
  }
  delete s.tool
  s.page = 'group'
}

// Called once per second when lit. Don't interrupt another interaction or
// repeat a foreground completion. While asleep the deadline is still valid.
export function toolAlert(s, now = Date.now()) {
  if (s.page === 'tool' && s.tool?.route === 'countdown') return false
  const t = s.timers?.countdown
  return !!t?.running && settle(t, now)
}

function back(s, now) {
  const t = s.tool
  if (t.edit) {
    delete t.edit
  } else if (t.route === 'calendar') {
    if (!calendarBack(s, now)) leaveTool(s)
  } else if (t.view === 'records' || t.view === 'settings') {
    t.view = 'main'
    t.focus =
      t.route === 'stopwatch'
        ? Math.max(
            0,
            controls(s, now).findIndex((r) => r.key === 'records'),
          )
        : 1
  } else if (t.view === 'resetScore') {
    t.view = 'main'
    t.focus = 2
  } else if (t.route === 'pomodoro' && (t.running || t.paused)) {
    // The final focus interval is already complete during the optional rest.
    const achieved = t.phase === 'long'
    t.elapsed = achieved ? duration(t) : elapsed(t, now)
    t.running = t.paused = false
    t.done = achieved
    t.view = achieved ? 'main' : 'aborted'
    t.focus = 0
  } else leaveTool(s)
}

function step(t, delta) {
  if (t.route === 'scoreboard') {
    const i = t.edit.index
    const before = t.scores[i]
    t.scores[i] = clamp(before + delta, 0, 999)
    t.change = t.scores[i] - before
  } else if (t.edit.field === 'cycles') {
    t.edit.value = cycle(t.edit.value - delta, 5)
  } else {
    t.edit.value = clamp(t.edit.value + delta, 1, 120)
  }
}

function perform(s, key, now) {
  const t = s.tool
  if (key === 'back' || key === 'cancel') return back(s, now)
  if (t.edit) {
    if (key === 'minus' || key === 'plus') {
      const delta = key === 'plus' ? 1 : -1
      return step(t, t.edit.field === 'cycles' ? -delta : delta)
    }
    if (t.route !== 'scoreboard') {
      t.plan[t.edit.field] = t.edit.value
      if (t.done) {
        const focus = t.focus
        resetTimer(t)
        t.view = 'settings'
        t.focus = focus
      }
      if (t.route === 'countdown') t.focus = 0
    }
    delete t.edit
  } else if (t.route === 'calendar') {
    calendarAction(s, key, now)
  } else if (t.route === 'scoreboard') {
    if (key === 'reset') {
      t.view = 'resetScore'
      t.focus = 0
    } else if (key === 'confirm') {
      t.scores.fill(0)
      t.view = 'main'
      t.focus = 0
    } else {
      t.change = 0
      t.edit = { index: key === 'A' ? 0 : 1 }
    }
  } else if (['work', 'short', 'long', 'cycles', 'duration'].includes(key)) {
    const field = key === 'duration' ? 'work' : key
    t.edit = { field, value: t.plan[field] }
  } else {
    timerAction(t, key, now)
  }
}

export function toolInput(s, action, delta = 1, now = Date.now()) {
  const t = s.tool
  if (!t) return
  const advanced = t.running && settle(t, now)
  if (action === 'back') return back(s, now)
  if (advanced || !['turn', 'enter'].includes(action)) return
  if (t.route === 'calendar' && t.view === 'main') {
    if (action === 'turn') t.date.setDate(t.date.getDate() + delta)
    else {
      t.view = 'agenda'
      t.focus = 0
    }
  } else if (t.view === 'records') {
    if (action === 'turn') t.focus = clamp(t.focus + delta, 0, t.laps.length - 1)
    else back(s, now)
  } else if (t.edit) {
    if (action === 'turn') step(t, delta)
    else perform(s, 'confirm', now)
  } else {
    const buttons = controls(s, now)
    if (action === 'turn') t.focus = cycle(t.focus + delta, buttons.length)
    else perform(s, buttons[t.focus]?.key ?? 'back', now)
  }
}

export function toolTap(s, x, y, now = Date.now()) {
  const t = s.tool
  if (x >= 0 && x < 100 && y >= 0 && y < 102) return toolInput(s, 'back', 1, now)
  if (!t || (t.running && settle(t, now))) return
  if (t.route === 'calendar' && t.view === 'main') {
    const cell = monthDays(s, now).find((day) => hit(day, x, y, 70.3, 132))
    if (cell) {
      t.date = cell.date
      return toolInput(s, 'enter', 1, now)
    }
  }
  if (t.view === 'records') {
    const item = visibleRecords(t).find((row) => hit(row, x, y, 500, 54))
    if (item) {
      t.focus = item.index
      return
    }
  }
  const buttons = controls(s, now)
  const index = buttons.findIndex((button) => hit(button, x, y))
  if (index < 0) return
  if (!t.edit) t.focus = index
  perform(s, buttons[index].key, now)
}
