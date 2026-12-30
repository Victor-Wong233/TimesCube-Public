import { paintPhoto, photoWords } from './menu/photo-flow.js'
import { isPhotoFace } from './menu/items.js'
import { picture, font } from './menu/vibe.js'
import { gallery } from './menu/gallery.js'
import { paintQuick } from './menu/quick-paint.js'
import { wrap, DATE_FORMAT_PATTERNS } from './menu/items.js'
import { nightActive, clockDate } from './model.js'
import { box, text } from './menu/surface.js'
import { libraryPage, paintLibrary } from './menu/library.js'
import { paintTool } from './utilities/index.js'
import { paintSetup } from './setup/index.js'
import { lcd } from './locale/catalog.js'
import { fitPhoto } from './model.js'
import { paintMenu } from './menu/paint.js'
import { calendar, lcdLanguage, dateLine } from './locale/catalog.js'

const tau = 2 * Math.PI
const pad = (n) => String(n).padStart(2, '0')
const type = '"Inter Variable", "Microsoft Yahei", system-ui, sans-serif'
function label(ctx, value, y, size, weight = 400, tracking = 0, color = '#fff', x = 300, maxWidth = 566) {
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = weight + ' ' + size + 'px ' + type
  ctx.letterSpacing =
    (lcdLanguage() === 'th' && tracking > 0
      ? 0
      : lcdLanguage().startsWith('zh')
        ? Math.min(2, tracking)
        : tracking) + 'px'
  const measured = ctx.measureText(value).width
  if (measured > maxWidth) {
    const adjusted = Math.floor((size * maxWidth) / measured)
    ctx.font = weight + ' ' + adjusted + 'px ' + type
  }
  ctx.fillText(value, x, y, maxWidth)
}
function dot(c, x, y, r, fill) {
  c.fillStyle = fill
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function line(c, x, y, u, v, color, w) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
function background(c, fill) {
  c.fillStyle = fill
  c.fillRect(0, 0, 600, 1024)
}
function mist(c, x, y, r, color) {
  const grad = c.createRadialGradient(x, y, 0, x, y, r)
  grad.addColorStop(0, color)
  grad.addColorStop(1, 'transparent')
  background(c, grad)
}
function analog(c, d, light) {
  const ink = light ? '#222129' : '#c2f3ef'
  const accent = light ? '#ff4c18' : '#67ffda'
  c.save()
  c.translate(300, 496)
  c.lineCap = 'round'
  for (let i = 0; i < 120; i++) {
    if (i % 10 || !light) line(c, 0, -260, 0, i % 10 ? -249 : -223, i % 10 ? ink + '88' : ink, i % 10 ? 2 : 7)
    if (light && i % 10 === 0) {
      c.save()
      c.translate(0, -223)
      c.rotate((-i * tau) / 120)
      label(c, i === 0 ? '12' : i / 10, 0, 43, 560, -2, ink, 0)
      c.restore()
    }
    c.rotate(tau / 120)
  }
  for (const [ratio, length, weight, color] of [
    [(d.getHours() + d.getMinutes() / 60) / 12, 125, 20, ink],
    [(d.getMinutes() + d.getSeconds() / 60) / 60, 185, 12, ink],
    [d.getSeconds() / 60, 225, 4, accent],
  ]) {
    c.save()
    c.rotate(ratio * tau)
    line(c, 0, weight === 4 ? 40 : 0, 0, -length, color, weight)
    c.restore()
  }
  dot(c, 0, 0, 11, accent)
  dot(c, 0, 0, 4, '#15171c')
  c.restore()
}
const stars = Array.from({ length: 130 }, (_, i) => [
  ((Math.sin(i * 27) + 1) * 645) % 600,
  ((Math.cos(i * 11) + 1) * 826) % 1024,
  0.6 + (i % 5) / 5,
])
export function drawPhoto(c, asset, crop, pixelGrid = false, frame = 0) {
  background(c, frame === 1 ? '#fff' : '#000')
  if (!asset?.img) return
  const { img, slice } = asset
  const width = img.naturalWidth ?? img.width
  if (!width) return
  const w = slice === undefined ? width : Math.floor(width / 3) - 4
  const h = img.naturalHeight ?? img.height
  const start = slice === undefined ? 0 : Math.round((slice * img.naturalWidth) / 3) + 2
  const [x, y, dw, dh] = fitPhoto(w, h, crop)
  const grid = pixelGrid && w === h && (w === 16 || w === 32)
  c.save()
  if (grid) c.imageSmoothingEnabled = false
  c.drawImage(img, start, 0, w, h, x, y, dw, dh)
  if (grid) {
    const gap = Math.max(1, Math.round(dw / w * 0.06))
    c.fillStyle = 'rgba(0,0,0,.48)'
    for (let i = 1; i < w; i++) {
      c.fillRect(Math.round(x + i * dw / w - gap / 2), y, gap, dh)
      c.fillRect(x, Math.round(y + i * dh / h - gap / 2), dw, gap)
    }
  }
  c.restore()
}

// TimesVibe 786ed105 · PhotoAlbum and photoAlbum.css. Coordinates use the
// 800 × 1280 design grid. Widget crops preserve aspect ratio on the narrower LCD.
const photoLayouts = {
  // background, ink, width, height, centre Y, time Y, date Y, corner, digits, default image
  12: ['#efece5', '#232b2c', 480, 768, 704, 192, 1151, 36, 152, 'coast'],
  13: ['#e8f1ed', '#232b2c', 656, 656, 493, 948, 1095, 36, 152, 'forest'],
  14: ['#f6efdf', '#232b2c', 558, 744, 576, 1075, 140, 12, 152, 'alpine'],
  15: ['#151d29', '#f1f2f4', 736, 414, 865, 330, 554, 36, 220, 'mountain-lake'],
  16: ['#f5e8dd', '#382f29', 704, 528, 640, 196, 1088, 24, 164, 'waterfall'],
  17: ['#19322e', '#f3f3e9', 504, 896, 512, 1066, 1188, 28, 152, 'autumn-river'],
}
const photoTimeFormats = new Map()
function photoTime(c, d, hour24, y, size, family, ink) {
  const locale = lcdLanguage()
  const key = locale + hour24
  if (!photoTimeFormats.has(key)) photoTimeFormats.set(key, new Intl.DateTimeFormat(locale, {
    hour: hour24 ? '2-digit' : 'numeric', minute: '2-digit', hourCycle: hour24 ? 'h23' : 'h12',
  }))
  const parts = photoTimeFormats.get(key).formatToParts(d)
  const digits = parts.filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim()
  const period = parts.find(p => p.type === 'dayPeriod')?.value
  const before = period && parts.findIndex(p => p.type === 'dayPeriod') < parts.findIndex(p => p.type === 'hour')
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = ink
  c.letterSpacing = '0px'
  c.font = '500 27px ' + font
  const side = period ? Math.min(100, c.measureText(period).width) + 12 : 0
  c.font = '500 ' + size * 0.75 + 'px ' + family
  c.letterSpacing = '-5.25px'
  const span = Math.min(560 - side, c.measureText(digits).width)
  c.fillText(digits, 300 + (before ? side : -side) / 2, y, 560 - side)
  if (period) text(c, period, 300 + (before ? -span : span) / 2, y, side - 12, 27, ink, 500)
}
function cropWidget(c, photo, img, cx, cy, width, height) {
  const sw = photo.slice == null ? img.width : Math.floor(img.width / 3) - 4
  const sx = photo.slice == null ? 0 : Math.round(photo.slice * img.width / 3) + 2
  const scale = Math.max(width / sw, height / img.height)
  c.drawImage(img, sx, 0, sw, img.height, cx - sw * scale / 2, cy - img.height * scale / 2, sw * scale, img.height * scale)
}

// TimesVibe 5c0dd5cf · CoastFace / QuickFaceStack. The two widget crops keep
// their aspect ratios. The shared album fills the remaining LCD height.
const coastFrames = [[24, 24, 552, 310.5], [24, 348, 367.5, 652], [405, 829, 171, 171]]
function coastItems(s, art, preview = true) {
  return ['coast-top', 'coast-left', 'coast-right'].map(key => {
    const book = s.photoBooks?.[key]
    const shared = key === 'coast-left'
    const list = shared ? (gallery(s, book?.album ?? 'device') ?? art[book?.album]) : art.privatePhotos?.[key]
    if (!list?.length) return
    const photoId = shared && !book ? 'coast-dog' : book?.photoId
    if (photoId) return list.find(p => p.id === photoId) ?? list[0]
    const index = shared && !preview && book?.photo === null ? s.slideIndex || 0 : book?.photo ?? 0
    return list[index % list.length]
  })
}

function drawCoast(c, d, art, s, preview) {
  background(c, '#fff9ee')
  let ready = true
  coastItems(s, art, preview).forEach((photo, i) => {
    const [x, y, w, h] = coastFrames[i]
    const img = photo?.img
    c.save()
    c.beginPath()
    c.roundRect(x, y, w, h, 13.5)
    c.clip()
    if (img?.width) {
      cropWidget(c, photo, img, x + w / 2, y + h / 2, w, h)
    } else {
      c.fillStyle = '#0001'
      c.fill()
      if (photo) ready = false
    }
    c.restore()
  })
  const locale = lcdLanguage() === 'en' ? 'en-GB' : lcdLanguage()
  const hour = s.hour24 === false ? d.getHours() % 12 || 12 : d.getHours()
  c.fillStyle = '#062947'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '700 151.5px Arial,sans-serif'
  c.letterSpacing = '-3.75px'
  c.fillText(pad(hour), 489, 490, 171)
  c.fillText(pad(d.getMinutes()), 489, 635, 171)
  const date = d.toLocaleDateString(locale, {weekday:'short',month:'short',day:'numeric'}).replace(/,/g,'').toLocaleUpperCase(locale)
  c.font = '700 18.75px Arial,sans-serif'
  c.letterSpacing = '2.25px'
  if (c.measureText(date).width > 171) c.letterSpacing = '0px'
  const width = c.measureText(date).width
  if (width > 171) c.font = '700 ' + Math.floor(18.75 * 171 / width) + 'px Arial,sans-serif'
  c.fillText(date, 490.5, 744, 171)
  if (s.hour24 === false) {
    const period = new Intl.DateTimeFormat(locale, {hour:'numeric',hour12:true}).formatToParts(d).find(p => p.type === 'dayPeriod')
    c.font = '700 16.5px Arial,sans-serif'
    c.letterSpacing = '0.75px'
    c.fillText(period?.value ?? '', 490.5, 779, 171)
  }
  return ready
}

function drawPhotoFace(c, id, d, art, s, preview) {
  if (id === 18) return drawCoast(c, d, art, s, preview)
  const [bg, ink, w, h, cy, ty, dy, corner, digits, initial] = photoLayouts[id]
  const book = s.photoBooks?.[id]
  const key = book?.album ?? 'device'
  const list = id === 12 ? gallery(s, key) ?? art[key] : art.privatePhotos?.[id]
  const index = book?.photo === null && !preview ? s.slideIndex || 0 : book?.photo ?? 0
  const photo = (book ? list?.[index] : list?.find(item => item.name === initial)) ?? list?.[0]
  background(c, bg)
  const width = w * 0.75, height = id === 12 ? width * 1024 / 600 : h * 0.75
  c.save()
  c.beginPath()
  c.roundRect(300 - width / 2, cy * 0.8 - height / 2, width, height, corner * 0.75)
  c.clip()
  c.fillStyle = '#0001'
  c.fill()
  const img = photo?.img
  if (img?.width) {
    cropWidget(c, photo, img, 300, cy * 0.8, width, height)
  } else if (!photo) text(c, photoWords(lcdLanguage())[14], 300, cy * 0.8, width - 30, 24, ink)
  c.restore()
  const size = id === 15 && s.hour24 === false ? 176 : digits
  photoTime(c, d, s.hour24 !== false, ty * 0.8, size, id === 14 ? 'Georgia,serif' : font, ink)
  const date = d.toLocaleDateString(lcdLanguage(), {month:'short', day:'numeric', weekday:'long'})
  c.font = '400 22.5px ' + font
  c.letterSpacing = lcdLanguage().startsWith('zh') ? '5.25px' : '1.5px'
  c.fillText(date, 300, dy * 0.8, 560)
  return !photo || !!img?.width
}

export function drawFace(c, index, d, art, s = {}, preview = true) {
  c.save()
  if (isPhotoFace(index)) {
    const ready = drawPhotoFace(c, index, d, art, s, preview)
    c.restore()
    return ready
  }
  const hr = dialTime(d, s).slice(0, 2),
    min = pad(d.getMinutes())
  const { day, date } = dialDate(d, s)
  const clock = hr + ':' + min
  background(c, '#020306')
  switch (index) {
    case 0:
      if (art.orbit.naturalWidth) c.drawImage(art.orbit, 0, 0, 600, 1024)
      for (const [x, y, r] of stars) if (y < 390 || y > 894) dot(c, x, y, r, '#fff4d588')
      label(c, clock, 194, 157, 270, -9, '#fff7ec')
      label(c, dateLine({ day, date }, '   '), 321, 29, 480, 5, '#ebd6be')
      break
    case 1:
      background(c, '#031214')
      mist(c, 265, 470, 420, '#0c525a')
      mist(c, 420, 365, 380, '#063139')
      analog(c, d, false)
      label(c, dateLine({ day, date }, '  '), 856, 31, 420, 4, '#a0d8de')
      break
    case 2:
      background(c, '#0e0e10')
      label(c, hr, 315, 390, 690, -30, '#faf9f6')
      label(c, min, 667, 390, 690, -30, '#fe7936')
      label(c, dateLine({ day, date }, '   /   '), 922, 28, 500, 4)
      break
    case 3:
      drawPhoto(c, art.samples.find(p => p.slice === 0) || art.samples[0], 'cover')
      mist(c, 288, 920, 460, '#031128ba')
      label(c, clock, 810, 118, 340, -5)
      label(c, dateLine({ day, date }, '   '), 918, 26, 520, 5)
      break
    case 4:
      background(c, '#0e0b23')
      mist(c, 330, 380, 450, '#3e236b')
      for (let i = 0; i < 96; i++) {
        const k = i / 96
        c.beginPath()
        c.moveTo(-20, 220 + i * 3.6)
        c.bezierCurveTo(310, 1100 - 650 * k, 310, -200 + 960 * k, 620, 400 - i * 2)
        c.strokeStyle = 'hsl(' + (202 + 95 * k) + ' 95% 78% / .85)'
        c.lineWidth = 1.9
        c.stroke()
      }
      label(c, clock, 781, 138, 300, -6)
      label(c, date, 907, 27, 440, 6, '#d4b8ff')
      break
    case 5:
      background(c, '#eee8dc')
      label(c, day, 119, 32, 630, 7, '#e55b27')
      analog(c, d, true)
      label(c, date, 890, 38, 540, 1, '#212126')
      break
    default:
      marketDial(c, index - 6, d, clock, day, date)
  }
  clockPeriod(c, d, s)
  c.restore()
}
function dialTime(d, s) {
  return pad(s.hour24 === false ? d.getHours() % 12 || 12 : d.getHours()) + ':' + pad(d.getMinutes())
}
function dialDate(d, s) {
  const parts = { yyyy: String(d.getFullYear()).padStart(4, '0'), mm: pad(d.getMonth() + 1), dd: pad(d.getDate()) }
  const pattern = DATE_FORMAT_PATTERNS[s.dateFormat] ?? DATE_FORMAT_PATTERNS[0]
  return { day: calendar(d).day, date: pattern.replace(/yyyy|mm|dd/g, (part) => parts[part]) }
}
function clockPeriod(c, d, s) {
  if (s.hour24 === false) label(c, d.getHours() < 12 ? 'AM' : 'PM', 60, 26, 600, 2, '#fff', 518)
}
function marketDial(c, id, d, clock, day, date) {
  const [bg, accent] = [
    ['#07182b', '#5dffcb'],
    ['#0d1035', '#829cff'],
    ['#f9dec6', '#fc712a'],
    ['#1c2229', '#8fdfed'],
    ['#281717', '#ffb76d'],
    ['#130a32', '#f48dff'],
  ][id]
  background(c, bg)
  if (id < 2) {
    mist(c, id ? 407 : 168, 500, 460, id ? '#5939a9' : '#157d78')
    for (let i = 0; i < 64; i++) {
      c.beginPath()
      c.moveTo(-10, 490 + i * 6)
      c.bezierCurveTo(210, 320 - i * 2, 390, 900 - i * 2, 610, 400 + i * 4)
      c.strokeStyle = accent + '72'
      c.lineWidth = 1.3
      c.stroke()
    }
    label(c, clock, 225, 163, 380, -7)
    label(c, dateLine({ day, date }), 858, 34, 500, 3, accent)
  } else if (id < 4) {
    mist(c, 300, 500, 400, accent + '52')
    analog(c, d, id === 2)
    label(c, dateLine({ day, date }), 858, 34, 550, 3, id === 2 ? '#613626' : accent)
  } else {
    for (let i = 0; i < 42; i++) {
      c.save()
      c.translate(300, 512)
      c.rotate((i + 1) * (id === 4 ? 0.048 : 0.12))
      box(
        c,
        -274 + i * 3,
        -295 + i * 3,
        548 - 6 * i,
        590 - 6 * i,
        id === 4 ? 52 : 193,
        null,
        accent + '89',
        2,
      )
      c.restore()
    }
    label(c, clock, 505, 113, 500, -4)
    label(c, date, 885, 35, 500, 3, accent)
  }
}
function displayClock(c, s, now) {
  if (s.clock) {
    c.shadowColor = '#07111690'
    c.shadowBlur = 15
    label(c, dialTime(now, s), 165, 135, 310, -7)
    label(c, dateLine(dialDate(now, s), '   '), 275, 28, 500, 5, '#e5f5ff')
    clockPeriod(c, now, s)
  }
}
function drawQuickItem(c, item, s, art, now) {
  if (!item.prop) {
    const ready = drawFace(c, item.face, now, art, s)
    if (isPhotoFace(item.face)) return ready
    return item.face !== 0 || !!art.orbit.naturalWidth
  }
  // Show the real 3D asset inside its preview. Once selected the physical
  // chamber takes over and the LCD returns to a clear aperture.
  const scene = { ...s, prop: item.prop, clock: true }
  background(c, '#080f17')
  mist(c, 300, 745, 507, '#244459')
  if (art.scene?.drawProp) art.scene.drawProp(c, scene)
  else label(c, lcd(item.title), 610, 62, 500)
  displayClock(c, scene, now)
  return !!art.scene?.drawProp
}
function renderLCD(c, s, art, now, motion, wallTime) {
  if (!s.on || !s.screenAwake) {
    background(c, '#020202')
    return
  }
  if (s.page === 'show' && s.quick) {
    const { items } = s.quick
    return paintQuick(
      c,
      s,
      (ctx, i) => drawQuickItem(ctx, items[wrap(i, items.length)], s, art, now),
      wallTime,
    )
  }
  if (s.page === 'photoFlow') return paintPhoto(c,s,art,drawPhoto,coastItems)
  if (s.page === 'setup') return paintSetup(c, s)
  if (s.page === 'tool') return paintTool(c, s)
  if (libraryPage(s))
    return paintLibrary(
      c,
      s,
      art,
      (id) => drawFace(c, id, now, art, s),
      (asset, crop) => drawPhoto(c, asset, crop, s.pixelGrid, s.frameBackground),
      motion?.cursor,
    )
  if (s.page !== 'show') return paintMenu(c, s, motion)
  if (s.mode === 'chamber') {
    c.clearRect(0, 0, 600, 1024)
    if (s.scene >= 3) art.frame(c, s)
    else art.scene?.digital(c, s)
    displayClock(c, s, now)
  } else if (s.mode === 'faces') drawFace(c, s.face, now, art, s, false)
  else {
    drawPhoto(c, art.photos[s.photo], s.crop, s.pixelGrid, s.frameBackground)
    if (s.stamp || s.showWeather || s.showTitle) {
      const text = (s.photo + 1) + ' / ' + art.photos.length + ' · ' + lcd(s.interval ? '自动轮播' : '手动浏览')
      const h = 12 + (s.stamp ? 48 : 0) + (s.showWeather ? 36 : 0) + (s.showTitle ? 27 : 0)
      const w = s.showTitle ? Math.min(286,Math.max(132, text.length * 12 + 24)) : 132
      const x = 588 - w / 2
      c.save()
      c.beginPath()
      c.roundRect(588-w, 12, w, h, 12)
      c.clip()
      picture(c, '/timesvibe/slideshow-widgets/backplate.png', 588-w, 12, w, h)
      let y = 21
      if (s.stamp) {
        label(c, dialTime(now,s) + (s.hour24 ? '' : now.getHours()<12 ? ' AM' : ' PM'), y+21,33,600,0,'#fff',x,w-18)
        y += 48
      }
      if (s.showWeather) {
        picture(c, '/timesvibe/operation-icons/action/40/weather-inverse.png', x-38, y, 30, 30)
        label(c, s.networkName ? (s.tempUnit ? '75°F' : '24°C') : '—', y+15,18,500,0,'#fff',x+17,65)
        y += 36
      }
      if (s.showTitle) label(c,text,y+10,16,400,0,'#fff',x,w-16)
      c.restore()
    }
  }
}
export function paint(canvas, s, art, now, motion) {
  const c = canvas.getContext('2d')
  c.save()
  renderLCD(c, s, art, clockDate(s, now), motion, now.getTime())
  c.restore()
  if (!s.on || !s.screenAwake) return
  c.save()
  if (s.feedback) {
    box(c, 36, 884, 528, 102, 51, '#10151b')
    text(c, lcd(s.feedback), 300, 938, 460, 29, 'white')
  }
  if (nightActive(s, now))
    background(c, 'rgba(0,0,0,' + (1 - s.nightLevel / 100) * (s.page === 'show' ? 1 : 0.55) + ')')
  c.restore()
}
