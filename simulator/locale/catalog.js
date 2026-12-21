import messages from './messages.json' with { type: 'json' }

// Display order follows the BarToo language list. The Simplified Chinese source
// is the key in messages.json. The remaining columns follow this order.
export const languages = {
  en: 'English',
  'zh-Hans': '简体中文',
  'zh-Hant': '繁體中文',
  ja: '日本語',
  de: 'Deutsch',
  th: 'ภาษาไทย',
  ru: 'Русский',
  ko: '한국어',
  vi: 'Tiếng Việt',
  fr: 'Français',
  tr: 'Türkçe',
  es: 'Español',
  pt: 'Português',
  id: 'Indonesia',
  it: 'Italiano',
  uk: 'Українська',
  sv: 'Svenska',
  da: 'Dansk',
  pl: 'Polski',
}

const columns = Object.keys(languages).filter((code) => code !== 'zh-Hans')
const preference = (name) => 'timescube:language:' + name
function read(name, fallback) {
  try {
    const code = localStorage.getItem(preference(name))
    if (Object.hasOwn(languages, code)) return code
  } catch {
    // Private browsing or storage blocked. Keep both languages in memory.
  }
  return fallback
}
const selected = { ui: read('ui', 'zh-Hans'), lcd: read('lcd', 'zh-Hans') }
export const uiLanguage = () => selected.ui
export const lcdLanguage = () => selected.lcd
export function selectLanguage(name, code, save = true) {
  if (!Object.hasOwn(selected, name) || !Object.hasOwn(languages, code)) return
  selected[name] = code
  if (!save) return
  try {
    localStorage.setItem(preference(name), code)
  } catch {}
}
export function translate(key, code) {
  if (code === 'zh-Hans' || !Object.hasOwn(messages, key)) return key
  return messages[key][columns.indexOf(code)] ?? key
}

export const ui = (key) => translate(key, selected.ui)
export const lcd = (key) => translate(key, selected.lcd)

let cache
// The chamber can redraw at 30 fps. Build the date parts only once per local day.
export function calendar(d, code = selected.lcd) {
  const stamp = d.toDateString()
  if (cache?.code !== code || cache.stamp !== stamp) {
    const part = (options) => new Intl.DateTimeFormat(code, options).format(d).toLocaleUpperCase(code)
    cache = { code, stamp, day: part({ weekday: 'short' }), date: part({ month: 'short', day: '2-digit' }) }
  }
  return cache
}

export function dateLine({ day, date }, separator = '  ') {
  return lcdLanguage().startsWith('zh') ? date + separator + day : day + separator + date
}
