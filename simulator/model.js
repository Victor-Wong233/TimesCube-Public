import { quickPosition } from './menu/quick-paint.js'
import { libraryPage, libraryTap } from './menu/library.js'
import { languageHit } from './setup/language.js'
import {
  menu,
  choices,
  intervals,
  profiles,
  scenes,
  targetAt,
  languageCodes,
  wrap as cycle,
  entries,
  zoneOffset,
  zoneLabels,
  installed,
  faceList,
  faceNames,
  marketFace,
  albumCount,
  effectNames,
  effectIndex,
  staticColors,
  effects,
  adjusters,
  hitBack,
  sliderValue,
} from './menu/geometry.js'
import { lcdLanguage } from './locale/catalog.js'
import { startSetup, setupTick, setupInput, setupTap } from './setup/index.js'
import { startTool, toolInput, toolTap, leaveTool } from './utilities/index.js'
export { startSetup }
export { menu, menuGeometry, menuHit } from './menu/geometry.js'
export { profiles, scenes }
export const presets = ['#ff9549', '#ffda9d', '#f6f7ff', '#83e7c0', '#66c7ff', '#b89aff', '#ff8eb7']
export const modes = ['faces', 'photos', 'chamber']
export const clips = ['斗鱼', '金鱼', '鲨鱼']
export const rgbZones = ['rgbFront', 'rgbRear', 'rgbLeft', 'rgbRight']
export const dimensions = { width: 600, height: 1024, panelWidth: 85.92, panelHeight: 154.214 }
export const rotary = { detents: 20, pixelsPerStep: 15, lightStep: 5 }
// Integrate relative detents so reversing at a limit always acts after one full step.
export function dialMotion(start, dx, dy) {
  if (!start.axis) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return 0
    start.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
    start.origin = 0
  }
  const position = start.axis === 'x' ? dx : -dy
  const delta = Math.trunc((position - start.origin) / rotary.pixelsPerStep)
  start.origin += delta * rotary.pixelsPerStep
  return delta || 0
}
export const defaults = {
  mode: 'faces',
  welcomed: false,
  wifi: '',
  bound: false,
  calendarSource: 'local',
  google: false,
  microsoft: false,
  nightOn: false,
  nightStart: 22,
  nightEnd: 7,
  nightLevel: 30,
  temperature: 50,
  autoTime: true,
  timeZone: 0,
  hour24: true,
  timeOffset: 0,
  dateFormat: 0,
  downloads: 0,
  favorites: 0,
  recent: '0',
  prop: 1,
  scene: 0,
  size: 90,
  heading: -12,
  clock: true,
  cutout: false,
  face: 0,
  photo: 0,
  crop: 'cover',
  interval: 0,
  stamp: false,
  screenBrightness: 55,
  baseMode: 0,
  staticIndex: 0,
  dynamicIndex: 0,
  baseLight: true,
  baseBrightness: 80,
  rgbFront: '#11e1ff',
  rgbRear: '#25f2fa',
  rgbLeft: '#ee68ff',
  rgbRight: '#ea70ff',
  color: 4,
  physical: false,
  shell: true,
}
export function createState(saved = {}) {
  const state = {
    ...defaults,
    page: 'show',
    filter: 0,
    category: 0,
    positions: [0, 0, 0],
    importCount: 0,
    photoFocus: 0,
    source: 'samples',
    cursor: 0,
    choice: 0,
    deviceLanguage: lcdLanguage(),
    on: true,
    turns: 0,
    screenAwake: true,
    dimmerTurns: 0,
  }
  for (const key of Object.keys(defaults)) {
    if (typeof saved[key] === typeof defaults[key]) state[key] = saved[key]
  }
  // v1 used separate emitters. Migrate the previous average to one control.
  if (!Number.isFinite(saved.screenBrightness)) {
    const levels = [saved.top, saved.bottom].filter(Number.isFinite)
    state.screenBrightness = levels.length
      ? Math.round(levels.reduce((a, b) => a + b, 0) / levels.length / rotary.lightStep) * rotary.lightStep
      : defaults.screenBrightness
  }
  state.screenBrightness = clamp(state.screenBrightness, 0, 100)
  if (state.baseMode !== 1) state.baseMode = 0
  if (!Number.isInteger(state.staticIndex) || !staticColors[state.staticIndex]) state.staticIndex = 0
  if (!Number.isInteger(state.dynamicIndex) || !effects[state.dynamicIndex]) state.dynamicIndex = 0
  if (!['contain', 'cover'].includes(state.crop)) state.crop = 'cover'
  state.downloads &= 0xfc0
  if (!installed(state).includes(state.face)) state.face = 0
  state.recent = Array.from(
    new Set(
      state.recent
        .split(',')
        .filter(Boolean)
        .map(Number)
        .filter((i) => installed(state).includes(i)),
    ),
  ).join(',')
  if (
    !['local', 'google', 'microsoft'].includes(state.calendarSource) ||
    !state.bound ||
    !state[state.calendarSource]
  )
    state.calendarSource = 'local'
  for (const k of ['temperature', 'dateFormat', 'nightStart', 'nightEnd', 'nightLevel']) {
    const max = k === 'nightLevel' || k === 'temperature' ? 100 : k.startsWith('night') ? 23 : 2
    if (!Number.isInteger(state[k]) || state[k] < (k === 'nightLevel' ? 5 : 0) || state[k] > max)
      state[k] = defaults[k]
  }
  if (!Number.isInteger(state.timeZone) || !zoneLabels[state.timeZone]) state.timeZone = 0
  if (state.autoTime || !Number.isFinite(state.timeOffset) || Math.abs(state.timeOffset) > 3.2e12)
    state.timeOffset = zoneOffset(state.timeZone)
  if (!Number.isInteger(state.color) || !presets[state.color]) state.color = 0
  for (const key of rgbZones) {
    if (!/^#[0-9a-f]{6}$/i.test(state[key])) state[key] = defaults[key]
  }
  state.baseBrightness = clamp(state.baseBrightness, 0, 100)
  if (!modes.includes(state.mode)) state.mode = 'faces'
  if (![0, 1, 2].includes(state.prop)) state.prop = 1
  if (!Number.isInteger(state.scene) || !scenes[state.scene]) state.scene = 0
  state.size = clamp(state.size, 50, 110)
  state.heading = clamp(state.heading, -180, 180)
  if (![0, 5, 15, 60].includes(state.interval)) state.interval = 0
  state.photo = 0
  return state
}
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
export const clockDate = (s, now = new Date()) => new Date(now.getTime() + (s.timeOffset || 0))
export function nightActive(s, now) {
  const hour = clockDate(s, now).getHours()
  if (!s.nightOn) return false
  return s.nightStart < s.nightEnd
    ? hour >= s.nightStart && hour < s.nightEnd
    : hour >= s.nightStart || hour < s.nightEnd
}
function remember(s, id) {
  s.recent = [
    id,
    ...s.recent
      .split(',')
      .filter(Boolean)
      .map(Number)
      .filter((i) => i !== id),
  ]
    .slice(0, 12)
    .join(',')
}
function applyFace(s, id) {
  // Leaving a display preset should not leave its prop behind the next face.
  if (s.mode === 'chamber') s.prop = 0
  s.face = id
  remember(s, id)
  s.mode = 'faces'
  s.page = 'show'
}
// Logical positions are unbounded during a turn, so crossing the last card
// always moves one slot in the direction of the dial, even after a reversal.
export const quickTiming = { settle: 160, linger: 1200, interval: 50 }
export function quickItems(s) {
  return [
    ...installed(s).map((face) => ({ face, title: faceNames[face] })),
    { prop: 1, title: '手办' },
    { prop: 2, title: '盆栽' },
  ]
}
export function quickIndex(s) {
  return s.quick ? cycle(s.quick.focus, s.quick.items.length) : -1
}
function rotateHome(s, delta) {
  if (!delta) return
  const prior = s.quick
  const items = prior?.items ?? quickItems(s)
  // Empty and digital test scenes are not quick cards. Resume from the
  // selected face unless we are showing an actual display preset.
  const exhibit = s.mode === 'chamber' && s.scene === 0 && s.prop
  const current =
    prior?.focus ?? items.findIndex((item) => (exhibit ? item.prop === s.prop : item.face === s.face))
  const focus = current + delta
  const now = Date.now()
  s.quick = {
    session: prior?.session ?? now,
    items,
    focus,
    reduced: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    from: prior ? quickPosition(prior, now) : current,
    started: now,
    applied: false,
  }
}
function settleHome(s, now) {
  const q = s.quick
  if (!q || s.page !== 'show' || !s.on || !s.screenAwake) return false
  const elapsed = now - q.started
  if (elapsed < quickTiming.settle) return false
  let changed = false
  if (!q.applied) {
    const item = q.items[quickIndex(s)]
    if (item.prop) {
      s.mode = 'chamber'
      s.scene = 0
      s.prop = item.prop
      s.clock = true
    } else applyFace(s, item.face)
    q.applied = true
    changed = true
  }
  if (elapsed >= quickTiming.settle + quickTiming.linger) {
    delete s.quick
    changed = true
  }
  return changed
}
function setPage(s, page, choice = 0) {
  s.page = page
  s.choice = Math.max(0, choice)
}
function group(s, index) {
  setPage(s, 'group', index)
}
function parent(s) {
  switch (s.page) {
    case 'group':
      s.page = 'menu'
      break
    case 'menu':
      s.page = 'show'
      break
    case 'show':
      if (s.mode === 'photos') s.mode = 'faces'
      break
    case 'confirmRemove':
      setPage(s, 'photoActions', 1)
      break
    case 'photoActions':
      setPage(s, 'photoPreview')
      break
    case 'photoPreview':
      setPage(s, 'grid')
      break
    case 'grid':
      group(s, +(s.album === 'imported'))
      break
    case 'marketList':
      if (s.downloading) {
        s.downloading = null
        feedback(s, '取消')
        break
      }
      setPage(s, 'market', s.category)
      break
    case 'market':
      group(s, faceList(s).length)
      break
    case 'faceFilter':
      group(s, Math.min(s.beforeFilter, faceList(s).length + 1))
      break
    case 'faceActions':
      group(s, faceList(s).length ? Math.max(0, faceList(s).indexOf(s.pendingFace)) : 1)
      break
    case 'confirmFace':
      setPage(s, 'faceActions', 2)
      break
    default: {
      const route = s.page
      const to =
        route.startsWith('night') && route !== 'night'
          ? 'night'
          : ['time', 'date', 'dateFormat', 'timeZone'].includes(route)
            ? 'dateTime'
            : s.cursor === 4 && ['crop', 'interval'].includes(route)
              ? 'slideshow'
              : 'group'
      setPage(s, to)
      s.choice = Math.max(
        0,
        entries(s).findIndex(([, r]) => r === route),
      )
    }
  }
}
function feedback(s, label) {
  s.feedback = label
  s.until = Date.now() + 1700
}
export function tick(s, now = Date.now()) {
  if (!s.on) return false
  if (s.page === 'setup') return setupTick(s)
  if (settleHome(s, now)) return true
  if (s.page === 'marketList' && s.downloading) {
    if (now >= s.downloading.end) {
      const { id } = s.downloading
      s.downloading = null
      if (!s.wifi) feedback(s, '请先连接 Wi-Fi')
      else {
        s.downloads |= 1 << id
        remember(s, id)
        feedback(s, '已下载')
      }
    }
    return true
  }
  if (s.feedback && now >= s.until) {
    s.feedback = ''
    return true
  }
  return s.page === 'tool' && !!s.tool?.running
}
function openEntry(s) {
  const [, route] = entries(s)[s.choice]
  if (s.page === 'group' && s.cursor === 3) {
    startTool(s, route)
    return
  }
  if (route === 'wifi') {
    startSetup(s, true)
    return
  }
  if (route === 'face') {
    s.pendingFace = faceList(s)[s.choice]
    setPage(s, 'faceActions')
    return
  }
  if (route === 'samples' || route === 'imported') {
    s.album = route
    s.photoFocus = s.source === s.album ? s.photo : 0
    setPage(s, 'grid')
    return
  }
  if (['stamp', 'autoTime', 'hour24', 'nightOn', 'baseLight'].includes(route)) {
    s[route] = !s[route]
    if (route === 'autoTime' && s.autoTime) s.timeOffset = zoneOffset(s.timeZone)
    return
  }
  if (route === 'date' || route === 'time') {
    const d = clockDate(s)
    s.fields =
      route === 'date' ? [d.getFullYear(), d.getMonth() + 1, d.getDate()] : [d.getHours(), d.getMinutes()]
  }
  if (route === 'faceFilter') s.beforeFilter = s.choice
  setPage(
    s,
    route,
    {
      screenColor: s.color,
      baseMode: s.baseMode,
      baseEffect: effectIndex(s),
      timeZone: s.timeZone,
      faceFilter: s.filter,
      temperature: s.temperature,
      dateFormat: s.dateFormat,
      language: languageCodes.indexOf(s.deviceLanguage),
      crop: +(s.crop === 'contain'),
      interval: intervals.indexOf(s.interval),
      market: s.category,
    }[route] ?? 0,
  )
}
function editField(s, delta) {
  const i = s.choice,
    f = s.fields
  if (s.page === 'time') f[i] = cycle(f[i] + delta, i === 0 ? 24 : 60)
  else {
    if (i === 0) f[0] = clamp(f[0] + delta, 2000, 2099)
    if (i === 1) f[1] = 1 + cycle(f[1] - 1 + delta, 12)
    const days = new Date(f[0], f[1], 0).getDate()
    f[2] = i === 2 ? 1 + cycle(f[2] - 1 + delta, days) : Math.min(f[2], days)
  }
}
function turn(s, delta, length) {
  const page = s.page
  if (page === 'menu') s.cursor = cycle(s.cursor + delta, menu.length)
  else if (page === 'temperature') s.choice = clamp(s.choice + delta * 5, 0, 100)
  else if (page === 'language') s.choice = clamp(s.choice + delta, 0, languageCodes.length - 1)
  else if (page === 'specs') s.choice = clamp(s.choice + delta, 0, 3)
  else if (page === 'nightStart' || page === 'nightEnd') s[page] = cycle(s[page] + delta, 24)
  else if (adjusters.includes(page)) {
    const key = page
    s[key] = clamp(s[key] + rotary.lightStep * delta, key === 'nightLevel' ? 5 : 0, 100)
  } else if (page === 'time' || page === 'date') editField(s, delta)
  else if (page === 'grid' || page === 'photoPreview')
    s.photoFocus = cycle(s.photoFocus + delta, albumCount(s) || 1)
  else if (choices(s).length) {
    const count = choices(s).length
    s.choice = page === 'marketList' ? clamp(s.choice + delta, 0, count - 1) : cycle(s.choice + delta, count)
    if (page === 'marketList') s.positions[s.category] = s.choice
  } else if (page === 'show') {
    if (s.mode === 'photos') s.photo = cycle(s.photo + delta, length)
    else rotateHome(s, delta)
  }
}
function confirm(s) {
  switch (s.page) {
    case 'show':
      s.cursor = +(s.mode === 'photos')
      s.page = 'menu'
      break
    case 'menu':
      s.filter = 0
      group(s, s.cursor === 0 ? installed(s).indexOf(s.face) : +(s.cursor === 1 && s.source === 'imported'))
      break
    case 'group':
    case 'dateTime':
    case 'slideshow':
    case 'night':
      openEntry(s)
      break
    case 'market':
      s.category = s.choice
      setPage(s, 'marketList', s.positions[s.category])
      break
    case 'marketList': {
      const id = marketFace(s)
      if (s.downloads & (1 << id)) feedback(s, '已下载')
      else if (!s.wifi) feedback(s, '请先连接 Wi-Fi')
      else s.downloading = { id, end: Date.now() + 1800 }
      break
    }
    case 'faceFilter':
      s.filter = s.choice
      group(s, faceList(s).length ? 0 : 1)
      break
    case 'faceActions': {
      const id = s.pendingFace
      if (!s.choice) applyFace(s, id)
      else if (s.choice === 1) {
        s.favorites ^= 1 << id
        feedback(s, s.favorites & (1 << id) ? '收藏' : '取消收藏')
        if (s.filter === 2) parent(s)
      } else setPage(s, 'confirmFace')
      break
    }
    case 'confirmFace':
      if (!s.choice) {
        parent(s)
        break
      }
      s.downloads &= ~(1 << s.pendingFace)
      s.favorites &= ~(1 << s.pendingFace)
      s.recent = s.recent
        .split(',')
        .filter((i) => +i !== s.pendingFace)
        .join(',')
      if (s.face === s.pendingFace) s.face = 0
      group(s, faceList(s).length ? 0 : 1)
      feedback(s, '移除')
      break
    case 'grid':
      if (!albumCount(s)) parent(s)
      else setPage(s, 'photoPreview')
      break
    case 'photoPreview':
      setPage(s, 'photoActions')
      break
    case 'photoActions':
      if (s.choice) setPage(s, 'confirmRemove')
      else {
        s.mode = 'photos'
        s.photo = s.photoFocus
        s.source = s.album
        s.page = 'show'
      }
      break
    case 'confirmRemove':
      if (!s.choice) {
        parent(s)
        break
      }
      s.removeIndex = s.photoFocus
      s.importCount--
      if (s.source === 'imported') {
        if (s.photo > s.photoFocus) s.photo--
        s.photo = clamp(s.photo, 0, Math.max(0, s.importCount - 1))
        if (!s.importCount) s.source = 'samples'
      }
      s.photoFocus = Math.max(0, Math.min(s.photoFocus, s.importCount - 1))
      setPage(s, 'grid')
      feedback(s, '移除')
      break
    case 'screenColor':
      s.color = s.choice
      parent(s)
      break
    case 'baseMode':
      s.baseMode = s.choice
      parent(s)
      break
    case 'baseEffect':
      s[s.baseMode ? 'dynamicIndex' : 'staticIndex'] = s.choice
      parent(s)
      break
    case 'date':
    case 'time': {
      if (++s.choice < s.fields.length) break
      const d = clockDate(s)
      if (s.page === 'date') d.setFullYear(s.fields[0], s.fields[1] - 1, s.fields[2])
      else d.setHours(...s.fields, 0, 0)
      s.timeOffset = d.getTime() - Date.now()
      parent(s)
      feedback(s, '完成')
      break
    }
    case 'timeZone':
      s.timeOffset += zoneOffset(s.choice) - zoneOffset(s.timeZone)
      s.timeZone = s.choice
      parent(s)
      break
    case 'language':
      s.deviceLanguage = languageCodes[s.choice]
      parent(s)
      return s.deviceLanguage
    default:
      if (s.page === 'crop') s.crop = ['cover', 'contain'][s.choice]
      if (s.page === 'interval') s.interval = intervals[s.choice]
      if (s.page === 'dateFormat' || s.page === 'temperature') s[s.page] = s.choice
      parent(s)
  }
}
export function input(s, action, delta = 1, length = 3) {
  s.feedback = ''
  if (s.quick) {
    settleHome(s, Date.now())
    if (['power', 'enter', 'side'].includes(action)) delete s.quick
  }
  if (action === 'power') {
    s.on = !s.on
    s.screenAwake = true
    if (s.page === 'tool') leaveTool(s)
    if (s.page !== 'setup') s.page = 'show'
    s.downloading = null
    return
  }
  if (!s.on) {
    if (action === 'enter') s.on = true
    return
  }
  if (action === 'side') {
    s.screenAwake = !s.screenAwake
    return
  }
  if (action === 'lampHold') {
    s.baseLight = !s.baseLight
    return
  }
  if (action === 'lamp') {
    s.baseLight = true
    const index = cycle(effectIndex(s) + 1, effectNames(s).length)
    s[s.baseMode ? 'dynamicIndex' : 'staticIndex'] = index
    if (s.page === 'baseEffect') s.choice = index
    return
  }
  if (action === 'dim') {
    if (!delta) return
    s.screenAwake = true
    s.dimmerTurns += delta
    s.screenBrightness = clamp(s.screenBrightness + rotary.lightStep * delta, 0, 100)
    return
  }
  if (!s.screenAwake) return
  if (action === 'turn') s.turns += delta
  if (s.page === 'setup') return setupInput(s, action, delta)
  if (s.page === 'tool') {
    toolInput(s, action, delta)
    return
  }
  if (action === 'back') return parent(s)
  if (s.downloading) return
  if (action === 'turn') turn(s, delta, length)
  if (action === 'enter') return confirm(s)
}
export function tapDisplay(s, x, y, cursor = s.cursor) {
  if (!s.on) return input(s, 'enter')
  if (!s.screenAwake) return
  if (s.page === 'setup') return setupTap(s, x, y)
  if (libraryPage(s)) return libraryTap(s, x, y, input)
  if (s.page !== 'show' && s.page !== 'menu' && hitBack(x, y)) return input(s, 'back')
  if (s.page === 'tool') {
    toolTap(s, x, y)
    return
  }
  if (s.page === 'language') {
    const index = languageHit(s, x, y)
    if (index < 0) return
    s.choice = index
    return input(s, 'enter')
  }
  const candidate = targetAt(s, x, y, cursor)
  if (candidate === 'press') {
    if (s.page === 'date' || s.page === 'time') s.choice = s.fields.length - 1
    return input(s, 'enter')
  }
  if (candidate === 'brightness') {
    const key = s.page
    const ratio = sliderValue(x)
    if (key === 'temperature') {
      s.choice = Math.round(ratio * 20) * 5
      return
    }
    s[key] =
      key === 'nightStart' || key === 'nightEnd'
        ? Math.round(ratio * 23)
        : clamp(Math.round(ratio * 20) * 5, key === 'nightLevel' ? 5 : 0, 100)
    return
  }
  if (candidate < 0) return
  if (s.page === 'time' || s.page === 'date') {
    s.choice = candidate
    return
  }
  if (s.page === 'menu') s.cursor = candidate
  if (choices(s).length) s.choice = candidate
  return input(s, 'enter')
}
export const shortcuts = {
  ArrowRight: ['turn', 1],
  ArrowUp: ['turn', 1],
  ArrowLeft: ['turn', -1],
  ArrowDown: ['turn', -1],
  Enter: ['enter'],
  Escape: ['back'],
  Backspace: ['back'],
  l: ['lamp'],
  s: ['side'],
  p: ['power'],
  '[': ['dim', -1],
  ']': ['dim', 1],
}
export function verticalList(s) {
  return (
    ['menu', 'setup', 'tool', 'grid', 'time', 'date', 'temperature', 'specs'].includes(s.page) ||
    choices(s).length > 0
  )
}
export function shortcut(s, key) {
  if (verticalList(s) && (key === 'ArrowDown' || key === 'ArrowUp'))
    return ['turn', key === 'ArrowDown' ? 1 : -1]
  return shortcuts[key]
}
export function fitPhoto(w, h, mode) {
  const scale = Math[mode === 'contain' ? 'min' : 'max'](600 / w, 1024 / h)
  return [(600 - w * scale) / 2, (1024 - h * scale) / 2, w * scale, h * scale]
}
export function widthFor(physical) {
  return physical ? (1024 * dimensions.panelWidth) / dimensions.panelHeight : 600
}
