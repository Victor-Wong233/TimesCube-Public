// TimesVibe 1.17.192 · watchFace, watchFace:add, gallery and gallery:album.
// The layout and touch targets use the same 800 × 1280 design coordinates.
// The artwork is still rendered by TimesCube on its 600 × 1024 LCD.
import { lcd, lcdLanguage } from '../locale/catalog.js'
import {
  faceList,
  faceNames,
  profiles,
  markets,
  filters,
  choices,
  albumCount,
  pageTitle,
  wrap,
} from './items.js'
import { header, label, surface, asset, rectangle, font } from './vibe.js'

const sx = 600 / 800,
  sy = 1024 / 1280
const root = '/timesvibe/global-glass/visible/'
const icon = '/timesvibe/operation-icons/action/'
const tabs = [1, 2, 0, -1] // recent, favourites, all, store
const store = (s) => s.page === 'market' || s.page === 'marketList'
const dialog = (s) => ['confirmFace', 'photoActions', 'confirmRemove'].includes(s.page)
const cn = () => lcdLanguage() === 'zh-Hans'
const hint = (c, str, y = 1224) => label(c, str, 300, sy * y, 528, 15, '#242424', 400, 'center')
const back = () => '↩ ' + lcd('返回')
const toggle = (active) => lcd(active ? '已开启' : '已关闭')
const pickHint = () =>
  cn() ? '旋转选择 · 按压进入 · ↩ 返回' : lcd('旋转选择   ·   按下确认') + ' · ' + back()

export function libraryPage(s) {
  return (
    (s.page === 'group' && s.cursor <= 1) ||
    store(s) ||
    dialog(s) ||
    ['grid', 'photoPreview', 'faceActions', 'faceFilter'].includes(s.page)
  )
}

function material(c, name, x, y, w, h, pad = 24, radius = 32) {
  const image = asset(root + name + '.png')
  if (image) {
    c.drawImage(image, x - pad, y - pad, w + 2 * pad, h + 2 * pad)
    return
  }
  const active = name.endsWith('-focus'),
    outline = name.endsWith('-outline')
  let fill = active ? '#000' : '#ffffff23'
  if (active && name.includes('-card-')) {
    fill = c.createLinearGradient(x, y, x + w, y + h)
    fill.addColorStop(0, '#ffe03259')
    fill.addColorStop(1, '#fd787259')
  }
  rectangle(c, x, y, w, h, radius, outline ? null : fill, outline ? '#222' : '#ffffff5a')
}
function glyph(c, name, tone, size, x, y) {
  const image = asset(icon + size + '/' + name + '-' + tone + '.png')
  if (image) c.drawImage(image, x - size / 2, y - size / 2, size, size)
  else
    type(
      c,
      { screen: '▣', check: '✓', star: '☆', starFilled: '★', trash: '×', download: '↓' }[name],
      x,
      y,
      size,
      size,
      tone === 'inverse' ? 'white' : tone === 'disabled' ? '#888' : '#555',
      500,
      'center',
    )
}
function type(c, value, x, y, width, size, color = '#000', weight = 500, align = 'left') {
  c.save()
  c.translate(x, y)
  c.scale(1, sx / sy)
  label(c, value, 0, 0, width, size, color, weight, align)
  c.restore()
}
function preview(c, x, y, w, h, r, draw) {
  c.save()
  rectangle(c, x, y, w, h, r, '#ededed')
  c.clip()
  if (draw) {
    c.translate(x, y)
    c.scale(w / 600, h / 1024)
    draw()
  } else {
    const placeholder = asset('/timesvibe/gallery/placeholder.png')
    if (placeholder) c.drawImage(placeholder, x + w / 2 - 32, y + h / 2 - 32, 64, 64)
  }
  c.restore()
}
function category(c, s) {
  const n = faceList(s).length
  const selected = store(s) ? -1 : s.filter
  const focused =
    s.page === 'faceFilter'
      ? s.choice
      : s.page === 'group' && s.choice === n
        ? -1
        : s.page === 'group' && s.choice > n
          ? s.filter
          : null
  material(c, 'manager-section-navigation-track', 40, 40, 720, 80, 24, 40)
  tabs.forEach((id, i) => {
    const x = 48 + 176 * i
    const active = id === focused
    if (active || id === selected)
      material(c, 'manager-section-navigation-' + (active ? 'focus' : 'outline'), x, 48, 176, 64)
    const name = id < 0 ? lcd('表盘市场') : id === 1 && cn() ? '最近使用' : lcd(filters[id])
    type(c, name, x + 88, 80, 154, 20, active ? 'white' : '#000', 500, 'center')
  })
}

