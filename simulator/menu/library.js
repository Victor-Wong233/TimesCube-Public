import { albums as galleryAlbums, gallery } from './gallery.js'
// TimesVibe 41220003 · FaceManagerChrome, ManagerResourceStack and PathTitle.
import { faceTabs as tabs } from './face-navigation.js'
import managerWords from './face-words.json' with { type: 'json' }
// The layout and touch targets use the same 800 × 1280 design coordinates.
// The artwork is still rendered by TimesCube on its 600 × 1024 LCD.
import { lcd, lcdLanguage } from '../locale/catalog.js'
import {
  confirmations,
  optionPages,
  selectedOption,
  faceList,
  faceNames,
  profiles,
  isPhotoFace,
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
const words = () => managerWords[lcdLanguage()] ?? managerWords.en
const tabName = id => id === 1 && cn() ? '最近使用' : lcd(filters[id])
const tabWidth = 704 / tabs.length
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
  const top = s.page === 'faceFilter'
  const w = words()
  const action = cn() ? '选择操作' : lcdLanguage() === 'zh-Hant' ? '選擇操作' : w.actions
  const title = top ? lcd('我的表盘') : s.page === 'group' ? w.browse : action
  if (top) type(c, title, 400, 56, 720, 28, '#000', 500, 'center')
  else {
    const parent = tabName(s.filter)
    c.save()
    c.font = '500 28px ' + font
    const a = c.measureText(parent).width, b = c.measureText(title).width
    const scale = Math.min(1, 680 / (a + b))
    const x = 400 + (a - b) * scale / 2
    type(c, parent, x - 20, 56, a * scale + 1, 28 * scale, '#505050', 500, 'right')
    const mark = asset('/timesvibe/dec24/path.png')
    if (mark) c.drawImage(mark, x - 6, 47, 12, 18)
    else type(c, '›', x, 56, 12, 28, '#858585', 500, 'center')
    type(c, title, x + 20, 56, b * scale + 1, 28 * scale)
    c.restore()
  }
  material(c, 'manager-section-navigation-track', 40, 110, 720, 80, 24, 40)
  tabs.forEach((id, i) => {
    const x = 48 + tabWidth * i
    const active = top && id === s.filter
    if (id === s.filter)
      material(c, 'manager-section-navigation-' + (active ? 'focus' : 'outline'), x, 118, tabWidth, 64)
    type(c, tabName(id), x + tabWidth / 2, 150, tabWidth - 16, 26, active ? 'white' : '#000', 500, 'center')
  })
}

