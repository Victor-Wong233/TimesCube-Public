import { gallery, galleryImports, widgetLists } from './menu/gallery.js'
import { orderPhotos, captureTime } from './photo-order.js'
import { provision } from './setup/flow.js'
import '@fontsource-variable/inter'
import './style.css'
import './menu/font.css'
import oppoNotice from './menu/vibe-assets/fonts/opposans4/OPPO-LICENSE.txt?raw'
import chickNotice from './menu/vibe-assets/fonts/pomodoro/NOTICE.txt?raw'
import './chamber.css'
import './product.css'
import { resourceHit } from './menu/library.js'
import { createMenuMotion } from './menu/motion.js'
import { onAssetReady } from './menu/vibe.js'
import { startSetup, tick, clockDate, quickIndex, quickTiming } from './model.js'
import { toolAlert, leaveTool } from './utilities/index.js'
import { languageCodes, targetAt, swipeSteps, installed, faceNames } from './menu/geometry.js'
import { initLocales, uiLanguage, lcdLanguage, ui } from './locale/index.js'
import { initPhone } from './lan/panel.js'
import { initRuler } from './ruler/index.js'
import { initConsole } from './console/index.js'
import { initStudio } from './studio/index.js'
import { rotary, dialMotion, shortcut, verticalList, tapDisplay } from './model.js'
import { playClip, frame } from './movies.js'
import { lightButton, lightKeyboard } from './menu/light-key.js'
import { rgbFrame } from './menu/rgb.js'
import { effectName, lightModes } from './menu/items.js'
import { scenes, clips, rgbZones } from './model.js'
import {
  createElement,
  Ruler,
  Workflow,
  Languages,
  QrCode,
  Ellipsis,
  SlidersHorizontal,
  LayoutGrid,
  Trash2,
  Activity,
  Sun,
  Download,
  PanelTop,
  Move3d,
  Info,
  Keyboard,
  Maximize,
  Minimize,
  Box,
  RectangleVertical,
  PanelRightClose,
  PanelRightOpen,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Scan,
  Clock3,
  Image as Photo,
  RotateCcw,
  Undo2,
  Power,
  X,
  Check,
  Layers,
  Bot,
  Sprout,
  SquareDashed,
  Fish,
  Trees,
  Pause,
  Play,
} from 'lucide'
import { clamp, createState, defaults, profiles, presets, input, widthFor } from './model.js'
import { drawFace, drawPhoto, paint } from './render.js'

const $ = (id) => document.getElementById(id)
const icons = {
  Ruler,
  Workflow,
  Languages,
  QrCode,
  Ellipsis,
  SlidersHorizontal,
  LayoutGrid,
  Trash2,
  Activity,
  Sun,
  PanelTop,
  Move3d,
  Download,
  Info,
  Keyboard,
  Maximize,
  Box,
  RectangleVertical,
  PanelRightClose,
  Layers,
  Bot,
  Sprout,
  SquareDashed,
  Fish,
  Trees,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Scan,
  Clock3,
  Image: Photo,
  RotateCcw,
  Undo2,
  Power,
  X,
}
const icon = (data) => createElement(data, { 'aria-hidden': 'true' })
document.querySelectorAll('[data-icon]').forEach((i) => i.replaceWith(icon(icons[i.dataset.icon])))
const key = 'timescube:v1'
let saved = {}
try {
  saved = JSON.parse(localStorage.getItem(key)) || {}
} catch {}
// Older builds saved false even when the grid switch had never been touched.
if (saved.gridRevision !== 1) saved.pixelGrid = true
const query = new URLSearchParams(location.search)
const preview = query.get('preview')
const setupPreview = preview === 'setup'
// A v1 record without a setup marker belongs to an existing user.
if (saved && typeof saved === 'object' && !Object.hasOwn(saved, 'welcomed') && Object.hasOwn(saved, 'mode'))
  saved.welcomed = true
const sundialPreview = preview === 'sundial'
let s = createState(
  setupPreview ? {} : sundialPreview ? { mode: 'faces', face: profiles.indexOf('日晷'), size: 65 } : saved,
)
// The demo always opens on an illuminated, self-contained cover, even after an empty chamber.
if (preview === 'home' || (!location.search && (!saved.mode || s.mode !== 'faces'))) {
  s.mode = 'faces'
  if (saved.mode && saved.mode !== 'faces') s.face = profiles.indexOf('暮峰')
  s.screenBrightness ||= defaults.screenBrightness
}
let coastApplied = saved.simulatorCoastDefaultApplied === true
if ((!coastApplied && (!preview || preview === 'home' || preview === 'faces') && !query.has('review') && !query.has('tool')) || preview === 'coast') {
  const previous = saved.mode === 'faces' ? [s.face, ...s.recent.split(',')] : []
  s.recent = [...new Set(['18', ...previous.map(String)])].join(',')
  Object.assign(s, { mode: 'faces', face: 18, on: true, screenAwake: true })
  coastApplied = true
}
const previews = ['faces', 'albums', 'lights', 'tools', 'settings']
const previewIndex = previews.indexOf(preview)
const photoPreview = preview === 'photo-face'
const menuPreview = photoPreview || preview === 'menu' || previewIndex >= 0
if (setupPreview) s.deviceLanguage = 'zh-Hans'
if (
  setupPreview ||
  (!s.welcomed && !preview && !query.has('review') && !query.has('tool') && !query.has('view'))
)
  startSetup(s)