// Front-to-back for hit testing. Never repeat a short list to fill hidden slots.
function deck(s, albums) {
  const ids = albums ? [0, 1, 2, 3, 4] : faceList(s)
  if (!ids.length) return []
  let current = s.choice
  if (!albums) {
    if (s.page === 'faceFilter') current = s.beforeFilter
    if (s.page === 'faceActions' || s.page === 'confirmFace') current = ids.indexOf(s.pendingFace)
    if (!(current >= 0 && current < ids.length)) current = Math.max(0, ids.indexOf(s.face))
  }
  const step = albums ? 201.6 : 208
  const slots = [0, -1, 1, -2, 2].slice(0, Math.min(5, ids.length))
  return slots.map((slot) => {
    const i = wrap(current + slot, ids.length)
    const q = 0.9 ** Math.abs(slot)
    const cy = 660 + slot * step * (Math.abs(slot) === 2 ? 0.95 : 1)
    const height = albums ? 232 : 248
    const y = cy - (height * q) / 2
    return { i, id: ids[i], q, x: 400 - 360 * q, y, w: 720 * q, h: height * q, height, front: slot === 0 }
  })
}
function faceCard(c, s, row, drawFace) {
  const { id, front } = row
  c.save()
  const k = 672 / 704
  c.translate(24, 124 * (1 - k))
  c.scale(k, k)
  preview(c, 96, 44, 100, 160, 16, () => drawFace(id))
  type(c, lcd(faceNames[id]), 244, 124, 328, 32)
  const actions = [
    s.face === id && s.mode === 'faces' ? 'check' : 'screen',
    s.favorites & (1 << id) ? 'starFilled' : 'star',
    'trash',
  ]
  if (!front || s.page === 'faceFilter') c.globalAlpha *= 0.45
  actions.forEach((name, i) => {
    const focus = front && s.page === 'faceActions' && i === s.choice
    const y = 64 + 60 * i
    if (focus) material(c, 'manager-resource-action-focus', 600, y - 24, 48, 48, 12, 24)
    glyph(c, name, focus ? 'inverse' : i === 2 && id < profiles.length ? 'disabled' : 'secondary', 32, 624, y)
  })
  c.restore()
}
function albumCard(c, s, row, art, drawPhoto) {
  const i = row.i
  const photos = i === 1 ? art.imported : art.samples
  const main = lcd(choices(s)[i])
  const detail =
    i < 2
      ? photos?.length
        ? String(photos.length)
        : lcd('暂无照片')
      : [
          lcd(s.crop === 'cover' ? '填满屏幕' : '完整显示'),
          s.interval ? s.interval + ' s' : toggle(false),
          toggle(s.stamp),
        ][i - 2]
  c.font = '500 28px ' + font
  const w = c.measureText(main).width
  c.font = '400 22px ' + font
  const width = Math.min(544, Math.max(w, c.measureText(detail).width))
  const x = (720 - 80 - 32 - width) / 2
  const photo = i < 2 ? photos?.[0] : art.photos?.[s.photo]
  preview(c, x, 52, 80, 128, 12, photo ? () => drawPhoto(photo, i === 2 ? s.crop : 'cover') : null)
  type(c, main, x + 112, 97, width, 28)
  type(c, detail, x + 112, 138, width, 22, '#333', 400)
}
function cards(c, s, art, drawFace, drawPhoto) {
  const albums = s.cursor === 1
  if (!albums) category(c, s)
  const rows = deck(s, albums)
  if (!rows.length) {
    type(c, lcd('暂无表盘'), 400, 636, 670, 28, '#000', 500, 'center')
    type(c, lcd('全部'), 400, 689, 670, 26, '#333', 400, 'center')
  }
  for (const row of rows.reverse()) {
    const focused =
      row.front &&
      (albums ||
        s.page === 'faceActions' ||
        s.page === 'confirmFace' ||
        (s.page === 'group' && s.choice < faceList(s).length))
    c.save()
    c.translate(row.x, row.y)
    c.scale(row.q, row.q)
    material(
      c,
      (albums ? 'proportional-resource-card-232' : 'manager-resource-card-248') + (focused ? '-focus' : ''),
      0,
      0,
      720,
      row.height,
      24,
      64,
    )
    if (albums) albumCard(c, s, row, art, drawPhoto)
    else faceCard(c, s, row, drawFace)
    c.restore()
  }
}