// Front-to-back for hit testing. Never repeat a short list to fill hidden slots.
// TimesVibe menuParityStack: one continuous position per resource. Short
// collections travel beyond the clip before wrapping to the opposite edge.
const albumLayout = { width:720, height:232, top:144, bottom:1176, center:660, near:201.6, far:383.04 }
const faceLayout = { width:680, height:248, top:216, bottom:1188, center:700, near:195, far:373 }
function resourceRows(ids, cursor, layout) {
  const { width, height, top, bottom, center, near, far } = layout
  const count = ids.length
  const lower = count >= 6 ? -count / 2 : -Math.ceil((count - 1) / 2) - 0.5
  const offsets = [0, near, far, (bottom - top) / 2 + height * 0.9 ** 3 / 2 + 40]
  return ids.map((id, i) => {
    const raw = count === 1 ? 0 : wrap(i - cursor - lower, count) + lower
    const boundary = raw < 0 ? -lower : lower + count
    const start = Math.min(2, Math.ceil(boundary) - 1)
    let depth = Math.abs(raw)
    if (count < 6 && depth > start)
      depth = start + (3 - start) * (depth - start) / (boundary - start)
    const slot = Math.sign(raw) * depth
    const step = Math.min(2, Math.floor(depth))
    const shift = offsets[step] + (offsets[step + 1] - offsets[step]) * (depth - step)
    const q = 0.9 ** depth
    const w = width * q, h = height * q
    return { i, id, slot, q, x: 400 - w / 2, y: center + Math.sign(slot) * shift - h / 2,
      w, h, height, focus: Math.max(0, 1 - depth) }
  }).filter(row => Math.abs(row.slot) < 3 && row.y < bottom + 40 && row.y + row.h > top - 40)
    .sort((a,b) => Math.abs(a.slot) - Math.abs(b.slot) || b.slot - a.slot)
}
export const albumRows = cursor => resourceRows(galleryAlbums.map((_,i)=>i), cursor, albumLayout)
export const faceRows = (ids, cursor) => resourceRows(ids, cursor, faceLayout)
function deck(s, albums, cursor = s.choice) {
  if (albums) return albumRows(cursor)
  const ids = faceList(s)
  let current = s.choice
  if (s.page === 'faceFilter') current = s.beforeFilter
  if (s.page === 'faceActions' || s.page === 'confirmFace') current = ids.indexOf(s.pendingFace)
  if (!(current >= 0 && current < ids.length)) current = Math.max(0, ids.indexOf(s.face))
  const rows = faceRows(ids, s.page === 'group' ? cursor : current)
  for (const row of rows) row.front = row.i === current
  return rows
}
function faceCard(c, s, row, drawFace) {
  const { id, front } = row
  preview(c, 110, 52, 90, 144, 14, () => drawFace(id))
  type(c, lcd(faceNames[id]), 243, 124, 311, 30)
  if (!front || s.page === 'faceFilter' || dialog(s)) return
  c.globalAlpha = 0.45 + 0.55 * row.focus
  const actions = [
    s.face === id && s.mode === 'faces' ? 'check' : 'play',
    s.favorites & (1 << id) ? 'starFilled' : 'star',
    'trash',
  ]
  actions.forEach((name, i) => {
    const focus = s.page === 'faceActions' && i === s.choice
    const y = 68 + 56 * i
    const disabled = i === 2 && (id < profiles.length || isPhotoFace(id))
    const tone = focus ? 'inverse' : disabled ? 'disabled' : 'secondary'
    if (focus) material(c, 'manager-resource-action-focus', 564, y - 23, 46, 46, 12, 23)
    const image = asset(name === 'play' ? '/timesvibe/dec24/play-' + tone + '.png' : icon + '32/' + name + '-' + tone + '.png')
    if (image) c.drawImage(image, 572, y - 15, 30, 30)
  })
}
function albumCard(c, s, row, art, drawPhoto) {
  const i = row.i
  const photos = gallery(s,galleryAlbums[i][1])
  const main = lcd(choices(s)[i])
  const detail = photos.length ? String(photos.length) : lcd('暂无照片')
  // Anchor both columns inside the card. The parent scales them around the
  // stack centre, so the covers follow the same arc regardless of title width.
  const x = 216
  const textX = x + 80 + 32
  const width = 720 - 32 - textX
  const photo = photos[0]
  preview(c, x, 52, 80, 128, 12, photo?.img ? () => drawPhoto(photo, 'cover') : null)
  type(c, main, textX, 97, width, 28)
  type(c, detail, textX, 138, width, 22, '#333', 400)
}
function cards(c, s, art, drawFace, drawPhoto, cursor) {
  const albums = s.cursor === 1
  if (!albums) category(c, s)
  const rows = deck(s, albums, cursor)
  const layout = albums ? albumLayout : faceLayout
  c.beginPath()
  c.rect(0, layout.top, 800, layout.bottom - layout.top)
  c.clip()
  if (!rows.length) {
    const favorite = s.filter === 2
    const image = asset(icon + (favorite ? '32/star-secondary.png' : '40/clock-primary.png'))
    if (image) c.drawImage(image, 368, 590, 64, 64)
    type(c, favorite ? words().favoriteEmpty : words().recentEmpty, 400, 701, 680, 30, '#000', 500, 'center')
    type(c, favorite ? words().favorite : words().recent, 400, 756, 680, 24, '#333', 400, 'center')
  }
  for (const row of rows.reverse()) {
    const focus = s.page === 'faceFilter' ? 0 : row.focus
    const texture = albums ? 'proportional-resource-card-232' : 'manager-resource-card-248'
    c.save()
    c.translate(row.x, row.y)
    c.scale(row.q, row.q)
    for (const active of [false, true]) {
      c.globalAlpha = active ? focus : 1 - focus
      if (c.globalAlpha) material(c, texture + (active ? '-focus' : ''), 0, 0, layout.width, row.height, 24, 64)
    }
    c.globalAlpha = 1
    if (albums) albumCard(c, s, row, art, drawPhoto)
    else faceCard(c, s, row, drawFace)
    c.restore()
  }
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
  const confirm = s.page !== 'photoActions' && !optionPages.includes(s.page)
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
  const warning = confirmations[s.page]
  const { top, height, rows, confirm } = popup(s)
  const option = optionPages.includes(s.page)
  if (!option) rectangle(c, 0, 0, 800, 1280, 0, 'rgba(0,0,0,.75)')
  const sheet = asset('/timesvibe/dialog-surface/panel.png')
  if (option) {
    c.save()
    c.shadowColor = '#0003'
    c.shadowBlur = 16
    c.shadowOffsetY = 4
    rectangle(c, 48, top, 704, height, 64, '#eee')
    c.restore()
  }
  if (sheet) {
    c.drawImage(sheet, 0, 0, 720, 72, 40, top - 8, 720, 72)
    c.drawImage(sheet, 0, 72, 720, 936, 40, top + 64, 720, height - 128)
    c.drawImage(sheet, 0, 1008, 720, 72, 40, top + height - 64, 720, 72)
  } else rectangle(c, 48, top, 704, height, 64, '#eee')
  if (confirm) {
    const name =
      warning ? lcd(warning) : s.page === 'confirmFace'
        ? words().removeQuestion.replace('{name}', lcd(faceNames[s.pendingFace]))
        : art[s.album]?.[s.photoFocus]?.name || lcd('照片')
    type(c, warning ? lcd(pageTitle(s)) : rows[1].name, 400, top + 72, 600, 32, '#000', 600, 'center')
    if ((warning || s.page === 'confirmFace') && name.length > 36) {
      const center = Math.floor(name.length / 2)
      const space = name.lastIndexOf(' ', center + 7)
      const cut = space > center - 9 ? space : center
      type(c, name.slice(0, cut), 400, top + 126, 636, 23, '#333', 400, 'center')
      type(c, name.slice(cut).trim(), 400, top + 161, 636, 23, '#333', 400, 'center')
    } else type(c, name, 400, top + 145, 620, 28, '#333', 400, 'center')
  }
  for (const { x, y, w, h, i, name } of rows) {
    const selected = s.choice === i
    if (option && i > 0 && !selected && s.choice !== i - 1)
      rectangle(c, x + 48, y - 4, w - 96, 1.5, 0, '#0004')
    const cap = (!option || selected) && asset(
      '/timesvibe/popup-capsules/capsule-' +
        (w === 316 ? 320 : w) +
        '-80' +
        (selected ? '-focus' : '') +
        '.png',
    )
    if (cap) c.drawImage(cap, x - 4, y - 4, w + 8, h + 8)
    else if (!option || selected) rectangle(c, x, y, w, h, h / 2, selected ? '#000' : '#ddd')
    if (option && selectedOption(s) === i) {
      const check = asset(icon + '32/check-' + (selected ? 'focus' : 'primary') + '.png')
      if (check) c.drawImage(check, x + w - 56, y + 24, 32, 32)
    }
    type(
      c,
      name,
      x + w / 2,
      y + h / 2,
      w - 48,
      28,
      selected ? 'white' : !option && i === 1 ? '#D93025' : 'black',
      500,
      'center',
    )
  }
}
export function paintConfirmation(c, s) {
  c.save()
  c.scale(sx, sy)
  paintPopup(c, s)
  c.restore()
}