if (menuPreview) {
  s.shell = false
  s.page = 'menu'
  s.cursor = Math.max(0, previewIndex)
  if (previewIndex >= 0) input(s, 'enter')
  if (photoPreview) {
    Object.assign(s,{mode:'faces',face:12,page:'show',on:true,screenAwake:true})
    input(s,'enter')
  }
}
const motion = createMenuMotion(drawLCD)
const load = (src) => Object.assign(new Image(), { src })
const album = load('/art/album.png')
const samples = ['暮峰', '花火', '潮汐'].map((name, slice) => ({ img: album, name, slice, received: slice, captured: [2, 0, 1][slice], shuffle: [1, 2, 0][slice] }))
let photoSequence = 0, sortedBy = ''
let imported = []
const art = { privatePhotos: widgetLists(), samples, imported, photos: samples, orbit: load('/art/orbit.png'), frame }
let paused = false
const space = () => s.mode === 'chamber'
function optionGroup(id, key) {
  Array.from($(id).children).forEach((button, i) => {
    button.onclick = () => {
      s[key] = i
      selectContent('chamber')
    }
  })
}
optionGroup('props', 'prop')
optionGroup('scenes', 'scene')
$('displayProp').onchange = (e) => {
  delete s.quick
  s.prop = Number(e.target.value)
  sync()
}
if (import.meta.env.DEV)
  Promise.all(
    ['betta', 'goldfish', 'shark'].map(
      async (key) => (await fetch('/chamber-video/' + key + '.webm', { method: 'HEAD' })).ok,
    ),
  )
    .then((available) => {
      if (!available.every(Boolean)) return
      scenes.push(...clips)
      $('clips').hidden = false
      Array.from($('clips').children).forEach((el, i) => {
        el.onclick = () => {
          s.scene = i + 3
          s.clock = false
          paused = false
          selectContent('chamber')
        }
      })
      sync()
    })
    .catch(() => {})
$('cutout').onchange = (e) => {
  s.cutout = e.target.checked
  sync()
}
for (const key of ['size', 'heading'])
  $(key).oninput = (e) => {
    s[key] = Number(e.target.value)
    sync()
  }
$('clock').onchange = (e) => {
  delete s.quick
  s.clock = e.target.checked
  sync()
}
$('play').onclick = () => {
  paused = !paused
  sync()
}
function chamberUI() {
  $('chamber').setAttribute('aria-pressed', space())
  $('contents').hidden = !space()
  $('library').hidden = space()
  const assembled = layers || s.shell
  $('propRow').hidden = !orbit && !assembled
  $('displayProp').value = s.prop
  device.classList.toggle('with-prop', assembled)
  device.classList.toggle('clear-pane', assembled)
  device.classList.toggle(
    'ips-preview',
    assembled && (!space() || s.page !== 'show' || (s.scene >= 3 && !s.cutout)),
  )
  playClip(space() ? s.scene - 3 : -1, !paused && s.on && s.screenAwake && s.page === 'show', () =>
    paintNow(),
  )
  if (!space()) return
  $('cutoutRow').hidden = s.scene < 3
  $('cutout').checked = s.cutout
  Array.from($('clips').children).forEach((el, i) => el.setAttribute('aria-pressed', s.scene === i + 3))
  $('clock').checked = s.clock
  $('play').hidden = !s.scene
  $('play').title = paused ? '播放动画' : '暂停动画'
  $('play').replaceChildren(icon(paused ? Play : Pause))
  for (const [id, key] of [
    ['props', 'prop'],
    ['scenes', 'scene'],
  ])
    Array.from($(id).children).forEach((el, i) => el.setAttribute('aria-pressed', i === s[key]))
  for (const key of ['size', 'heading']) {
    const el = $(key)
    el.value = s[key]
    el.disabled = !s.prop
    el.style.setProperty(
      '--level',
      ((s[key] - Number(el.min)) / (Number(el.max) - Number(el.min))) * 100 + '%',
    )
    el.nextElementSibling.value = s[key] + (key === 'size' ? '%' : '°')
  }
}
const viewport = $('viewport'),
  device = $('device'),
  dialog = $('details')
s.shell = false
let orbit = false,
  product
let customZoom = null,
  scale,
  slide,
  noticeTimer,
  focusing = false,
  panX = 0,
  panY = 0
let cards = [],
  layers = false,
  studio,
  dock,
  session