const sideStep = 1032 / 9,
  itemStep = 1032 / 7
function market(c, s, drawFace) {
  category(c, s)
  const atLeft = s.page === 'market',
    section = atLeft ? s.choice : s.category
  material(c, 'market-section-sidebar-panel', 40, 144, 280, 1032)
  material(c, 'market-section-list-panel', 336, 144, 424, 1032)
  markets.forEach((name, i) => {
    const y = 144 + sideStep * i
    const focus = atLeft && i === section
    if (i === section)
      material(c, 'market-section-sidebar-' + (focus ? 'focus' : 'outline'), 40, y, 280, sideStep)
    type(c, lcd(name), 72, y + sideStep / 2, 216, 22, focus ? 'white' : '#000')
    if (i < markets.length - 1 && !focus && !(atLeft && i + 1 === section)) {
      const line = asset(root + 'market-section-sidebar-separator.png')
      if (line) c.drawImage(line, 70, y + sideStep - 3, 220, 5)
    }
  })
  const names = choices({ page: 'marketList', category: section })
  names.forEach((name, i) => {
    const id = faceNames.indexOf(name)
    const focus = !atLeft && s.choice === i
    const installed = !!(s.downloads & (1 << id))
    const pending = s.downloading?.id === id
    const y = 144 + i * itemStep,
      mid = y + itemStep / 2
    if (focus) material(c, 'market-section-list-focus', 336, y, 424, itemStep)
    preview(c, 352, mid - 48, 60, 96, 8, () => drawFace(id))
    type(c, lcd(name), 436, mid - (pending ? 28 : 15), 244, 26, focus ? 'white' : 'black')
    const status = installed ? lcd('已下载') : cn() ? (pending ? '下载中' : '待下载') : lcd('模拟下载')
    type(c, status, 436, mid + (pending ? 5 : 20), 244, 20, focus ? 'white' : '#333', 400)
    glyph(c, installed ? 'check' : 'download', focus ? 'inverse' : 'secondary', 24, 716, mid)
    if (pending) {
      const p = Math.max(0, Math.min(1, 1 - (s.downloading.end - Date.now()) / 1800))
      rectangle(c, 436, mid + 37, 148, 4, 2, '#ffffff40')
      rectangle(c, 436, mid + 37, 148 * p, 4, 2, 'white')
      type(c, Math.floor(100 * p) + '%', 652, mid + 38, 58, 20, 'white', 400, 'right')
    }
    if (i < names.length - 1 && (atLeft || (!focus && s.choice !== i + 1))) {
      const line = asset(root + 'market-section-list-separator.png')
      if (line) c.drawImage(line, 434, y + itemStep - 3, 304, 5)
    }
  })
}

function cells(s) {
  const first = Math.floor(s.photoFocus / 25) * 25
  return Array.from({ length: Math.min(25, albumCount(s) - first) }, (_, i) => ({
    i: first + i,
    x: 52 + (i % 5) * 144,
    y: 144 + Math.floor(i / 5) * 216,
  }))
}
function grid(c, s, art, drawPhoto) {
  if (!albumCount(s)) {
    type(c, lcd('暂无照片'), 400, 630, 680, 28, '#000', 500, 'center')
    type(
      c,
      lcd('内容') + ' → ' + lcd('照片') + ' → ' + lcd('导入照片'),
      400,
      678,
      680,
      24,
      '#333',
      400,
      'center',
    )
  }
  for (const { i, x, y } of cells(s)) {
    const photo = art[s.album]?.[i]
    preview(c, x, y, 120, 192, 6, photo ? () => drawPhoto(photo, 'cover') : null)
    if (i === s.photoFocus) {
      c.beginPath()
      c.roundRect(x - 11, y - 11, 142, 214, 17)
      c.lineWidth = 4
      c.strokeStyle = '#000'
      c.stroke()
    }
  }
  if (albumCount(s) > 25)
    type(
      c,
      Math.floor(s.photoFocus / 25) + 1 + ' / ' + Math.ceil(albumCount(s) / 25),
      720,
      1248,
      116,
      20,
      '#242424',
      400,
      'center',
    )
}