export function confirmationHit(s, x, y) {
  const {rows, top, height} = popup(s)
  const item = rows.find(r => hit(x / sx, y / sy, r))
  if (item) return item.i
  const outside = y / sy < top || y / sy >= top + height || x / sx < 48 || x / sx > 752
  return outside ? (optionPages.includes(s.page) ? -2 : 0) : -1
}

function footer(s) {
  if (s.cursor === 1) return lcdLanguage()==='zh-Hans' ? '旋转浏览 · 按下查看照片' : pickHint()
  const w = words(), hant = lcdLanguage() === 'zh-Hant', zh = cn() || hant
  const count = faceList(s).length
  const rotate = str => (zh ? hant ? '旋轉' : '旋转' : '↻ ') + str
  const press = str => w.press + (zh ? '' : ' → ') + str
  const exit = str => (zh ? '返回' : '↩ ') + str
  const join = (...parts) => parts.filter(Boolean).join(' · ')
  if (s.page === 'faceFilter')
    return join(rotate(zh ? hant ? '切換欄目' : '切换栏目' : w.sections), count > 0 && press(w.browse), exit(w.menu))
  if (s.page === 'group')
    return join(count > 1 && rotate(zh ? hant ? '瀏覽' : '浏览' : w.browse), press(w.actions), exit(zh ? hant ? '頂部欄目' : '顶部栏目' : w.sections))
  const switching = rotate(zh ? hant ? '切換操作' : '切换操作' : w.actions)
  if (s.choice === 0 && s.face === s.pendingFace && s.mode === 'faces')
    return join(w.inUse, switching, exit(w.list))
  return join(switching, press([w.useLabel, lcd(choices(s)[1]), w.reviewDelete][s.choice]), exit(w.list))
}
export function paintLibrary(c, s, art, drawFace, drawPhoto, cursor) {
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
    else cards(c, s, art, drawFace, drawPhoto, cursor)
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
  if (s.page === 'faceActions') input(s, 'back')
  if (s.page === 'group') input(s, 'back')
  if (s.page !== 'faceFilter') return
  input(s, 'turn', tabs.indexOf(id) - tabs.indexOf(s.filter))
  input(s, 'enter')
}
function visibleCard(s, x, y, cursor) {
  const albums = s.cursor === 1
  const layout = albums ? albumLayout : faceLayout
  if (y < layout.top || y > layout.bottom) return
  return deck(s, albums, cursor).find(row => hit(x, y, row))
}

