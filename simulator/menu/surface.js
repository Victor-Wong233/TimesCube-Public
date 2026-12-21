import { font } from './vibe.js'
function text(c, str, x, y, width, size, color = '#191a1c', weight = 550, align = 'center') {
  c.textAlign = align
  c.textBaseline = 'middle'
  c.letterSpacing = '0px'
  c.fillStyle = color
  c.font = weight + ' ' + size + 'px ' + font
  const measured = c.measureText(str).width
  if (measured > width) c.font = weight + ' ' + Math.floor((size * width) / measured) + 'px ' + font
  if (align === 'left') {
    c.shadowColor = '#ffffffb0'
    c.shadowBlur = 5
    c.shadowOffsetY = 1
  }
  c.fillText(str, x, y, width)
}
function gradient(c, x, y, w, h, ...colors) {
  const g = c.createLinearGradient(x, y, x + w, y + h)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function box(c, x, y, w, h, r, fill, stroke, line = 1) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.lineWidth = line
    c.strokeStyle = stroke
    c.stroke()
  }
}
export { text, box }
