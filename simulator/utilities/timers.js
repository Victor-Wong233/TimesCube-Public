// Match the TimesVibe stopwatch limits. Session time is always real elapsed
// time, independent of the date / time zone preview set on the device.
export const lapLimit = 100
const maxTime = 359999000
const minute = 60000
const two = (n) => String(n).padStart(2, '0')

export function timeText(value, stopwatch = false) {
  const seconds = stopwatch ? Math.floor(value / 1000) : Math.ceil(value / 1000)
  const mmss = two(Math.floor(seconds / 60) % 60) + ':' + two(seconds % 60)
  if (seconds >= 3600) return two(Math.floor(seconds / 3600)) + ':' + mmss
  return stopwatch ? mmss + '.' + two(Math.floor(value / 10) % 100) : mmss
}

export function newTimer(route) {
  return {
    route,
    plan: { work: route === 'countdown' ? 5 : 25, short: 5, long: 15, cycles: 4 },
    ...initial(),
  }
}

function initial() {
  return {
    phase: 'work',
    round: 1,
    elapsed: 0,
    running: false,
    started: 0,
    paused: false,
    done: false,
    laps: [],
    view: 'main',
    focus: 0,
  }
}

export function duration(t) {
  return t.route === 'stopwatch' ? maxTime : t.plan[t.phase] * minute
}

export function elapsed(t, now) {
  return t.elapsed + (t.running ? Math.max(0, now - t.started) : 0)
}

function finish(t) {
  t.elapsed = duration(t)
  t.done = true
  t.paused = t.running = false
  t.focus = 0
}

function advance(t, start) {
  const cycles = t.plan.cycles // zero is the focus-only preset
  if (t.route !== 'pomodoro' || !cycles || t.phase === 'long') {
    finish(t)
    return
  }
  if (t.phase === 'work') {
    t.phase = t.round === cycles ? 'long' : 'short'
  } else {
    t.round++
    t.phase = 'work'
  }
  t.focus = 0
  t.started = start
  t.elapsed = 0
  t.paused = false
  t.running = true
}

// Settle deadlines before actions, including when a hidden browser resumed late.
// Use each original deadline, not the timestamp of the repaint.
export function settle(t, now) {
  let advanced = false
  while (t.running && elapsed(t, now) >= duration(t)) {
    advance(t, t.started + duration(t) - t.elapsed)
    advanced = true
  }
  return advanced
}

export function resetTimer(t) {
  Object.assign(t, initial())
}

export function timerAction(t, key, now) {
  switch (key) {
    case 'start':
    case 'resume':
      if (t.done) resetTimer(t)
      t.started = now
      t.running = true
      t.paused = false
      t.focus = 0
      break
    case 'pause':
      t.elapsed = elapsed(t, now)
      t.running = false
      t.paused = true
      t.focus = 0
      break
    case 'skip':
      advance(t, now)
      break
    case 'lap':
      if (t.laps.length < lapLimit) t.laps.push(elapsed(t, now))
      if (t.laps.length === lapLimit) t.focus = 0
      break
    case 'records':
      t.view = 'records'
      t.focus = t.laps.length - 1
      break
    case 'settings':
      t.view = 'settings'
      t.focus = 0
      break
    case 'reset':
      resetTimer(t)
      break
  }
}

export function timerActions(t) {
  if (t.view === 'aborted') return ['back']
  if (t.view === 'settings') return ['work', 'short', 'long', 'cycles', 'back']
  if (t.route === 'stopwatch' && t.done) return t.laps.length ? ['reset', 'records'] : ['reset']
  const actions = [t.running ? 'pause' : t.paused ? 'resume' : 'start']
  if (t.route === 'stopwatch') {
    if (t.running && t.laps.length < lapLimit) actions.push('lap')
    if (t.laps.length) actions.push('records')
    if (t.paused) actions.push('reset')
  } else if (t.route === 'countdown') {
    if (!t.running) actions.push(t.paused || t.done ? 'reset' : 'duration')
  } else if (!t.running && !t.paused) {
    actions.push('settings')
  } else {
    if (t.phase !== 'work') actions.push('skip')
    if (t.paused) actions.push('reset')
  }
  return actions
}