const ruler = initRuler({
  getLang: uiLanguage,
  getPhysical: () => s.physical,
  apply: ({ physical, zoom: value }) => {
    s.physical = physical
    $('screen').click()
    zoom(value)
    sync()
  },
})
const hasDialog = () => !!document.querySelector('dialog[open]')
function notify(msg) {
  $('notice').textContent = msg
  $('notice').hidden = false
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => ($('notice').hidden = true), 2600)
}
function drawLCD(date = new Date()) {
  const canvas = $('lcd')
  paint(canvas, s, art, date, motion)
  canvas.dataset.page = s.page
  canvas.dataset.quick = s.quick ? String(quickIndex(s)) : ''
  canvas.dataset.setupStep = s.page === 'setup' ? s.setup.step : ''
  canvas.dataset.tool = s.tool?.route ?? ''
  canvas.dataset.choice = String(s.choice)
  canvas.dataset.focus = String(s.setup?.focus ?? s.tool?.focus ?? s.choice)
  canvas.dataset.menuCursor = String(s.cursor)
  canvas.dataset.menuSettled = String(motion.settled)
  product?.paint()
}
function paintNow(redrawCards = true) {
  const date = new Date()
  drawLCD(date)
  if (s.quick || (!redrawCards && s.mode === 'photos')) return
  cards.forEach((tile, i) => {
    const c = tile.querySelector('canvas').getContext('2d')
    c.save()
    c.scale(0.4, 0.4)
    if (s.mode === 'faces') drawFace(c, installed(s)[i], clockDate(s, date), art, s)
    else drawPhoto(c, art.photos[i], 'cover', s.pixelGrid)
    c.restore()
  })
}
function selectContent(mode, i) {
  delete s.quick
  if (s.page === 'tool') leaveTool(s)
  s.feedback = ''
  delete s.setup
  s.mode = mode
  s.page = 'show'
  s.on = true
  s.screenAwake = true
  if (i !== undefined) s[mode === 'faces' ? 'face' : 'photo'] = i
  sync()
}
function library() {
  chamberUI()
  const faces = s.mode === 'faces'
  $('faces').setAttribute('aria-pressed', faces)
  $('photos').setAttribute('aria-pressed', s.mode === 'photos')
  $('uploadWidget').hidden = !faces || s.face < 13 || (s.face === 18 && !art.privatePhotos[s.photoFlow?.slot])
  if (space()) {
    cards = []
    return
  }
  const ids = installed(s)
  const labels = faces ? ids.map((id) => faceNames[id]) : art.photos.map((p) => p.name)
  const selected = faces ? ids.indexOf(s.face) : s.photo
  $('title').textContent = faces ? '表盘样式' : '照片图库'
  $('count').textContent =
    String(selected + 1).padStart(2, '0') + ' / ' + String(labels.length).padStart(2, '0')
  $('album').hidden = faces
  $('source').hidden = faces || !imported.length
  $('mine').setAttribute('aria-pressed', art.photos === imported)
  $('samples').setAttribute('aria-pressed', art.photos === samples)
  $('remove').hidden = art.photos !== imported
  if ($('cards').dataset.mode !== s.mode || cards.length !== labels.length) {
    $('cards').dataset.mode = s.mode
    $('cards').dataset.imported = String(art.photos === imported && !faces)
    cards = labels.map((title, i) => {
      const tile = document.createElement('button')
      const name = document.createElement('span')
      const canvas = document.createElement('canvas')
      canvas.width = 240
      canvas.height = 410
      name.textContent = title
      tile.title = title
      tile.append(canvas, icon(Check), name)
      tile.onclick = () => selectContent(s.mode, faces ? ids[i] : i)
      return tile
    })
    $('cards').replaceChildren(...cards)
  }
  cards.forEach((el, i) => el.setAttribute('aria-pressed', i === selected))
}
function showRgb(frame) {
  const strips = $('rgbSample').children
  for (const [i, key] of rgbZones.entries()) {
    device.style.setProperty('--' + key, frame[i])
    strips[[0, 2, 3, 1][i]].style.backgroundColor = frame[i]
  }
}
// Drive only the four lenses and their reflections, independently of the LCD and the photo timer.
setInterval(() => {
  if (document.hidden || !s.on || !s.baseLight || !s.baseMode || !s.baseBrightness) return
  const frame = rgbFrame(s, performance.now())
  showRgb(frame)
  product?.animateBase(s, frame)
}, 1000 / 24)
function light() {
  const on = s.screenAwake && s.on
  device.style.setProperty('--lamp', presets[s.color])
  $('light').checked = on
  $('light').disabled = !s.on
  $('baseLight').checked = s.baseLight
  device.style.setProperty('--base-gain', s.on && s.baseLight ? s.baseBrightness / 100 : 0)
  $('rgbLabel').textContent = ui(lightModes[s.baseMode]) + ' · ' + ui(effectName(s))
  $('rgbSample').style.opacity = s.on && s.baseLight ? s.baseBrightness / 100 : 0
  showRgb(rgbFrame(s, performance.now()))
  const brightness = $('baseBrightness')
  brightness.disabled = !s.baseLight
  brightness.value = s.baseBrightness
  brightness.style.setProperty('--level', s.baseBrightness + '%')
  brightness.nextElementSibling.value = s.baseBrightness + '%'
  // Both emitters use the same drive value, even for the flat fallback.
  for (const id of ['top', 'bottom']) device.style.setProperty('--' + id, on ? s.screenBrightness / 100 : 0)
  const screen = $('screenBrightness')
  screen.value = s.screenBrightness
  screen.style.setProperty('--level', s.screenBrightness + '%')
  screen.nextElementSibling.value = s.screenBrightness + '%'
  screen.disabled = !s.screenAwake
  Array.from($('colors').children).forEach((el, i) => {
    el.setAttribute('aria-pressed', i === s.color)
    el.disabled = !s.screenAwake
  })
}
$('baseLight').onchange = (e) => {
  s.baseLight = e.target.checked
  sync()
}
$('baseBrightness').oninput = (e) => {
  s.baseBrightness = Number(e.target.value)
  sync()
}
presets.forEach((p, i) => {
  const button = document.createElement('button')
  button.style.setProperty('--tint', p)
  button.title = ['琥珀', '暖白', '冷白', '薄荷', '冰蓝', '薰衣草', '樱粉'][i]
  button.onclick = () => {
    s.color = i
    sync()
  }
  $('colors').append(button)
})
function layout() {
  const w = widthFor(s.physical),
    W = layers ? 1140 : s.shell ? 828 : w,
    H = layers ? 1420 : s.shell ? 1550 : 1024
  const vw = viewport.clientWidth,
    vh = viewport.clientHeight
  scale = customZoom ?? Math.min(vw / W, vh / H)
  const x = Math.max(0, (W * scale - vw) / 2),
    y = Math.max(0, (H * scale - vh) / 2)
  panX = clamp(panX, -x, x)
  panY = clamp(panY, -y, y)
  const angle = Number($('angle').value)
  $('angle').style.setProperty('--level', ((angle + 65) / 130) * 100 + '%')
  device.style.transform =
    'translate(' +
    panX +
    'px,' +
    panY +
    'px) scale(' +
    scale +
    ')' +
    (layers ? ' rotateX(-10deg) rotateY(' + angle + 'deg)' : '')
  device.style.setProperty('--w', w + 'px')
  $('stage').style.setProperty('--offset', Math.min(vw / 2 + 26, (W * scale) / 2 + 70) + 'px')
  $('stage').classList.toggle('large', x + y > 0)
  $('zoom').textContent = Math.round(100 * scale) + '%'
  $('minus').disabled = scale <= Math.min(0.15, 1 / devicePixelRatio)
  $('plus').disabled = scale >= Math.max(4, 4 / devicePixelRatio)
  ruler.refresh({ physical: s.physical, zoom: customZoom, screen: !orbit && !layers && !s.shell })
}
function zoom(value) {
  customZoom =
    value === null
      ? null
      : clamp(value, Math.min(0.15, 1 / devicePixelRatio), Math.max(4, 4 / devicePixelRatio))
  panX = panY = 0
  layout()
}
function sharedBook() {
  return s.photoBooks?.[s.face === 18 ? 'coast-left' : 12]
}
function schedule() {
  clearTimeout(slide)
  const book = sharedBook()
  const roll = book && (gallery(s,book.album) ?? art[book.album])
  if (s.mode==='faces' && (s.face===12 || s.face===18) && book?.photo===null && s.interval && !s.quick &&
      s.on && s.screenAwake && s.page==='show' && !hasDialog() && roll?.length>1) {
    slide=setTimeout(()=>{
      s.slideIndex=((s.slideIndex || 0)+1)%roll.length
      drawLCD()
      schedule()
    },s.interval*1000)
  }
  if (s.interval && s.mode === 'photos' && s.on && s.screenAwake && s.page === 'show' && !hasDialog())
    slide = setTimeout(() => send('turn', 1, true), s.interval * 1000)
}
// Retarget from the current quick-switch position without pausing frame delivery.
let quickFrame, quickTimer
function updateQuick() {
  cancelAnimationFrame(quickFrame)
  clearTimeout(quickTimer)
  const q = s.quick
  if (!q) return
  const refresh = () => {
    if (s.quick !== q) return
    const age = Date.now() - q.started
    if (tick(s)) {
      sync()
      return
    }
    if (!q.reduced && !q.applied && age < quickTiming.settle) {
      drawLCD()
      quickFrame = requestAnimationFrame(refresh)
    }
  }
  const until = q.started + quickTiming.settle + (q.applied ? quickTiming.linger : 0)
  quickTimer = setTimeout(refresh, Math.max(0, until - Date.now()))
  if (!q.applied && !q.reduced && q.from !== q.focus) quickFrame = requestAnimationFrame(refresh)
}
function sync() {
  updateQuick()
  // Dropping the old array also isolates any decode still in flight.
  if (s.discardImports) {
    imported = []
    art.privatePhotos = widgetLists()
    delete s.discardImports
    cards = []
  }
  if (s.removedImports) {
    const ids=new Set(s.removedImports)
    for(let i=imported.length-1;i>=0;i--) if(ids.has('local-'+imported[i].received)) removeImported(i)
    delete s.removedImports
    cards=[]
  }
  if (s.removeAlbum) {
    imported = []
    if(s.photoBooks[12]?.album==='imported') delete s.photoBooks[12]
    delete s.removeAlbum
    cards = []
  }
  if (s.removeIndex !== undefined) {
    imported.splice(s.removeIndex, 1)
    delete s.removeIndex
    cards = []
  }
  if (sharedBook() !== s.lastBook) {
    s.lastBook=sharedBook()
    s.slideIndex=0
  }
  const sort = [s.photoOrder, s.reverseOrder, imported.length, photoSequence].join('/')
  if (sortedBy !== sort) {
    const active = s.source === 'imported' ? imported : samples
    const current = active[s.photo]
    const shared = s.photoBooks?.[12]
    const selected = shared && ['samples','imported'].includes(shared.album) && shared.photo != null && (shared.album==='samples'?samples:imported)[shared.photo]
    for (const list of [samples, imported]) orderPhotos(list, s)
    if(selected) shared.photo = (shared.album==='samples'?samples:imported).indexOf(selected)
    if (current) s.photo = active.indexOf(current)
    cards = []
    sortedBy = sort
  }
  s.importCount = imported.length
  s.importBytes = imported.reduce((sum, file) => sum + file.bytes, 0)
  for (const [id,list] of Object.entries(art.privatePhotos)) {
    s.privateCounts[id] = list.length
    for(const file of list) s.importBytes += file.bytes || 0
  }
  art.imported = imported
  galleryImports(s,imported)
  for (const slot of [12,'coast-left']) {
    const binding = s.photoBooks[slot]
    const roll = binding && gallery(s,binding.album)
    if (roll && binding.photo !== null) {
      if (binding.photoId) binding.photo = roll.findIndex(p=>p.id===binding.photoId)
      if (roll[binding.photo]) binding.photoId = roll[binding.photo].id
      else delete s.photoBooks[slot]
    }
  }
  const selectedAlbum=gallery(s,s.source)
  const list = selectedAlbum?.length ? selectedAlbum : s.source === 'imported' && imported.length ? imported : samples
  if(s.photo>=list.length && s.mode==='photos') s.photo=0
  if (art.photos !== list) cards = []
  art.photos = list
  motion.update(s)
  library()
  light()
  const fixedFront = !orbit && !layers && s.shell && !$('orbit').disabled
  const useModel = orbit || fixedFront
  $('stage').classList.toggle('orbit', useModel)
  $('stage').classList.toggle('fixed-front', fixedFront)
  const touch = matchMedia('(pointer:coarse)').matches
  $('orbitHint').querySelector('span').textContent = fixedFront
    ? touch
      ? '滑动切换 · 双指缩放'
      : '横滑或滚轮切换内容'
    : touch
      ? '单指旋转 · 双指缩放'
      : '拖动旋转 · 滚轮缩放'
  $('product').setAttribute(
    'aria-label',
    fixedFront ? 'TimesCube 正面，横向滑动切换内容' : 'TimesCube 3D 整机，拖动旋转，双指缩放',
  )
  $('orbit').setAttribute('aria-pressed', orbit)
  $('whole').setAttribute('aria-pressed', !orbit && !layers && s.shell)
  $('screen').setAttribute('aria-pressed', !orbit && !layers && !s.shell)
  $('layers').setAttribute('aria-pressed', layers)
  $('crop').value = s.crop
  if (s.interval && !$('interval').querySelector('option[value="' + s.interval + '"]')) {
    $('interval').add(new Option(s.interval + ' s', s.interval))
  }
  $('interval').value = s.interval
  $('stamp').checked = s.stamp
  $('stage').classList.toggle('layers', layers)
  device.classList.toggle('bare', !layers && !s.shell)
  device.classList.toggle('asleep', !s.on)
  $('knob').style.setProperty('--angle', (s.turns * 360) / rotary.detents + 'deg')
  layout()
  if (!useModel && (layers || s.shell))
    art.scene?.physical($('matter'), s, layers ? Number($('angle').value) : 0)
  product?.update(s, useModel, fixedFront)
  paintNow()
  schedule()
  studio?.reflect(s)
  dock?.reflect(s)
  $('appNetwork').checked = s.setup?.step !== 'appWifi' && Boolean(s.networkName)
  $('nearbyCount').value = String(s.scanCount)
  $('nearbyCount').disabled = !!s.setup?.scanning
  if (sundialPreview || menuPreview || setupPreview || session) return
  persist()
}
function persist() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify(
        Object.fromEntries(
          ['simulatorCoastDefaultApplied', 'gridRevision', ...Object.keys(defaults)]
            .filter((k) => k !== 'photo')
            .map((k) => {
              if (k === 'simulatorCoastDefaultApplied') return [k, coastApplied]
              if (k === 'photoBooks') {
                // Uploaded photos are session-only. Never restore their index as a sample.
                return [k, Object.fromEntries(Object.entries(s.photoBooks).filter(([id,book]) =>
                  id === '12' || id === 'coast-left' ? book.album !== 'imported' && !book.photoId?.startsWith('local-') : !art.privatePhotos[id]?.[book.photo]?.bytes))]
              }
              return [k, k === 'gridRevision' ? 1 : s[k]]
            }),
        ),
      ),
    )
  } catch {}
}
function send(action, delta = 1, automatic = false) {
  const language = input(s, action, delta, art.photos.length)
  if (action === 'turn' && s.page === 'group' && s.cursor === 0) motion.update(s, delta)
  if (!automatic) dock?.log(action, delta, s)
  studio?.pulse(action, delta)
  applyInput(language)
}
function applyInput(language) {
  if (language) changeLanguage('lcd', language, !session && !setupPreview && !(s.page === 'setup' && (menuPreview || sundialPreview)))
  else sync()
}
const rowAt = (x, y) => resourceHit(s, x, y, motion.cursor) ?? targetAt(s, x, y, motion.cursor)
function handleTap(x, y) {
  applyInput(tapDisplay(s, x, y, motion.cursor))
}
$('faces').onclick = () => selectContent('faces')
$('chamber').onclick = () => selectContent('chamber')
$('photos').onclick = () => selectContent('photos')
function showAlbum(list, index = 0) {
  s.source = list === imported ? 'imported' : 'samples'
  art.photos = list
  cards = []
  selectContent('photos', index)
}
$('mine').onclick = () => showAlbum(imported)
$('samples').onclick = () => showAlbum(samples)
$('remove').onclick = () => {
  removeImported(s.photo)
  if (imported.length) showAlbum(imported, Math.min(s.photo, imported.length - 1))
  else showAlbum(samples)
}
function removeImported(index) {
  imported.splice(index,1)
  const book=s.photoBooks[12]
  if (book?.album!=='imported') return
  if (!imported.length) delete s.photoBooks[12]
  else if (book.photo!=null) book.photo=Math.min(imported.length-1,book.photo-Number(book.photo>index))
}
let uploadId
$('import').onclick = () => { uploadId=null; $('files').click() }
$('uploadWidget').onclick = () => { uploadId=s.face === 18 ? s.photoFlow?.slot : s.face; $('files').click() }
$('files').onchange = async (e) => {
  const files = Array.from(e.target.files)
  e.target.value = ''
  $('import').disabled = true
  $('remove').disabled = true
  const id=uploadId
  const target = id ? art.privatePhotos[id] : imported
  const first = target.length
  let failed = 0
  for (const file of files) {
    if (!/^image\/(png|jpeg|webp|avif)$/.test(file.type)) {
      failed++
      continue
    }
    const url = URL.createObjectURL(file)
    try {
      const img = load(url)
      await img.decode()
      const ratio = Math.min(1, 2048 / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * ratio))
      canvas.height = Math.max(1, Math.round(img.height * ratio))
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      target.push({ img: canvas, bytes: file.size, received: ++photoSequence,
        captured: await captureTime(file), shuffle: Math.random(), name: file.name.replace(/\.[^.]+$/, '') })
    } catch {
      failed++
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  if (id && target === art.privatePhotos[id] && target.length>first) {
    if (target[0]?.id) {
      target.splice(0, first)
      delete s.photoBooks[id]
    }
    cards=[]
    sync()
  }
  if (target === imported && target.length > first) showAlbum(target, first)
  $('import').disabled = false
  $('remove').disabled = false
  if (failed) notify('有 ' + failed + ' 张照片无法读取')
}
$('crop').onchange = (e) => {
  s.crop = e.target.value
  sync()
}
$('interval').onchange = (e) => {
  s.interval = Number(e.target.value)
  sync()
}
$('stamp').onchange = (e) => {
  s.stamp = e.target.checked
  sync()
}
$('appNetwork').onchange = (e) => {
  provision(s, e.target.checked ? 'Divoom' : '')
  sync()
}
$('nearbyCount').onchange = (e) => {
  s.scanCount = Number(e.target.value)
}
$('light').onchange = () => send('side')
$('screenBrightness').oninput = (e) => {
  s.screenBrightness = Number(e.target.value)
  sync()
}
$('reset').onclick = () => {
  s = createState({
    welcomed: s.welcomed,
  })
  if (!s.welcomed && s.page === 'show' && (setupPreview || !preview)) startSetup(s)
  product?.home()
  orbit = false
  s.shell = false
  paused = false
  layers = false
  $('angle').value = -40
  zoom(null)
  sync()
  notify('已恢复默认设置，导入照片已保留')
}
$('angle').oninput = () => {
  layout()
  art.scene?.physical($('matter'), s, Number($('angle').value))
}
for (const id of ['screen', 'orbit', 'whole', 'layers']) {
  const button = $(id)
  function selectView() {
    orbit = id === 'orbit'
    layers = id === 'layers'
    if (!layers && !orbit) s.shell = id === 'whole'
    zoom(null)
    sync()
  }
  // A touch immediately following a swipe may end without a synthetic click.
  // Limit direct selection to taps ending inside their original control.
  let touch
  button.onpointerdown = (e) => {
    if (e.isPrimary && e.pointerType === 'touch') touch = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  button.onpointercancel = () => {
    touch = null
  }
  button.onpointerup = (e) => {
    if (touch?.id !== e.pointerId) return
    const start = touch
    touch = null
    if (
      Math.hypot(start.x - e.clientX, start.y - e.clientY) < 9 &&
      button.contains(document.elementFromPoint(e.clientX, e.clientY)) &&
      !button.disabled
    )
      selectView()
  }
  button.onclick = () => {
    if (button.getAttribute('aria-pressed') !== 'true' || (id === 'whole' && $('orbit').disabled))
      selectView()
  }
}
$('minus').onclick = () => zoom(scale - 0.05)
$('plus').onclick = () => zoom(scale + 0.05)
$('fit').onclick = () => zoom(null)
$('zoom').onclick = () => zoom(customZoom === 1 ? null : 1)
function focus() {
  focusing = !focusing
  document.body.classList.toggle('focus', focusing)
  $('focus').replaceChildren(icon(focusing ? PanelRightOpen : PanelRightClose))
  $('focus').title = focusing ? '显示控制栏' : '专注预览'
}
$('focus').onclick = focus
$('export').onclick = () => {
  drawLCD()
  $('lcd').toBlob((blob) => {
    if (!blob) return notify('画面导出失败')
    const a = document.createElement('a')
    a.download = 'TimesCube-' + Date.now() + '.png'
    a.href = URL.createObjectURL(blob)
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  })
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    focus()
  }
}
document.onfullscreenchange = () => {
  $('full').replaceChildren(icon(document.fullscreenElement ? Minimize : Maximize))
  $('full').title = document.fullscreenElement ? '退出全屏' : '全屏'
}
$('next').onclick = () => send('turn', 1)
$('prev').onclick = () => send('turn', -1)
$('back').onclick = () => send('back')
$('power').onclick = () => send('power')
lightButton($('side'), send)
const lampKeyboard = lightKeyboard(document, send)
let lastWheel = 0
device.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || !e.deltaY) return
    e.preventDefault()
    if (performance.now() - lastWheel < 110) return
    lastWheel = performance.now()
    send('turn', e.target.closest('#knob') ? -Math.sign(e.deltaY) : Math.sign(e.deltaY))
  },
  { passive: false },
)

