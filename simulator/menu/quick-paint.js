// TimesVibe 7584b152 · components.quickFaceStack, scaled for the 600 × 1024 LCD.
// The frame follows the design grid. Content inside retains the panel's native aspect.
import { asset, assetVersion } from './vibe.js'

const X = 600 / 800
const Y = 1024 / 1280
const slots = [
  // centre distance, glass scale, margin, face alpha, backing alpha, image inset, corner radius
  [0, 1.656, 19.872, 0.96, 1, 32, 12],
  [274, 0.966, 16.56, 0.88, 1, 24, 8],
  [470, 0.69, 16.56, 0.8, 1, 20, 6],
  [720, 0.552, 16.56, 0, 0, 17, 4],
]
const clamp = (n) => Math.min(1, Math.max(0, n))
const smooth = (t) => t * t * (3 - 2 * t)

export function quickPosition(quick, now) {
  const t = clamp((now - quick.started) / 160)
  if (t === 1 || quick.reduced || quick.from === quick.focus) return quick.focus
  return quick.from + ((quick.focus - quick.from) * (1 - Math.cos(Math.PI * t))) / 2
}

function geometry(index, position) {
  const d = Math.abs(index - position)
  const near = Math.floor(d)
  const [offset, scale, edge, alpha, glass, inset, radius] = slots[near].map(
    (v, i) => v + (slots[near + 1][i] - v) * (d - near),
  )
  const w = (200 * scale + 2 * edge) * X
  const h = (320 * scale + 2 * edge) * Y
  const cy = 512 + Math.sign(index - position) * offset * Y
  const artH = d < 1 ? 409.6 * (1 - d) + d * (320 * slots[1][1] + 2 * slots[1][2] - 2 * slots[1][5]) * Y : h - inset * 2 * Y
  const artW = (artH * 600) / 1024
  return {
    index,
    d,
    alpha,
    glass,
    scale,
    w,
    h,
    x: 300 - w / 2,
    y: cy - h / 2,
    corner: 32 * scale * X,
    art: [300 - artW / 2, cy - artH / 2, artW, artH],
    radius: radius * X,
  }
}

// The two supplied PNGs have different dimensions but the same corner and
// transparent border. Keep the corners intact instead of stretching a panel.
function skin(c, image, rect) {
  if (!image) return
  const { x, y, w, h, scale } = rect
  const pad = 24 * scale
  const r = 32 * scale
  const u = [0, 56, image.width - 56, image.width]
  const v = [0, 56, image.height - 56, image.height]
  const dx = [x - pad * X, x + r * X, x + w - r * X, x + w + pad * X]
  const dy = [y - pad * Y, y + r * Y, y + h - r * Y, y + h + pad * Y]
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      c.drawImage(
        image,
        u[i],
        v[j],
        u[i + 1] - u[i],
        v[j + 1] - v[j],
        dx[i],
        dy[j],
        dx[i + 1] - dx[i],
        dy[j + 1] - dy[j],
      )
    }
  }
}

const pools = new WeakMap()
function buffer() {
  const node = document.createElement('canvas')
  node.width = 300
  node.height = 512
  return node.getContext('2d')
}

function pool(c, quick) {
  let data = pools.get(c)
  if (!data) {
    data = { shade: buffer(), mask: buffer(), tiles: [], spare: buffer() }
    pools.set(c, data)
  }
  const session = quick.session ?? quick
  const version = assetVersion()
  if (data.session !== session || data.version !== version || data.revision !== quick.revision) {
    data.session = session
    data.version = version
    data.revision = quick.revision
    for (const tile of data.tiles) tile.index = null
  }
  return data
}

