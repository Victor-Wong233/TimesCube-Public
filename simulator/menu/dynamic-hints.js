import { lcdLanguage, lcd } from '../locale/catalog.js'
import { label } from './vibe.js'
import { entries, choices, adjusters, optionPages, confirmations } from './items.js'
import words from './dynamic-hints.json' with {type:'json'}

// TimesVibe 41220003 actionHints, memoWords, contextHints. The displayed
// instruction follows the focused action, not the page that contains it.
export function hintText(s, toolAction) {
  if (s.feedback || s.alert || s.modal || s.quick || optionPages.includes(s.page) ||
      Object.hasOwn(confirmations, s.page)) return ''
  const lang = s.deviceLanguage || lcdLanguage()
  const w = words[lang] || words.en
  const press = name => w.press.replace('{action}', name)
  const back = '↩ ' + lcd('返回')
  if (s.page === 'menu') return w.menu
  if (s.page === 'tool') {
    const t = s.tool
    if (!t || t.view === 'resetScore' || t.edit) return ''
    if (t.view === 'records') return back
    if (toolAction?.key === 'duration') return w.duration
    if (toolAction?.key === 'A' || toolAction?.key === 'B') return w.score
    return toolAction?.text ? press(toolAction.text) : back
  }
  if (s.slideDraft != null) return w.save
  if (adjusters.includes(s.page)) return w.editing
  const [name, route] = entries(s)[s.choice] || []
  if (route === 'available' || (route === 'reverseOrder' && s.photoOrder === 2)) return back
  if (['nightOn','hour24','stamp','showTitle','showWeather','reverseOrder','baseLight','autoUpdate','pixelGrid'].includes(route))
    return s[route] ? w.off : w.on
  if (adjusters.includes(route) || route === 'slideshowSeconds') {
    if (lang !== 'zh-Hans') return w.adjust
    return w.adjust + (['nightLevel','screenBrightness','baseBrightness'].includes(route) ? '亮度' : name)
  }
  const item = name || choices(s)[s.choice]
  return item ? press(lcd(item)) : back
}

export function paintHint(c, s, toolAction) {
  const text = hintText(s, toolAction)
  if (text) label(c, text, 300, 979, 540, 15, '#343944', 400, 'center')
}