function screenPoint(e) {
  const rect = $('lcd').getBoundingClientRect()
  return [((e.clientX - rect.left) * 600) / rect.width, ((e.clientY - rect.top) * 1024) / rect.height]
}
function drag(target, knob) {
  let start
  target.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    target.setPointerCapture(e.pointerId)
    start = { x: e.clientX, y: e.clientY, panX, panY, moved: false, row: rowAt(...screenPoint(e)) }
  }
  target.onpointermove = (e) => {
    if (!start || !e.isPrimary) return
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y
    if (Math.hypot(dx, dy) >= 6) start.moved = true
    if (knob) {
      const steps = dialMotion(start, dx, dy)
      if (steps) send('turn', steps)
    } else if ($('stage').classList.contains('large')) {
      panX = start.panX + dx
      panY = start.panY + dy
      layout()
    }
  }
  target.onpointercancel = () => {
    start = null
  }
  target.onpointerup = (e) => {
    if (!start || !e.isPrimary) return
    if (!knob && $('rulerCard') && !$('rulerCard').hasAttribute('hidden')) {
      start = null
      return
    }
    const dx = e.clientX - start.x
    if (!start.moved) {
      if (knob) send('enter')
      else {
        const point = screenPoint(e)
        if (start.row === rowAt(...point)) handleTap(...point)
      }
    } else if (!knob && !$('stage').classList.contains('large')) {
      const dy = e.clientY - start.y
      if (Math.abs(dx) > Math.max(32, Math.abs(dy))) send('turn', -Math.sign(dx))
      else if (verticalList(s) && Math.abs(dy) > Math.max(32, Math.abs(dx))) {
        const steps = swipeSteps(s, -Math.sign(dy))
        if (steps) send('turn', steps)
      }
    }
    start = null
  }
}
drag($('knob'), true)
drag($('display'), false)
$('knob').onclick = (e) => {
  if (e.detail === 0) send('enter')
}
document.addEventListener('keydown', (e) => {
  if (hasDialog() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.target.matches('input,select,textarea') && e.key !== 'Escape') return
  if (e.key === 'Escape' && focusing) {
    focus()
    return
  }
  if (
    e.key === 'Enter' &&
    e.target.matches('button:focus-visible,summary:focus-visible') &&
    e.target.dataset.keyboard === 'tab'
  )
    return
  const op = shortcut(s, e.key.length === 1 ? e.key.toLowerCase() : e.key)
  if (op) {
    e.preventDefault()
    if (op[0] === 'lamp') return lampKeyboard(e)
    if (!e.repeat || ['turn', 'dim'].includes(op[0])) send(...op)
  }
})
let tabFocus = false
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') tabFocus = true
})
document.addEventListener('pointerdown', () => {
  tabFocus = false
})
document.addEventListener('focusin', (e) => {
  e.target.dataset.keyboard = tabFocus ? 'tab' : ''
})

