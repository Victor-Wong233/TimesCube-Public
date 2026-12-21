import './layout.css'
import { calendar, dateLine, languages, ui, lcd, uiLanguage, lcdLanguage, selectLanguage } from './catalog.js'
export { ui, uiLanguage, lcdLanguage }

// Keep templates in the simulator's source language. This adapter only touches
// existing text nodes and labels, never buttons, form values or uploaded names.
function label(key, owner) {
  const failed = /^有 (\d+) 张照片无法读取$/.exec(key)
  if (failed) return ui('有 {n} 张照片无法读取').replace('{n}', failed[1])
  if (key === '关闭' && owner.tagName === 'OPTION') return ui('已关闭')
  const interval = /^(\d+) (秒|分钟)$/.exec(key)
  if (interval && uiLanguage() !== 'zh-Hans') {
    const unit = interval[2] === '秒' ? 'second' : 'minute'
    return new Intl.NumberFormat(uiLanguage(), { style: 'unit', unit }).format(+interval[1])
  }
  if (uiLanguage() === 'zh-Hans') return key
  switch (key) {
    case '导出 600 × 1024 屏幕截图': return ui('导出画面') + ' · 600 × 1024 PNG'
    case '选择观察方向': return ui('视角')
    case 'TimesCube 3D 整机，拖动旋转，双指缩放': return 'TimesCube 3D · ' + ui('单指旋转 · 双指缩放')
    case 'TimesCube 正面，横向滑动切换内容': return 'TimesCube · ' + ui('横滑或滚轮切换内容')
    case '舱内实物占位': return ui('舱内实物')
    case 'TimesCube 设备画面': return 'TimesCube · ' + ui('显示屏')
    case '主旋钮 · 转动切换，按下确认': return ui('主旋钮') + ' · ' + ui('旋转选择   ·   按下确认')
    case '侧灯键 · 开关灯光': return ui('开关灯光')
    case '切换原始像素与适应窗口': return '100% / ' + ui('适应窗口')
    case '显示控制栏': return ui('显示操作栏')
    case '前': return ui('正面')
    case '后': return ui('背面')
    case '左': return ui('左侧')
    case '右': return ui('右侧')
    case '显示': return ui('显示屏')
    case '切换 / 选择': return ui('切换')
    case '菜单 / 确认': return ui('菜单') + ' / ' + ui('确认')
    case '← → 或拖动旋钮': return '← → · ' + ui('主旋钮')
    case 'Enter 或点按屏幕': return 'Enter · ' + ui('屏幕')
    case 'Esc 或左侧返回键': return 'Esc · ' + ui('返回')
    case 'L 或机身右侧灯键': return 'L · ' + ui('舱灯')
    case 'P 或橙色电源键': return 'P · ' + ui('电源')
    case '点按缩放百分比': return '100%'
    default: return ui(key)
  }
}

const attrs = ['title', 'aria-label', 'label']
const sources = new WeakMap()
function apply(node, attr) {
  const value = attr ? node.getAttribute(attr) : node.data
  if (!value?.trim()) return
  const owner = attr ? node : node.parentElement
  if (!owner || owner.closest('[data-localized], #cards[data-imported="true"]')) return
  const fields = sources.get(node) ?? new Map()
  const old = fields.get(attr)
  const original = old?.shown === value ? old.original : value
  if (!/[\u3400-\u9fff]/.test(original)) return
  const key = original.trim().replace(/\s+/g, ' ')
  const shown = uiLanguage() === 'zh-Hans' ? original : original.replace(original.trim(), label(key, owner))
  fields.set(attr, { original, shown })
  sources.set(node, fields)
  if (value === shown) return
  if (attr) node.setAttribute(attr, shown)
  else node.data = shown
}
function localize(root) {
  if (root.nodeType === Node.TEXT_NODE) return apply(root)
  if (root.nodeType !== Node.ELEMENT_NODE) return
  for (const attr of attrs) if (root.hasAttribute(attr)) apply(root, attr)
  for (const el of root.querySelectorAll('[title], [aria-label], [label]'))
    for (const attr of attrs) if (el.hasAttribute(attr)) apply(el, attr)
  const iter = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (iter.nextNode()) apply(iter.currentNode)
}

export function initLocales({ redraw, temporaryLCD=false }) {
  const panel = document.getElementById('localePanel')
  const rows = []
  for (const [id, title, get] of [['ui', '模拟器', uiLanguage], ['lcd', '显示屏', lcdLanguage]]) {
    const row = document.createElement('label')
    const caption = document.createElement('span')
    const select = document.createElement('select')
    select.id = id + 'Locale'
    row.htmlFor = select.id
    for (const [code, name] of Object.entries(languages)) {
      const opt = new Option(name, code)
      opt.lang = code
      select.add(opt)
    }
    select.value = get()
    row.append(caption, select)
    rows.push({ row, caption, title, select })
    select.onchange = () => change(id, select.value)
  }
  function change(id, code, save = !(temporaryLCD && id==='lcd')) {
    selectLanguage(id, code, save)
    refresh()
    redraw(id, save)
    window.dispatchEvent(new CustomEvent('timescube:locale', {
      detail: { ui: uiLanguage(), lcd: lcdLanguage() },
    }))
  }
  const sample = document.createElement('div')
  sample.className = 'language-sample'
  sample.setAttribute('aria-live', 'polite')
  const date = document.createElement('div')
  const items = document.createElement('span')
  sample.append(date, items)
  const note = document.createElement('small')
  panel.replaceChildren(...rows.map(({ row }) => row), sample, note)
  function refresh() {
    document.documentElement.lang = uiLanguage()
    document.title = 'TimesCube · ' + ui('设备模拟器')
    document.getElementById('lcd').lang = lcdLanguage()
    sample.lang = lcdLanguage()
    const today = calendar(new Date())
    date.textContent = dateLine(today)
    items.textContent = ['我的表盘', '相簿管理', '实用工具'].map(lcd).join('　·　')
    note.textContent = ui('两种语言分别保存在当前浏览器。')
    for (const { caption, title, select } of rows) {
      caption.textContent = ui(title)
      select.value = select.id === 'uiLocale' ? uiLanguage() : lcdLanguage()
      select.lang = select.value
    }
    document.querySelectorAll('body > header, #stage, main > aside, #details, #notice').forEach(localize)
  }
  refresh()
  // Only the following legacy regions are repainted with new Chinese copy.
  // In particular, do not observe the entire 3D stage or the review tools.
  const updates = new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === 'attributes') apply(change.target, change.attributeName)
      else change.addedNodes.forEach(localize)
    }
  })
  for (const el of document.querySelectorAll('#orbitHint span, #title, #cards, #notice, #details article'))
    updates.observe(el, { childList: true })
  for (const el of document.querySelectorAll('#play, #full, #focus, #product'))
    updates.observe(el, { attributes: true, attributeFilter: attrs })
  return change
}
