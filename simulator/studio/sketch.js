import { createMenuMotion } from '../menu/motion.js'
import { gallery, widgetLists } from '../menu/gallery.js'
import { orderPhotos } from '../photo-order.js'
import { assetVersion } from '../menu/vibe.js'
import { paint } from '../render.js'
import { toolAlert } from '../utilities/index.js'
import { tapDisplay, tick, quickIndex, quickTiming } from '../model.js'
import { lcdLanguage, selectLanguage } from '../locale/catalog.js'
import { stateName, wireChamber } from './controls.js'

// Share the real LCD and tap targets while keeping a private state, gallery,
// language and timer for the review. Never read a user's imported images.
export function createSketch(root, t, state, record, getScene) {
  const album = new Image(), orbit = new Image()
  const samples = ['暮峰', '花火', '潮汐'].map((name, slice) => ({ name, slice, img: album, received: slice, captured:[2,0,1][slice], shuffle:[1,2,0][slice] }))
  const art = { privatePhotos: widgetLists(), samples, orbit, photos: samples, imported: [] }
  album.src = '/art/album.png'
  orbit.src = '/art/orbit.png'
  const canvas = document.createElement('canvas')
  canvas.width = 600
  canvas.height = 1024
  canvas.tabIndex = 0
  canvas.onclick = e => {
    const box = canvas.getBoundingClientRect()
    tapDisplay(state(), (e.clientX - box.x) * 600 / box.width, (e.clientY - box.y) * 1024 / box.height, motion.cursor)
    record(t('点按', 'Tap'))
  }
  let timer, last, slide, quickFrame, revision = -1
  const motion = createMenuMotion(() => render())
  const render = (delta) => {
    const host = root.querySelector('#tcMock')
    if (!root.open || !host || host.hidden) return
    const s = state()
    motion.update(s, typeof delta === 'number' ? delta : undefined)
    orderPhotos(samples,s)
    art.photos=gallery(s,s.source) || samples
    revision = assetVersion()
    cancelAnimationFrame(quickFrame)
    if(s.quick && !s.quick.reduced && Date.now()-s.quick.started<quickTiming.settle) quickFrame=requestAnimationFrame(render)
    if (!s.quick && s.on && s.screenAwake && s.page === 'show' && s.mode === 'chamber') {
      host.innerHTML = wireChamber(s, t)
      return
    }
    if (host.firstChild !== canvas) host.replaceChildren(canvas)
    canvas.setAttribute('aria-label', stateName(s, t))
    canvas.dataset.page = s.page
    canvas.dataset.photoStage = s.page !== 'photoFlow' ? '' : s.photoFlow.menu ? 'actions' : s.photoFlow.view ? 'view' : 'grid'
    canvas.dataset.quick = s.quick ? String(quickIndex(s)) : ''
    art.scene = getScene?.()
    // The LCD renderer reads the shared language synchronously. Restore it
    // before the live preview can render, even when a sample fails to load.
    const previous = lcdLanguage()
    try {
      selectLanguage('lcd', s.deviceLanguage, false)
      paint(canvas, s, art, new Date(), motion)
      canvas.dataset.menuSettled = String(motion.settled)
    } finally {
      selectLanguage('lcd', previous, false)
    }
    last = Date.now()
  }
  album.onload = orbit.onload = render
  const update = () => {
    if (!root.open) return clearInterval(timer)
    const s = state(), now = Date.now()
    if ((s.page === 'language' || (s.page === 'setup' && s.setup.step === 'language')) &&
        s.on && s.screenAwake && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      render()
      return
    }
    if (!s.on) return
    if (toolAlert(s, now)) {
      s.feedback = '倒计时结束'
      s.until = now + 3500
      record(t('倒计时结束','Time is up'))
    }
    const before = stateName(s, t)
    const changed = tick(s)
    if (s.page === 'show' && s.mode === 'photos' && s.interval && now >= slide) {
      s.photo = (s.photo + 1) % samples.length
      record(t('轮播', 'Slide'))
    } else if (changed && stateName(s, t) !== before) record(t('反馈', 'Result'))
    else if (changed || revision !== assetVersion() || now - last >= 1000 && (
      s.page === 'show' && s.mode !== 'chamber' || s.page === 'dateTime' || s.page === 'group' && s.cursor === 0
    )) render()
  }
  return {
    draw(delta) {
      slide = Date.now() + state().interval * 1000
      render(delta)
    },
    watch(active) {
      clearInterval(timer)
      if (active) timer = setInterval(update, 50)
    },
  }
}
