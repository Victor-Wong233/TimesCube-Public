import './studio.css'
import { by, makeDeck, readDeck, highlight } from './controls.js'

export function initStudio({ getScene, dock, ui, uiLanguage, lcdLanguage, phone, ruler, send, tryCase, restore, schedule }) {
  const t = (zh, en) => (uiLanguage() === 'zh-Hans' ? zh : en)
  const modal = by('settings'),
    deck = by('keyDeck'),
    nav = by('topTools'),
    more = by('moreTools')
  let last, room, pending
  const collapse = () => {
    nav.classList.remove('expanded')
    more.setAttribute('aria-expanded', 'false')
  }
  more.onclick = () => more.setAttribute('aria-expanded', nav.classList.toggle('expanded'))
  document.addEventListener('pointerdown', (e) => {
    if (!nav.contains(e.target)) collapse()
  })
  nav.addEventListener('click', (e) => {
    if (!more.contains(e.target)) collapse()
  })
  window.addEventListener(
    'keydown',
    (e) => {
      if (nav.classList.contains('expanded') && e.key === 'Escape') {
        e.preventDefault()
        collapse()
        more.focus()
      }
    },
    true,
  )
  const settingsTitle = () => {
    const key = by('phonePanel').hidden ? '语言' : '手机预览'
    modal.querySelector('h1').textContent = ui(key)
    modal.querySelector('button').title = ui('完成')
  }
  function show(name) {
    collapse()
    if (name === 'ruler') {
      ruler.open()
      return
    }
    const panels = { keys: 'keyPad', lights: 'lightPanel', content: 'contentPanel', debug: 'debugPanel' }
    if (Object.hasOwn(panels, name)) return dock.show(panels[name])
    by('phonePanel').hidden = name !== 'phone'
    by('localePanel').hidden = name === 'phone'
    settingsTitle()
    modal.showModal()
    if (name === 'phone') phone.refresh()
  }
  by('rulerButton').onclick = () => show('ruler')
  by('localeButton').onclick = () => show('language')
  by('phoneButton').onclick = () => show('phone')
  by('phoneButton').hidden = !import.meta.env.DEV
  modal.querySelector('button').onclick = () => modal.close()
  modal.addEventListener('close', () => phone.pause())
  modal.addEventListener('click', (e) => {
    if (e.target !== modal) return
    const rect = modal.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
      modal.close()
  })
  const reflect = (s) => {
    last = s
    readDeck(deck, s)
  }
  const redraw = () => {
    settingsTitle()
    makeDeck(deck, ui, send)
    if (last) reflect(last)
    if (modal.open && !by('phonePanel').hidden) phone.refresh()
    room?.refresh()
  }
  window.addEventListener('timescube:locale', redraw)
  redraw()
  // Prevent a running album from advancing under any of the tools, including native Esc dismissal.
  const observer = new MutationObserver((mutations) => {
    if (mutations.some((m) => m.target.tagName === 'DIALOG')) schedule()
  })
  observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['open'] })
  async function enter(section, id) {
    pending ??= import('./review.js')
    const { initReview } = await pending
    room ??= initReview({ getScene, t, uiLanguage, lcdLanguage, show, tryCase, restore, schedule })
    room.open(section, id)
  }
  by('review').onclick = () => enter()
  function route() {
    const query = new URLSearchParams(location.search)
    const requested = query.get('review'),
      tool = query.get('tool')
    if (requested) enter(requested, query.get('feature'))
    else if (['phone', 'language', 'keys', 'ruler', 'lights', 'content', 'debug'].includes(tool)) show(tool)
  }
  return { reflect, route, pulse: (action, delta) => highlight(deck, action, delta) }
}
