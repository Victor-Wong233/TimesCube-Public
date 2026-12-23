import { pageTitle } from '../menu/geometry.js'
import './layout.css'
import { by } from '../studio/controls.js'
import { menu, modes, rotary, quickIndex } from '../model.js'

// A single physical keypad stays mounted through rotation, trial cases and tab changes.
export function initConsole({ ui, uiLanguage, lcdLanguage }) {
  const rail = document.querySelector('main > aside')
  const body = by('dockBody')
  const compact = matchMedia(
    '(max-width: 639px), (max-width: 849px) and (max-height: 849px), (max-height: 569px)',
  )
  const buttons = Array.from(by('dockTools').children)
  const keys = 'keyPad'
  const lights = 'lightPanel'
  let selected = compact.matches ? keys : lights
  let events = []
  function show(id, scroll = 0) {
    selected = id === keys && !compact.matches ? lights : id
    rail.classList.toggle('compact', compact.matches)
    by('openKeys').hidden = !compact.matches
    body.hidden = selected === keys
    for (const button of buttons) {
      const target = button.getAttribute('aria-controls')
      const on = selected === target
      button.setAttribute('aria-pressed', on)
      by(target).hidden = !on && (compact.matches || target !== keys)
    }
    body.scrollTop = scroll
  }
  for (const button of buttons) button.onclick = () => show(button.getAttribute('aria-controls'))
  compact.addEventListener('change', () => show(selected, body.scrollTop))
  show(selected)

  by('seeBase').onclick = () => {
    by('orbit').click()
    by('view3d').value = 'bottom'
    by('view3d').dispatchEvent(new Event('change'))
  }
  by('view3d').addEventListener('change', () => {
    if (by('view3d').value !== 'bottom') return
    show(lights)
    body.scrollTop = body.scrollHeight
  })
  for (const button of by('utilities').children) {
    button.onclick = () => by(button.dataset.trigger).click()
  }

  const actionNames = {
    enter: '确认',
    back: '返回',
    power: '电源',
    turn: '主旋钮',
    dim: '侧旋钮',
    lamp: '灯效',
    lampHold: '底座 RGB 氛围灯',
    side: '息屏 / 唤醒',
  }
  const pageName = (s) => {
    if (!s.on || !s.screenAwake) return ui('息屏')
    if(s.quick)return ui(s.quick.items[quickIndex(s)].title)
    if(s.page==='show' && s.mode==='chamber' && s.prop && !s.scene)return ui(s.prop===1?'手办':'盆栽')
    if (s.page === 'menu') return ui('菜单') + ' / ' + ui(menu[s.cursor])
    if (s.page !== 'show') return ui(s.caption ?? pageTitle(s))
    return ui(['表盘', '照片', '空间舱'][modes.indexOf(s.mode)])
  }
  function history() {
    by('clearEvents').disabled = !events.length
    by('events').replaceChildren(
      ...events.map(({ stamp, action, delta, state }) => {
        const row = document.createElement('li')
        const step = ['turn', 'dim'].includes(action) ? (delta > 0 ? ' +' : ' ') + delta : ''
        for (const text of [stamp, ui(actionNames[action]) + step, pageName(state)]) {
          const cell = document.createElement('span')
          cell.textContent = text
          row.append(cell)
        }
        return row
      }),
    )
    if (!events.length) by('events').textContent = ui('暂无记录')
  }
  function log(action, delta, snapshot) {
    const { on, screenAwake, page, mode, cursor } = snapshot
    events.unshift({
      stamp: new Date().toTimeString().slice(0, 8),
      action,
      delta,
      state: { on, screenAwake, page, mode, cursor, caption: pageTitle(snapshot) },
    })
    events.length = Math.min(events.length, 12)
    history()
  }
  by('clearEvents').onclick = () => {
    events = []
    history()
  }
  history()
  window.addEventListener('timescube:locale', history)
  const views = { screen: '屏幕', orbit: '3D 整机', whole: '正面', layers: '分层' }
  const stage = by('stage')
  const pad = by('keyPad')
  const deck = by('keyDeck')
  const product = by('product')
  // The 03B silhouette stays within 0.61 x canvas height across the orbit at
  // 100%. Keep some clearance. Move the keys, never resize the WebGL canvas:
  // even its transparent margins carry the base light reflections.
  function placeKeys() {
    const { clientHeight: height, clientWidth: width } = stage
    const orbit = stage.classList.contains('orbit')
    const closeup = orbit && product.classList.contains('inspection')
    const framing = orbit ? product.clientHeight * Math.max(1, Number(product.dataset.zoom || 1)) : height
    const spare = (width - framing * 0.68) / 2
    const axis = Math.floor(Math.min(84, width / 10, spare - 38))
    const beside = !compact.matches && !closeup && height >= 594 && axis >= 46
    stage.classList.toggle('side-keys', beside)
    if (beside) stage.style.setProperty('--key-axis', axis + 'px')
    const parent = beside ? stage : pad
    if (deck.parentElement !== parent) parent.append(deck)
  }
  function dimensions() {
    const id = stage.querySelector('.switch-view [aria-pressed=true]')?.id
    if (id)
      by('activeView').textContent = ui(views[id]) + ' · ' + stage.clientWidth + ' × ' + stage.clientHeight
  }
  new ResizeObserver(() => {
    placeKeys()
    dimensions()
  }).observe(stage)
  const framing = new MutationObserver(placeKeys)
  framing.observe(product, { attributes: true, attributeFilter: ['data-zoom', 'class'] })
  framing.observe(stage, { attributes: true, attributeFilter: ['class'] })
  compact.addEventListener('change', placeKeys)
  placeKeys()
  return {
    show,
    log,
    reflect(s) {
      const angle = ((((s.turns % rotary.detents) + rotary.detents) % rotary.detents) * 360) / rotary.detents
      const status = by('keyStatus')
      status.textContent = pageName(s) + (s.on && s.screenAwake ? ' · ' + angle + '°' : '')
      status.classList.toggle('off', !s.on || !s.screenAwake)
      by('currentPage').textContent = pageName(s)
      by('activeLanguages').textContent = uiLanguage() + ' / ' + lcdLanguage()
      dimensions()
    },
    trial(panel) {
      const previous = { selected, scroll: body.scrollTop, events }
      events = []
      history()
      show(panel)
      return previous
    },
    restore(previous) {
      events = previous.events
      history()
      show(previous.selected, previous.scroll)
    },
  }
}