function help(html) {
  dialog.querySelector('article').innerHTML = html
  dialog.showModal()
  schedule()
}
dialog.querySelector('.close').onclick = () => dialog.close()
dialog.onclose = schedule
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
$('guide').onclick = () =>
  help(`<h1>操作指南</h1>
  <p>在 3D 整机上拖动旋转，滚轮或双指缩放。点机身按键、按压或拖动主旋钮进行操作。视角菜单可看六面，弯箭头恢复初始角度。</p>
  <p>在表盘或照片下方切换「舱内实物」。浅色区域会透出受光的摆件与后壁，深色区域遮光更多。切到「屏幕」可查看原图。</p>
  <p>在正面或屏幕视图中滚动、横向滑动切换内容。按下主旋钮进入菜单，转动选择，再按下确认。</p>
  <p>「底座 RGB 氛围灯」独立于舱内照明。切换 3D 整机的「视角」到「底部」，可分别查看前、后、左、右四条灯。</p>
  <dl><dt>切换 / 选择</dt><dd>← &nbsp; →　或拖动旋钮</dd><dt>菜单 / 确认</dt><dd>Enter　或点按屏幕</dd>
  <dt>返回</dt><dd>Esc　或左侧返回键</dd><dt>灯光键</dt><dd>L · <span>短按</span> <span>切换灯效</span> / <span>长按</span> 800 ms <span>开关</span> RGB</dd>
  <dt>侧旋钮</dt><dd>[ ] · <span>屏幕亮度</span> / S · <span>息屏 / 唤醒</span></dd>
  <dt>息屏 / 唤醒</dt><dd>P　或橙色电源键</dd><dt>原始比例</dt><dd>点按缩放百分比</dd></dl>
  <p>放大至超出窗口时，拖动画面查看局部。分层模式可调视角，演示屏幕与背板分离及上下照明。间距和透明度仅为概念示意。键盘、触屏和旋钮映射均为模拟器方案。</p>`)