// Fixed 64-pixel corners from the shared protected dialog panel.
function popup(s) {
  const options = choices(s)
  const confirm = s.page !== 'photoActions'
  const height = confirm ? 320 : 48 + 80 * options.length + 8 * (options.length - 1)
  const top = 640 - height / 2
  const rows = options.map((name, i) => ({
    name: lcd(name),
    i,
    x: confirm ? 72 + i * 340 : 72,
    y: confirm ? top + height - 104 : top + 24 + i * 88,
    w: confirm ? 316 : 656,
    h: 80,
  }))
  return { top, height, rows, confirm }
}
function paintPopup(c, s, art) {
  const { top, height, rows, confirm } = popup(s)
  rectangle(c, 0, 0, 800, 1280, 0, 'rgba(0,0,0,.75)')
  const sheet = asset('/timesvibe/dialog-surface/panel.png')
  if (sheet) {
    c.drawImage(sheet, 0, 0, 720, 72, 40, top - 8, 720, 72)
    c.drawImage(sheet, 0, 72, 720, 936, 40, top + 64, 720, height - 128)
    c.drawImage(sheet, 0, 1008, 720, 72, 40, top + height - 64, 720, 72)
  } else rectangle(c, 48, top, 704, height, 64, '#eee')
  if (confirm) {
    const name =
      s.page === 'confirmFace'
        ? lcd(faceNames[s.pendingFace])
        : art[s.album]?.[s.photoFocus]?.name || lcd('照片')
    type(c, rows[1].name, 400, top + 72, 600, 32, '#000', 600, 'center')
    type(c, name, 400, top + 145, 620, 28, '#333', 400, 'center')
  }
  for (const { x, y, w, h, i, name } of rows) {
    const selected = s.choice === i
    const cap = asset(
      '/timesvibe/popup-capsules/capsule-' +
        (w === 316 ? 320 : w) +
        '-80' +
        (selected ? '-focus' : '') +
        '.png',
    )
    if (cap) c.drawImage(cap, x - 4, y - 4, w + 8, h + 8)
    else rectangle(c, x, y, w, h, h / 2, selected ? '#000' : '#ddd')
    type(
      c,
      name,
      x + w / 2,
      y + h / 2,
      w - 48,
      28,
      selected ? 'white' : i === 1 ? '#D93025' : 'black',
      500,
      'center',
    )
  }
}
function footer(s) {
  if (s.page === 'marketList') {
    if (s.downloading) return '↩ ' + lcd('取消')
    return cn() ? '↕ 浏览 · 确认下载 · ↩ 返回' : '↕ · ' + lcd('模拟下载') + ' · ' + back()
  }
  if (s.page === 'market') return cn() ? '↕ 分类 · 确认浏览' : '↕ ' + lcd('分类') + ' · ' + lcd('确认')
  if (s.cursor === 1) return pickHint()
  if (s.page === 'faceActions') return '↕ · ' + lcd(choices(s)[s.choice]) + ' · ' + back()
  if (s.page === 'faceFilter') return '↕ ' + lcd('分类') + ' · ' + lcd('确认') + ' · ' + back()
  if (s.choice >= faceList(s).length) return '↕ · ' + lcd(choices(s)[s.choice]) + ' · ' + back()
  return cn() ? '↕ 浏览 · 确认操作 · 返回分类' : lcd('旋转选择   ·   按下确认')
}
export function paintLibrary(c, s, art, drawFace, drawPhoto) {
  surface(c)
  const photo = ['photoPreview', 'photoActions', 'confirmRemove'].includes(s.page)
  if (photo) {
    const original = art[s.album]?.[s.photoFocus]
    if (original) drawPhoto(original, s.crop)
    if (s.page === 'photoPreview') return
  } else if (s.page === 'grid' || (s.page === 'group' && s.cursor === 1)) header(c, lcd(pageTitle(s)))
  c.save()
  c.scale(sx, sy)
  if (!photo) {
    if (s.page === 'grid') grid(c, s, art, drawPhoto)
    else if (store(s)) market(c, s, drawFace)
    else cards(c, s, art, drawFace, drawPhoto)
  }
  if (dialog(s)) paintPopup(c, s, art)
  c.restore()
  if (s.page === 'grid') hint(c, '↕ · ' + lcd('确认') + ' · ' + back(), 1248)
  else if (!dialog(s)) hint(c, footer(s))
}