// Six images can be visible between detents. Keep one more for immediate
// reversal. A callback returning false drew a placeholder: retry on next paint.
function thumbnail(data, index, drawItem) {
  const at = data.tiles.findIndex((t) => t.index === index)
  if (at >= 0) {
    const [cached] = data.tiles.splice(at, 1)
    data.tiles.push(cached)
    return cached.ctx.canvas
  }
  const ctx = data.spare
  ctx.clearRect(0, 0, 300, 512)
  ctx.save()
  ctx.setTransform(0.5, 0, 0, 0.5, 0, 0)
  const ready = drawItem(ctx, index)
  ctx.restore()
  if (ready !== false) {
    data.tiles.push({ index, ctx })
    data.spare = data.tiles.length <= 7 ? buffer() : data.tiles.shift().ctx
  }
  return ctx.canvas
}

// Work at half resolution and offset the caster outside the canvas. This
// also works on iPad WebKit without CanvasRenderingContext2D.filter.
function softMask(ctx, card, shrinkX, shrinkY, blur, color, dy = 0) {
  ctx.shadowColor = color
  ctx.shadowBlur = blur * X
  ctx.shadowOffsetX = 400
  ctx.shadowOffsetY = (dy * Y) / 2
  ctx.beginPath()
  ctx.roundRect(
    (card.x + shrinkX * X) / 2 - 400,
    (card.y + shrinkY * Y) / 2,
    card.w / 2 - shrinkX * X,
    card.h / 2 - shrinkY * Y,
    Math.max(1, card.corner - shrinkY * X) / 2,
  )
  ctx.fill()
}

function contact(c, card, cards, { shade, mask }) {
  const below = cards.filter((r) => Math.abs(r.index - card.index) === 1 && r.d > card.d)
  if (!below.length) return
  mask.clearRect(0, 0, 300, 512)
  shade.clearRect(0, 0, 300, 512)
  c.save()
  c.beginPath()
  for (const r of below) {
    c.roundRect(r.x, r.y, r.w, r.h, r.corner)
    mask.globalAlpha = smooth(clamp(r.d - card.d))
    softMask(mask, r, 18, 0, 13, '#000')
  }
  c.clip()
  shade.save()
  softMask(shade, card, 0, 0, 15, 'rgba(64,65,65,.185)', 4)
  shade.globalCompositeOperation = 'destination-out'
  softMask(shade, card, 11, 11, 6, '#000')
  shade.shadowColor = 'transparent'
  shade.globalCompositeOperation = 'destination-in'
  shade.drawImage(mask.canvas, 0, 0)
  shade.restore()
  c.globalAlpha = smooth(1 - card.d)
  c.drawImage(shade.canvas, 0, 0, 600, 1024)
  c.restore()
}

export function paintQuick(c, s, drawItem, now) {
  const q = s.quick
  const position = quickPosition(q, now)
  const data = pool(c, q)
  const panel = asset('/timesvibe/global-glass/visible/market-section-list-panel.png')
  const shadow = asset('/timesvibe/quick-face-stack/shadow.png')
  const cards = []
  for (let i = Math.floor(position) - 2; i < position + 3; i++) {
    if (Math.abs(i - position) < 3) cards.push(geometry(i, position))
  }
  cards.sort((a, b) => b.d - a.d || a.index - b.index)
  c.save()
  c.globalAlpha = 1
  c.fillStyle = '#c2c2c2'
  c.fillRect(0, 0, 600, 1024)
  c.imageSmoothingEnabled = true
  c.imageSmoothingQuality = 'high'
  for (const card of cards) {
    if (card.d < 1) contact(c, card, cards, data)
    c.globalAlpha = card.glass
    skin(c, shadow, card)
    c.beginPath()
    c.roundRect(card.x, card.y, card.w, card.h, card.corner)
    c.fillStyle = 'rgba(230,231,228,.8)'
    c.fill()
    skin(c, panel, card)
    c.save()
    c.globalAlpha = card.alpha
    c.beginPath()
    c.roundRect(...card.art, card.radius)
    c.clip()
    c.drawImage(thumbnail(data, card.index, drawItem), ...card.art)
    c.restore()
  }
  c.restore()
}
