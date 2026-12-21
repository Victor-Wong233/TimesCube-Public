import { createElement, Undo2, Power, Sun, Minus, Plus, ChevronLeft, ChevronRight } from 'lucide'
import { lightButton } from '../menu/light-key.js'
import { dialMotion, rotary, scenes, presets, quickIndex, quickItems } from '../model.js'

import { menu, choices as list, pageTitle, installed, albumCount } from '../menu/geometry.js'
import { translate, languages } from '../locale/catalog.js'
import { setupView } from '../setup/flow.js'
import { words } from '../setup/words.js'

const localized = (name, t) => t(name, translate(name, 'en'))
export const icon = (symbol) => createElement(symbol, { 'aria-hidden': 'true' }).outerHTML
export const by = (id) => document.getElementById(id)

export function stateName(s, t) {
  if (!s.on) return t('电源休眠', 'Standby')
  if (!s.screenAwake) return t('熄屏', 'Screen off')
  if (s.quick) {
    const i = quickIndex(s)
    return localized(s.quick.items[i].title, t) + ' · ' + (i + 1) + ' / ' + s.quick.items.length
  }
  if (s.mode === 'chamber' && s.page === 'show' && s.prop && !s.scene)
    return localized(s.prop === 1 ? '手办' : '盆栽', t)
  const title = localized(pageTitle(s), t)
  if (s.page === 'menu') return t('菜单', 'Menu') + ' / ' + localized(menu[s.cursor], t)
  if (s.page === 'setup') {
    const { step, focus, error } = s.setup
    if (step === 'language') return t('显示语言', 'Language') + ' · ' + Object.values(languages)[focus]
    const w = words[t('zh-Hans', 'en')]
    const view = setupView(s)
    if (view.loading) return w[step]
    const action = view.actions[focus]?.key
    const name = { rescan: w.scan, done: t('完成', 'Done') }[action] || w[action] || action
    const label = { network: w.title, failed: w[error], authorize: w.pending }[step] || w[step]
    return label + ' · ' + name
  }
  if (s.page === 'tool') {
    const v = s.tool
    if (v.route === 'calendar' && v.view === 'main') {
      const d = v.date
      return title + ' · ' + [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('/')
    }
    if (v.view === 'aborted') return title + ' · ' + t('提前结束', 'Ended early')
    const status = v.running
      ? t('运行中', 'Running')
      : v.paused
        ? t('已暂停', 'Paused')
        : v.done
          ? t('完成', 'Done')
          : v.scores
            ? v.scores.join(' : ')
            : v.focus + 1
    return title + ' · ' + status
  }
  if (['screenBrightness', 'baseBrightness'].includes(s.page))
    return (
      localized(s.page === 'screenBrightness' ? '屏幕光' : '底座 RGB 氛围灯', t) +
      ' · ' +
      title +
      ' ' +
      s[s.page] +
      '%'
    )
  if (s.page === 'grid' || s.page === 'photoPreview')
    return title + ' · ' + (albumCount(s) ? s.photoFocus + 1 + ' / ' + albumCount(s) : '0')
  if (s.page !== 'show') {
    if (s.feedback) return title + ' · ' + localized(s.feedback, t)
    if (s.downloading) return title + ' · ' + t('下载中', 'Downloading')
    const name = list(s)[s.choice]
    if (name) return title + ' · ' + localized(name, t) + (name === '叠加时钟' ? (s.stamp ? ' ✓' : ' ○') : '')
    if (s.page === 'date' || s.page === 'time')
      return title + ' · ' + s.fields.join(s.page === 'date' ? '/' : ':')
    if (typeof s[s.page] === 'number') return title + ' · ' + s[s.page]
    return title
  }
  if (s.mode === 'chamber') return t('空间舱', 'Chamber') + ' · ' + (s.scene + 1) + ' / ' + scenes.length
  if (s.mode === 'faces') {
    const ids = installed(s)
    return localized(menu[0], t) + ' · ' + (ids.indexOf(s.face) + 1) + ' / ' + quickItems(s).length
  }
  return localized(menu[1], t) + ' · ' + (s.photo + 1)
}
const controls = [
  ['back', 0, '返回', Undo2],
  ['turn', -1, '上一项', ChevronLeft],
  ['enter', 0, '确认'],
  ['turn', 1, '下一项', ChevronRight],
  ['power', 0, '电源', Power],
  ['lamp', 0, 'RGB', Sun],
  ['dim', -1, '减亮', Minus],
  ['side', 0, '侧旋钮'],
  ['dim', 1, '增亮', Plus],
]
export function makeDeck(box, ui, send) {
  box.className = 'tc-deck'
  const btn = ([action, delta, name, glyph]) =>
    '<button type="button" data-op="' +
    action +
    '" data-steps="' +
    delta +
    '" title="' +
    ui(name) +
    '" aria-label="' +
    ui(name) +
    '">' +
    (glyph ? icon(glyph) : '<b></b>') +
    '</button>'
  box.innerHTML =
    '<div>' +
    controls.slice(0, 5).map(btn).join('') +
    '</div><div>' +
    controls.slice(5).map(btn).join('') +
    '<output></output></div>'
  for (const button of box.querySelectorAll('button')) {
    const { op, steps } = button.dataset,
      dial = op === 'enter' || op === 'side'
    const rotate = op === 'enter' ? 'turn' : 'dim'
    const press = () => send(op, Number(steps) || 1)
    if (box.id === 'keyDeck') {
      const caption = document.createElement('span')
      caption.textContent = op === 'enter' ? ui('主旋钮') : button.title
      button.append(caption)
    }
    if (op === 'lamp') {
      button.title =
        'RGB · ' + ui('短按') + ' ' + ui('切换灯效') + ' / ' + ui('长按') + ' 800 ms ' + ui('开关')
      button.setAttribute('aria-label', button.title)
      lightButton(button, send)
      continue
    }
    if (op === 'side') {
      button.title = ui('侧旋钮') + ' · ' + ui('屏幕亮度') + ' / ' + ui('息屏 / 唤醒')
      button.setAttribute('aria-label', button.title)
    }
    if (!dial) {
      button.onclick = press
      continue
    }
    let start,
      last = -Infinity
    button.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return
      start = { x: e.clientX, y: e.clientY, id: e.pointerId }
      button.setPointerCapture(e.pointerId)
    }
    button.onpointermove = (e) => {
      if (!start || start.id !== e.pointerId) return
      const n = dialMotion(start, e.clientX - start.x, e.clientY - start.y)
      if (n) send(rotate, n)
    }
    button.onpointercancel = button.onlostpointercapture = () => {
      start = null
    }
    button.onpointerup = (e) => {
      if (
        start?.id === e.pointerId &&
        !start.axis &&
        Math.hypot(start.x - e.clientX, start.y - e.clientY) < 6
      )
        press()
      start = null
    }
    button.onclick = (e) => {
      if (!e.detail) press()
    }
    button.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || !e.deltaY) return
        e.preventDefault()
        if (performance.now() - last > 100) {
          last = performance.now()
          send(rotate, -Math.sign(e.deltaY))
        }
      },
      { passive: false },
    )
  }
}
export function readDeck(box, s) {
  box.style.setProperty('--turn', (s.turns * 360) / rotary.detents + 'deg')
  box.style.setProperty('--dimturn', (s.dimmerTurns * 360) / rotary.detents + 'deg')
  const lit = s.on && s.screenAwake
  box.style.setProperty('--rgb-key', s.on && s.baseLight ? '#62d9ff' : '#777')
  box.style.setProperty('--lit', lit ? presets[s.color] : '#777')
  box.querySelector('[data-op="lamp"]').setAttribute('aria-pressed', s.on && s.baseLight)
  box.querySelector('[data-op="side"]').setAttribute('aria-pressed', lit)
  box.querySelector('[data-op="power"]').setAttribute('aria-pressed', s.on)
  box.querySelector('output').textContent = lit ? s.screenBrightness + '%' : 'OFF'
}
export function highlight(box, action, delta) {
  if (action === 'lampHold') action = 'lamp'
  const target = box.querySelector(
    '[data-op="' +
      action +
      '"]' +
      (action === 'turn' || action === 'dim' ? '[data-steps="' + Math.sign(delta) + '"]' : ''),
  )
  if (!target) return
  target.classList.add('hit')
  clearTimeout(target.releaseTimer)
  target.releaseTimer = setTimeout(() => target.classList.remove('hit'), 180)
}