$('about').onclick = () => {
  help(`<h1>设备规格</h1><dl><dt>显示</dt><dd>7 英寸 IPS 竖屏</dd><dt>逻辑画布</dt><dd>600 × 1024 px</dd>
  <dt>存储空间</dt><dd>4 Gb</dd><dt>光学概念</dt><dd>背光分离 · 上下打光</dd><dt>用途</dt><dd>表盘与照片 · 无扬声器</dd></dl>
  <p>透显预览假定后壁能漫反射上下灯光。白色区域透光最多，亮度与颜色取决于舱内照明和实物。关灯可对比环境光下的效果。</p>
  <details><summary>OPPO Sans 4.0 · TimesVibe Chick Digits</summary><pre style="white-space:pre-wrap" id="fontTerms"></pre></details>
  <h3>预览比例</h3><div class="segmented"><button id="pixels">原始像素比</button><button id="panel">图纸有效区比</button></div>
  <p>图纸有效区暂按 85.92 × 154.214 mm 估算，切换后画面横向收窄约 4.9%。仅供比对，需样机复核。屏幕模式隐藏外壳与模拟光效。</p>
  <p>3D 机身按 STEP 装配比例重建，提手、装饰和灯带取自概念图。桌面及手机画面均为视觉预览，亮度、透光与实际净空需样机确认。</p>`)
  $('fontTerms').textContent = oppoNotice + '\n' + chickNotice
  for (const id of ['pixels', 'panel']) {
    $(id).setAttribute('aria-pressed', s.physical === (id === 'panel'))
    $(id).onclick = () => {
      s.physical = id === 'panel'
      sync()
      dialog.close()
    }
  }
}
// Review paths run with a disposable state. Returning keeps the user's photos and preferences.
function tryCase(example) {
  if (session) restore()
  delete s.quick
  session = {
    language: lcdLanguage(),
    s,
    paused,
    imported,
    privatePhotos: art.privatePhotos,
    camera: product?.capture(),
    ruler: ruler.suspend(),
    photos: art.photos,
    layers,
    orbit,
    customZoom,
    panX,
    panY,
    dock: dock.trial(example.panel),
    angle: $('angle').value,
    focusing,
  }
  if (focusing) focus()
  paused = false
  s = example.state
  art.privatePhotos=widgetLists()
  imported = []
  art.photos = samples
  cards = []
  if (example.view === 'orbit' && $('orbit').disabled) example.view = 'whole'
  zoom(null)
  $(example.view).click()
  if (example.view === 'orbit') product?.home()
  sync()
}
function restore() {
  if (!session) return
  const prev = session
  session = null
  ;({ s, imported, paused, layers, orbit, customZoom, panX, panY } = prev)
  $('angle').value = prev.angle
  art.privatePhotos=prev.privatePhotos
  art.photos = prev.photos
  cards = []
  if (focusing !== prev.focusing) focus()
  if (orbit && $('orbit').disabled) {
    orbit = false
    s.shell = true
  }
  s.deviceLanguage = prev.language
  if (prev.language !== lcdLanguage()) changeLanguage('lcd', prev.language, false)
  else sync()
  dock.restore(prev.dock)
  if (!ruler.resume(prev.ruler)) zoom(null)
  if (prev.camera) product?.restore(prev.camera)
}
const changeLanguage = initLocales({
  temporaryLCD: setupPreview,
  redraw: (id, save) => {
    if (session && id === 'lcd' && save) session.language = lcdLanguage()
    s.deviceLanguage = lcdLanguage()
    if (s.page === 'setup' && s.setup.step === 'language') startSetup(s)
    if (s.page === 'language') s.choice = languageCodes.indexOf(s.deviceLanguage)
    sync()
  },
})
if (setupPreview) changeLanguage('lcd', 'zh-Hans', false)
let materialFrame
onAssetReady(() => {
  if (!materialFrame)
    materialFrame = requestAnimationFrame(() => {
      materialFrame = 0
      paintNow(s.mode === 'faces')
    })
})
const phone = initPhone({ getLang: uiLanguage })
dock = initConsole({ ui, uiLanguage, lcdLanguage })
studio = initStudio({
  getScene: () => art.scene,
  dock,
  ui,
  uiLanguage,
  lcdLanguage,
  phone,
  ruler,
  send,
  tryCase,
  restore,
  schedule,
})
new ResizeObserver(layout).observe(viewport)
sync()
studio.route()
function control(key, steps, v, u) {
  if (key === 'Swipe') send('turn', steps)
  if (key === 'Back') send('back')
  if (key === 'Power') send('power')
  if (key === 'LampKey') send('lamp')
  if (key === 'LampHold') send('lampHold')
  if (key === 'Knob') send(steps ? 'turn' : 'enter', steps || 1)
  if (key === 'Dimmer') send(steps ? 'dim' : 'side', steps)
  if (key === 'Vertical' && verticalList(s)) send('turn', steps)
  if (key === 'Screen') handleTap(u * 600, v * 1024)
}
function fallback(error) {
  console.warn(error)
  $('seeBase').disabled = true
  $('orbit').disabled = true
  if (orbit || (s.shell && !layers)) $('whole').click()
  notify('3D 机身不可用，正面已切换为简化示意')
}
import('./product.js')
  .then((module) => module.loadProduct($('product'), control, fallback, rowAt))
  .then((view) => {
    product = view
    $('seeBase').disabled = false
    if (session && !session.camera) session.camera = product.capture()
    sync()
  })
  .catch(fallback)
