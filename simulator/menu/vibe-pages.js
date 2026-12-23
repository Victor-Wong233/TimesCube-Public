// TimesVibe ConnectionGuide and nov04.css, adapted to the 600-pixel viewport.
// Localized UI copy comes from the licensed TimesVibe device settings resources.
import words from './pc-words.json' with { type: 'json' }
import { lcdLanguage } from '../locale/catalog.js'
import { font, picture } from './vibe.js'

const links = [
  ['pc-watchface-editor', 'https://github.com/DivoomDevelop/divoom-watchface-visual-editor_v2'],
  ['mcp-divoom-lan', 'https://github.com/DivoomDevelop/mcp-divoom-lan'],
]

function paragraph(c, text, x, y, width, size, lineHeight, center = false, weight = 400) {
  c.font = weight + ' ' + size + 'px ' + font
  c.textAlign = center ? 'center' : 'left'
  const line = (value) => {
    c.fillText(value.trimEnd(), x, y)
    y += lineHeight
  }
  let pending = ''
  for (const token of text.match(/[^\s\u3000-\u9fff]+|./gu) || []) {
    if (pending && c.measureText(pending + token).width > width) {
      line(pending)
      pending = ''
    }
    if (!pending && !token.trim()) continue
    if (c.measureText(token).width <= width) pending += token
    else for (const char of token) {
      if (c.measureText(pending + char).width > width) {
        line(pending)
        pending = ''
      }
      pending += char
    }
  }
  if (pending) line(pending)
  return y
}

export function paintPc(c, s) {
  const copy = words[lcdLanguage()] || words['zh-Hans']
  const top = 114, bottom = 948
  c.save()
  c.beginPath()
  c.rect(0, top, 600, bottom - top)
  c.clip()
  c.translate(0, -Math.min(s.choice * 100, s.pcHeight || 0))
  c.fillStyle = '#111'
  c.imageSmoothingEnabled = false
  c.textBaseline = 'top'
  let y = Math.max(...links.map(([image, url], i) => {
    const x = i ? 441 : 159
    let row = paragraph(c, i ? copy.mcpService : copy.toolDownload, x, top + 15, 254, 21, 29, true, 500)
    picture(c, '/flowtoo/qr/' + image + '.png', x - 66, row + 15, 132, 132)
    row = paragraph(c, copy.scanHint, x, row + 162, 254, 15, 22, true)
    return paragraph(c, url, x, row + 6, 254, 15, 22, true)
  }))
  for (const section of [...copy.helpSections, { title: copy.contactHeading, body: copy.contactEmail }]) {
    y = paragraph(c, section.title, 48, y + 24, 504, 21, 29, false, 500)
    y = paragraph(c, section.body, 48, y + 6, 504, 18, 26)
  }
  s.pcHeight = Math.max(0, y + 16 - bottom)
  s.pcMax = Math.ceil(s.pcHeight / 100)
  c.restore()
}
