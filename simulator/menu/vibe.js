// TimesVibe 1.17.192, light operating surfaces. Positions use the 800×1280
// design grid. Type and circular controls scale uniformly with the panel width.
export const font = '"OPPO Sans 4.0","Microsoft YaHei","PingFang SC",system-ui,sans-serif'
const cache = new Map()
let invalidate,
  version = 0
export const assetVersion = () => version
export function onAssetReady(update) {
  invalidate = update
}
const art =
  typeof window !== 'undefined'
    ? import.meta.glob('./vibe-assets/**/*.{png,webp,svg}', {
        eager: true,
        query: '?url&no-inline',
        import: 'default',
      })
    : {}
const paths = new Map(Object.entries(art).map(([key, value]) => [key.slice('./vibe-assets'.length), value]))
export function asset(path) {
  const key = path.split('?')[0]
  if (!paths.has(key) || typeof Image === 'undefined') return null
  if (!cache.has(key)) {
    const image = new Image()
    cache.set(key, image)
    image.onload = () => {
      version++
      invalidate?.()
    }
    image.src = paths.get(key)
  }
  const image = cache.get(key)
  return image.naturalWidth ? image : null
}
export function picture(c, path, x, y, w, h) {
  const image = asset(path)
  if (!image) return false
  c.drawImage(image, x, y, w, h)
  return true
}
export const glassRoot = '/timesvibe/global-glass/'
export const icons = '/timesvibe/operation-icons/'
export function surface(c) {
  c.fillStyle = '#c3c3c3'
  c.fillRect(0, 0, 600, 1024)
  picture(c, glassRoot + 'spatial/background.png', 0, 0, 600, 1024)
}
export function label(c, str, x, y, width, size = 20, color = '#000', weight = 500, align = 'left') {
  c.save()
  c.textBaseline = 'middle'
  c.textAlign = align
  c.letterSpacing = '0px'
  c.fillStyle = color
  c.font = weight + ' ' + size + 'px ' + font
  if (c.measureText(str).width > width)
    c.font = weight + ' ' + Math.max(15, Math.floor((width * size) / c.measureText(str).width)) + 'px ' + font
  c.fillText(str, x, y, width)
  c.restore()
}
export function rectangle(c, x, y, w, h, r, fill, stroke) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = 1
    c.stroke()
  }
}
// TimesVibe layout.header at (40, 40), 72px control, 40px icon.
// Scale the centre to the LCD grid and keep the control and icon circular.
const backCenterX = (40 + 72 / 2) * 0.75
export const backCenterY = Math.round((40 + 72 / 2) * 0.8)
export const footerCenterY = (1208 + 32 / 2) * 0.8
export function header(c, title) {
  picture(c, glassRoot + 'spatial/title-safety.png', 0, 0, 600, 154)
  const x = backCenterX, y = backCenterY
  // Material includes asymmetric transparent padding (20 left, 16 top).
  if (!picture(c, glassRoot + 'revision/header-circle.png', x - 42, y - 39, 84, 96))
    rectangle(c, x - 27, y - 27, 54, 54, 27, '#e3e3e3')
  if (!picture(c, icons + 'action/40/back-secondary.png', x - 15, y - 15, 30, 30))
    label(c, '←', x, y, 40, 24, '#555', 600, 'center')
  label(c, title, 300, 64, 408, 24, 'black', 600, 'center')
}
// Preserve the 36px original corners and 24px transparent padding; only
// stretch the middle of each strip (group-panel, sliceInsets 60).
export function panel(c, x, y, w, h) {
  const image = asset(glassRoot + 'visible/group-panel.png')
  if (!image) return rectangle(c, x, y, w, h, 24, '#ffffff22', '#ffffff66')
  const sx = [0, 60, 692, 752],
    sy = [0, 60, 932, 992]
  const r = Math.min(27, h / 2, w / 2),
    dx = [x - 18, x + r, x + w - r, x + w + 18],
    dy = [y - 18, y + r, y + h - r, y + h + 18]
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      c.drawImage(
        image,
        sx[i],
        sy[j],
        sx[i + 1] - sx[i],
        sy[j + 1] - sy[j],
        dx[i],
        dy[j],
        dx[i + 1] - dx[i],
        dy[j + 1] - dy[j],
      )
    }
}
export function focus(c, x, y, w, h) {
  rectangle(c, x, y, w, h, 24, '#000')
}
export function footerHint(c, text, color = '#343944') {
  label(c, text, 300, footerCenterY, 540, 15, color, 400, 'center')
}
export function bottomHint(c, confirm, back) {
  footerHint(c, '↕  ·  ' + confirm + '  ·  ↩ ' + back)
}