for (const picture of [art.orbit, album]) {
  picture.decode().then(
    () => paintNow(),
    () => notify('示例图片未加载，请刷新页面'),
  )
}
document.fonts.ready.then(() => paintNow())
for (const family of ['OPPO Sans 4.0', 'TimesVibe Chick Digits']) {
  document.fonts.load('500 24px "' + family + '"').then(
    () => drawLCD(),
    () => console.warn('Font unavailable', family),
  )
}
const reducedGlobe = matchMedia('(prefers-reduced-motion: reduce)')
setInterval(() => {
  if (document.hidden || !s.on || !s.screenAwake || reducedGlobe.matches) return
  if (s.page === 'language' || (s.page === 'setup' && ['language','success','appWifi'].includes(s.setup.step))) drawLCD()
}, 50)
setInterval(() => {
  if (document.hidden || !s.on) return
  const before = s.downloads
  const quick = s.quick
  const connecting = s.page === 'setup' && ['success','detail'].includes(s.setup.step)
  if (tick(s)) {
    if ((connecting && s.page !== 'setup') || quick || before !== s.downloads || (s.page === 'setup' && !s.setup.scanning && !['success','detail'].includes(s.setup.step))) sync()
    else drawLCD()
  }
}, 80)
setInterval(() => {
  if (!document.hidden && s.on && toolAlert(s)) {
    s.feedback = '倒计时结束'
    s.until = Date.now() + 3500
    drawLCD()
  }
  if (!document.hidden && s.on && s.page === 'group' && s.cursor === 0) drawLCD()
  if (!document.hidden && s.on && s.page === 'show' && (s.mode === 'faces' || (space() ? s.clock : s.stamp)))
    paintNow(false)
}, 1000)
import('./chamber.js')
  .then(({ createChamber }) => {
    try {
      art.scene = createChamber()
    } catch (error) {
      console.warn(error)
      notify('当前环境不支持 WebGL 2，仍可查看照片、视频与表盘')
    }
    sync()
    $('matter').dataset.ready = String(!!art.scene)
    let previous = 0
    function animate(now) {
      if (
        !document.hidden &&
        space() &&
        s.on &&
        s.page === 'show' &&
        !paused &&
        s.scene &&
        now - previous > 32
      ) {
        art.scene?.advance(Math.min(0.1, (now - previous) / 1000))
        drawLCD()
        previous = now
      } else if (paused || !space() || !s.on) previous = now
      requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate)
  })
  .catch((error) => {
    console.error(error)
    notify('3D 舱景需要 WebGL 2，请检查浏览器硬件加速')
  })
