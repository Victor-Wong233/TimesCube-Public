export const providers = ['local', 'google', 'microsoft']
export const today = (s, now) => new Date(now + (s.timeOffset || 0))
const sameDay = (a, b) => a.toDateString() === b.toDateString()
export const source = (s) =>
  providers.includes(s.calendarSource) && s[s.calendarSource] ? s.calendarSource : 'local'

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

// There is no account, token or network request behind this demonstration.
// Only the selected and authorised provider may supply example events.
export function sampleEvents(s, now) {
  if (!sameDay(s.tool.date, today(s, now))) return []
  switch (source(s)) {
    case 'google':
      return [
        ['09:30 – 10:00', 'meeting'],
        ['17:00 – 18:00', 'sport'],
      ]
    case 'microsoft':
      return [
        ['11:00 – 11:30', 'meeting'],
        ['15:00 – 16:00', 'work'],
      ]
    default:
      return []
  }
}

export function calendarActions(s, now) {
  switch (s.tool.view) {
    case 'main':
      return ['previous', 'next', 'today', 'sources']
    case 'agenda':
      return [
        ...sampleEvents(s, now).map((_, i) => 'event' + i),
        'previous',
        'today',
        'next',
        'sources',
        'back',
      ]
    case 'sources':
      return [...providers, 'back']
    case 'account':
      return ['use', 'unlink', 'cancel']
    case 'grant':
      return ['cancel', 'allow']
    case 'revoke':
      return ['cancel', 'confirm']
    default:
      return ['back']
  }
}

function selectDate(t, date) {
  t.date = date
  t.view = 'main'
  t.focus = 0
}

export function calendarBack(s, now) {
  const t = s.tool
  if (t.view === 'main') return false
  if (t.view === 'linked') {
    selectDate(t, today(s, now))
  } else if (t.view === 'agenda') {
    selectDate(t, t.date)
  } else if (t.view === 'sources') {
    t.view = t.returnTo
    t.focus = t.view === 'agenda' ? calendarActions(s, now).indexOf('sources') : 0
  } else if (t.view === 'detail') {
    t.view = 'agenda'
    t.focus = t.eventIndex
  } else if (t.view === 'revoke') {
    t.view = 'account'
    t.focus = 1
  } else {
    t.view = 'sources'
    t.focus = providers.indexOf(t.provider)
  }
  return true
}

export function calendarAction(s, key, now) {
  const t = s.tool
  const { date, provider } = t
  if (key.startsWith('event')) {
    t.eventIndex = Number(key.slice(5))
    t.event = sampleEvents(s, now)[t.eventIndex]
    t.view = 'detail'
  } else if (key === 'previous' || key === 'next') {
    selectDate(t, new Date(date.getFullYear(), date.getMonth() + (key === 'next' ? 1 : -1), 1, 12))
  } else if (key === 'today') {
    selectDate(t, today(s, now))
  } else if (key === 'sources') {
    t.returnTo = t.view
    t.view = 'sources'
    t.focus = providers.indexOf(source(s))
    return
  } else if (key === 'local' || key === 'use') {
    s.calendarSource = key === 'local' ? 'local' : provider
    selectDate(t, date)
  } else if (key === 'google' || key === 'microsoft') {
    t.provider = key
    t.view = s[key] ? 'account' : !s.wifi ? 'offline' : !s.bound ? 'unbound' : 'grant'
  } else if (key === 'allow') {
    if (!s.wifi || !s.bound) {
      t.view = s.wifi ? 'unbound' : 'offline'
    } else {
      s[provider] = true
      s.calendarSource = provider
      t.view = 'linked'
    }
  } else if (key === 'unlink') {
    t.view = 'revoke'
  } else if (key === 'confirm') {
    s[provider] = false
    if (s.calendarSource === provider) s.calendarSource = 'local'
    t.view = 'unlinked'
  }
  t.focus = 0
}
