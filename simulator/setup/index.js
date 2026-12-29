import appWords from './app-words.json' with {type:'json'}
import successWords from './success-words.json' with {type:'json'}
import { lcd, lcdLanguage } from '../locale/catalog.js'
import { asset, surface, header, panel, focus, label, picture, bottomHint } from '../menu/vibe.js'
import { paintNetwork } from './network-view.js'
import { paintDetail } from './wifi-detail.js'
import { languageView } from './language.js'

export { startSetup, setupInput, setupTap } from './flow.js'

// TimesVibe 41220003 · wifiOnboarding.success. Header has no actionable Back
// control. Fit the animated artwork uniformly inside the 600×1024 panel.
const confirmation = typeof window === 'undefined' ? {} :
  import.meta.glob('./confirmation/*.png', {eager:true, query:'?url&no-inline', import:'default'})
const frames = new Map()
function paintSuccess(c, q) {
  const [title, first, second, mac] = successWords[lcdLanguage()]
  surface(c)
  center(c, title, 64, 530, 24)
  panel(c, 30, 141, 540, 813)
  const frame = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 28 :
    Math.min(28,Math.max(0,Math.floor((Date.now()-q.started)/50)))
  for (let i=frame; i<=Math.min(frame+3,28); i++) {
    const url=confirmation['./confirmation/'+i+'.png']
    if (url && !frames.has(i)) {
      const image=new Image()
      image.src=url
      frames.set(i,image)
    }
  }
  for (const key of frames.keys()) if (key<frame-1 || key>frame+3) frames.delete(key)
  const image=frames.get(frame)?.naturalWidth ? frames.get(frame) : frames.get(frame-1)
  if (image?.naturalWidth) c.drawImage(image,127.5,237.7,345,315)
  center(c,title,605,492,24)
  center(c,first,699,492,18,'#454545',400)
  center(c,second,735,492,18,'#454545',400)
  center(c,mac+': 02:54:43:00:00:01',902,492,18,'#777',400)
}

const action = '/timesvibe/operation-icons/action/'
const center = (c, str, y, w, size, color = '#000', weight = 500) =>
  label(c, str, 300, y, w, size, color, weight, 'center')

function separator(c, x, y, width) {
  c.fillStyle = '#00000014'
  c.fillRect(x, Math.round(y) - 1, width, 1)
}

function listRow(c, row, name, size, x, width, last) {
  const y = row.y - row.height / 2
  if (row.active) focus(c, 30, y, 540, row.height)
  else if (!last) separator(c, x, y + row.height, 546 - x)
  label(c, name, x, row.y, width, size, row.active ? '#fff' : '#000')
}

// TimesVibe languageSelection. The first-use page has no Back button or title.
// Language names and the selected check follow the same geometry in Settings.
export function paintLanguage(c, s) {
  const view = languageView(s)
  surface(c)
  if (s.page === 'language') header(c, '')
  else picture(c, '/timesvibe/global-glass/spatial/title-safety.png', 0, 0, 600, 154)
  const frame = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.floor(performance.now() / 50) % 120
  const globe = (i) => picture(c, '/timesvibe/language-globe/' + i + '.png', 273, 37, 54, 54)
  for (let i = 1; i <= 5; i++) asset('/timesvibe/language-globe/' + (frame + i) % 120 + '.png')
  if (!globe(frame) && !globe(0))
    center(c, view.title, 64, 360, 24, '#000', 600)
  panel(c, 30, 128, 540, 864)
  view.list.forEach((row, i) => {
    listRow(c, row, row.label, 19.5, 54, 434, i === view.list.length - 1)
    if (!row.saved) return
    const path = row.active ? action + '48/check-focus.png' : '/timesvibe/language-selection/check-black.png'
    if (!picture(c, path, 510, row.y - 18, 36, 36))
      label(c, '✓', 528, row.y, 36, 24, row.active ? '#fff' : '#000', 500, 'center')
  })
}


export function paintSetup(c, s) {
  if (s.setup.step === 'language') return paintLanguage(c, s)
  const q = s.setup
  if (q.step === 'appWifi') {
    const lang=lcdLanguage(), words=appWords[lang] || appWords.en
    surface(c)
    header(c,lcd('APP配网'))
    panel(c,30,141,540,627)
    const frame=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:Math.floor((Date.now()-q.started)/50)%120
    const file=i=>asset('/timesvibe/wifi-onboarding/waiting/'+i+'.png')
    const image=file(frame)||file((frame+119)%120)||file(0)
    file((frame+1)%120)
    if(image)c.drawImage(image,127.5,211,345,315)
    center(c,words[0],592,480,24)
    panel(c,30,800,540,192)
    const qr=asset('/timesvibe/wifi-onboarding/app-download-qr.png')
    if(qr)c.drawImage(qr,65,841,110,110)
    label(c,lang==='zh-Hans'?'点音 App':lang==='zh-Hant'?'點音 App':'Divoom App',366,861,346,21,'#111',600,'center')
    label(c,words[2],366,918,346,17,'#333',400,'center')
    return
  }
  if (q.step === 'success') return paintSuccess(c,q)
  if (q.step === 'binding') {
    surface(c)
    header(c, lcd('设备绑定码'))
    center(c, lcd('设备未连接'), 385, 500, 25, '#111', 600)
    center(c, lcd('请先连接设备'), 433, 505, 19, '#444')
    return
  }
  if (q.step === 'detail') {
    paintNetwork(c, {...s, setup:q.list})
    return paintDetail(c,s)
  }
  paintNetwork(c,s)
}