function hit(x, y, b) {
  return x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h
}
function chooseTab(s, id, input) {
  if (s.page === 'marketList') input(s, 'back')
  if (s.page !== 'group') input(s, 'back')
  if (s.page !== 'group') return
  s.choice = faceList(s).length + (id === -1 ? 0 : 1)
  input(s, 'enter')
  if (s.page === 'faceFilter') {
    s.choice = id
    input(s, 'enter')
  }
}
export function libraryTap(s, px, py, input) {
  if (!Number.isFinite(px + py) || px < 0 || py < 0 || px >= 600 || py >= 1024) return
  const x = px / sx,
    y = py / sy
  if (s.downloading) {
    if (y >= 1176) return input(s, 'back')
    return
  }
  if (dialog(s)) {
    const { rows, top, height } = popup(s)
    const item = rows.find((row) => hit(x, y, row))
    if (item) {
      s.choice = item.i
      return input(s, 'enter')
    }
    if (y < top || y >= top + height || x < 48 || x > 752) return input(s, 'back')
    return
  }
  if (s.page === 'photoPreview') return input(s, 'enter')
  if (s.cursor === 1 && px < 100 && py < 102) return input(s, 'back')
  if (s.page === 'grid') {
    if (!albumCount(s)) return input(s, 'back')
    const cell = cells(s).find((b) => hit(x, y, { ...b, w: 120, h: 192 }))
    if (cell) {
      s.photoFocus = cell.i
      return input(s, 'enter')
    }
    return
  }
  if (s.cursor === 0 && x >= 40 && x < 760 && y >= 34 && y < 126) {
    const index = Math.max(0, Math.min(3, Math.floor((x - 48) / 176)))
    return chooseTab(s, tabs[index], input)
  }
  if (store(s)) {
    if (y < 144 || y >= 1176) return
    if (x >= 40 && x < 320) {
      const i = Math.floor((y - 144) / sideStep)
      if (i >= markets.length) return
      if (s.page === 'marketList') input(s, 'back')
      s.choice = i
      return input(s, 'enter')
    }
    if (x >= 336 && x < 760) {
      const i = Math.floor((y - 144) / itemStep)
      const cat = s.page === 'market' ? s.choice : s.category
      if (i >= choices({ page: 'marketList', category: cat }).length) return
      if (s.page === 'market') input(s, 'enter')
      s.choice = i
      s.positions[cat] = i
      return input(s, 'enter')
    }
    return
  }
  const albums = s.cursor === 1
  const rows = deck(s, albums)
  if (!rows.length && Math.abs(y - 660) < 90) return chooseTab(s, 0, input)
  const row = rows.find((r) => hit(x, y, r))
  if (!row) return
  if (albums) {
    s.choice = row.i
    return input(s, 'enter')
  }
  if (!row.front) {
    if (s.page !== 'group') input(s, 'back')
    s.choice = row.i
    return
  }
  // The three icons share the same scale and centre as the visible rail.
  const action = Math.round((y - 660) / ((60 * 672) / 704)) + 1
  const onRail = Math.abs(x - (40 + 24 + (624 * 672) / 704)) <= 48
  if (onRail && (action < 0 || action > 2 || (action === 2 && row.id < profiles.length))) return
  if (s.page === 'faceFilter') input(s, 'back')
  if (s.page === 'group') {
    s.choice = row.i
    input(s, 'enter')
    if (!onRail) return
  }
  if (s.page === 'faceActions') {
    if (onRail) s.choice = action
    return input(s, 'enter')
  }
}