// Compare the same visible resource at pointer down and up, including in 3D.
export function resourceHit(s, px, py, cursor) {
  if (s.page !== 'group' || s.cursor > 1) return
  const row = visibleCard(s, px / sx, py / sy, cursor)
  if (row) return (s.cursor ? 'album-' : 'face-') + row.id
  if (s.cursor === 0 && py >= 110 * sy && py < 190 * sy)
    return 'tab-' + Math.floor((px / sx - 48) / tabWidth)
  return 'outside-card'
}
export function libraryTap(s, px, py, input, cursor) {
  if (!Number.isFinite(px + py) || px < 0 || py < 0 || px >= 600 || py >= 1024) return
  const x = px / sx,
    y = py / sy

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
  if (s.cursor === 0 && x >= 40 && x < 760 && y >= 110 && y < 190) {
    const index = Math.max(0, Math.min(tabs.length - 1, Math.floor((x - 48) / tabWidth)))
    return chooseTab(s, tabs[index], input)
  }

  const albums = s.cursor === 1
  const row = visibleCard(s, x, y, cursor)
  if (!row) return
  if (!albums && s.page === 'faceFilter') {
    input(s, 'enter')
    s.choice = row.i
    return
  }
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
  const action = Math.round(((y - row.y) / row.q - 124) / 56) + 1
  const onRail = Math.abs((x - row.x) / row.q - 587) <= 40
  if (onRail && (action < 0 || action > 2 || (action === 2 && (row.id < profiles.length || isPhotoFace(row.id))))) return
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