// The simulated chamber has no 3D model in the isolated sketch.
export function wireChamber(s, t) {
  const clock = s.clock ? '<strong>10:28</strong>' : ''
  const line = (path) =>
    '<svg viewBox="0 0 130 120" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' +
    path +
    '</svg>'
  const terrain = line(
    '<rect x="8" y="11" width="114" height="98" rx="7"/><circle cx="88" cy="41" r="11"/><path d="M8 79l35-34 37 37 16-15 26 23M54 56l-12 8-9-8"/>',
  )
  const fish = line(
    '<path d="M12 60Q35 30 69 42L50 20Q75 26 82 45L100 56 120 36 114 60 120 84 100 65Q65 84 56 71L42 84 47 70Q22 71 12 60Z"/><circle cx="31" cy="55" r="2"/>',
  )
  const bot = line(
    '<rect x="36" y="13" width="58" height="39" rx="16"/><path d="M51 28v9m28-9v9M47 52l-4 34h44l-4-34M53 86v14m23-14v14"/><ellipse cx="65" cy="102" rx="50" ry="9" stroke="var(--accent)"/>',
  )
  const plant = line(
    '<path d="M45 66h40l-6 32H51ZM65 66Q68 29 29 34Q29 61 65 58M65 53Q62 11 102 12Q96 51 65 49Z"/><ellipse cx="65" cy="99" rx="50" ry="9"/>',
  )
  const prop = s.scene === 0 ? ['', bot, plant][s.prop] : s.scene === 2 ? terrain : fish
  return (
    '<div class="wireDisplay"><button class="wireContent" data-press>' +
    clock +
    prop +
    '<small>' +
    stateName(s, t) +
    '</small></button></div>'
  )
}
