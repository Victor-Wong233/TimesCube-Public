export const providers = ['local', 'google', 'microsoft']
export const today = (s, now) => new Date(now + (s.timeOffset || 0))
const sameDay = (a, b) => a.toDateString() === b.toDateString()
export function monthDays(s, now) {
  const d = s.tool.date
  const first = new Date(d.getFullYear(), d.getMonth(), 1)
  const current = today(s, now)
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(d.getFullYear(), d.getMonth(), i + 1 - first.getDay(), 12)
    return {
      date,
      selected: sameDay(d, date),
      today: sameDay(current, date),
      muted: d.getMonth() !== date.getMonth(),
      x: 300 + ((i % 7) - 3) * 70.3,
      y: 240 + Math.floor(i / 7) * 132,
    }
  })
}

export function calendarActions(s) {
  if (s.tool.view === 'sources') return [...providers, 'back']
  if (s.tool.view === 'agenda') return ['previous', 'today', 'next', 'sources', 'back']
  return ['back']
}

function selectDate(t, date) {
  t.date = date
  t.view = 'main'
  t.focus = 0
}

export function calendarBack(s) {
  const t = s.tool
  if (t.view === 'main') return false
  if (t.view === 'agenda') selectDate(t, t.date)
  else if (t.view === 'sources') {
    t.view = t.returnTo
    t.focus = t.view === 'agenda' ? calendarActions(s).indexOf('sources') : 0
  } else {
    t.view = 'sources'
    t.focus = providers.indexOf(t.provider)
  }
  return true
}

export function calendarAction(s, key, now) {
  const t = s.tool
  const { date } = t
  if (key === 'previous' || key === 'next')
    selectDate(t, new Date(date.getFullYear(), date.getMonth() + (key === 'next' ? 1 : -1), 1, 12))
  else if (key === 'today') selectDate(t, today(s, now))
  else if (key === 'sources') {
    t.returnTo = t.view
    t.view = 'sources'
    t.focus = 0
  } else if (key === 'local') calendarBack(s)
  else if (providers.includes(key)) {
    t.provider = key
    t.view = 'unavailable'
    t.focus = 0
  }
}
