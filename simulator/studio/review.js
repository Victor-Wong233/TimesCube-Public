import { features, groups, version } from './catalog.js'
import { standardGroups } from './standards.js'
import { input, shortcut } from '../model.js'
import { lightKeyboard } from '../menu/light-key.js'
import { effectName } from '../menu/items.js'
import { translate } from '../locale/catalog.js'
import { icon, by, readDeck, makeDeck, highlight, stateName } from './controls.js'
import {
  Workflow,
  X,
  ArrowRight,
  CornerDownLeft,
  FileDown,
  Printer,
  RotateCcw,
  Play,
} from 'lucide'
import './review.css'
import { seed } from './scenario.js'
import { createSketch } from './sketch.js'
import { navigation } from './navigation.js'
import { keyTree, followInput } from './key-tree.js'
const tabs = [
  ['map', '功能框架', 'Feature map'],
  ['wire', '交互草图', 'Wireframes'],
  ['keys', '按键逻辑', 'Input rules'],
  ['rules', '设计规范', 'Standards'],
  ['checks', '走查记录', 'Review log'],
]
const statusList = [
  ['todo', '未检查', 'Open'],
  ['pass', '通过', 'Pass'],
  ['issue', '有问题', 'Issue'],
  ['hold', '待复核', 'Recheck'],
]
const sources = [
  ['sim', '模拟器', 'Simulator'],
  ['phone', '实体手机', 'Real phone'],
  ['unit', '硬件样机', 'Prototype'],
]
const key = 'timescube:reviews:' + version
const getFeature = (id) => features.find((f) => f.id === id)
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k],
  )
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      const out = {}
      for (const f of features)
        for (const [src] of sources) {
          const id = f.id + '/' + src,
            item = data[id]
          if (item && statusList.some((x) => x[0] === item.status) && typeof item.note === 'string')
            out[id] = item
        }
      return out
    }
  } catch {}
  return {}
}
export function initReview({ getScene, t, uiLanguage, lcdLanguage, show, tryCase, restore, schedule }) {
  const root = by('reviewRoom')
  let section = 'map',
    current = features[0],
    scratch = seed(current).state,
    filter = 'all',
    source = 'sim',
    log = read(),
    persistent = true,
    trail = [],
    running = false
  const sketch = createSketch(root, t, () => scratch, label => {
    trail.push([label, stateName(scratch, t)])
    steps()
  }, getScene)
  const text = (row) => t(row[1], row[2])
  const copy = (f) => t(f.cn, f.en)
  const tag = (f) => f.id + '/' + source
  const record = (f) => log[tag(f)] || { status: 'todo', note: '' }
  const done = () => features.filter((f) => record(f).status === 'pass').length
  const status = (f) => statusList.find((row) => row[0] === record(f).status)
  const button = (id, label, extra = '') =>
    '<button data-action="' + id + '" ' + extra + '>' + label + '</button>'
  const groupName = (f) => text(groups.find((g) => g[0] === f.group))
  const active = (flag) => 'aria-pressed="' + flag + '"'
  const labelScope = (f) =>
    f.scope === 'physical'
      ? t('需实体核验', 'Physical check')
      : f.scope === 'studio'
        ? t('工具与环境', 'Studio')
        : t('设备交互', 'Device')
  function locationState() {
    const url = new URL(location.href)
    url.searchParams.delete('tool')
    if (root.open) {
      url.searchParams.set('review', section)
      url.searchParams.set('feature', current.id)
    } else {
      url.searchParams.delete('review')
      url.searchParams.delete('feature')
    }
    history.replaceState(null, '', url)
  }
  function pick(f) {
    current = f
    collapsed.delete(f.group)
    scratch = seed(f).state
    trail = []
  }
  function paths(f) {
    const [, entry, action, feedback, back] = copy(f)
    return (
      '<ol class="tc-path">' +
      [t('入口', 'Start'), t('操作', 'Input'), t('预期', 'Expected'), t('返回', 'Return')]
        .map((k, i) => '<li><span>' + k + '</span><div>' + [entry, action, feedback, back][i] + '</div></li>')
        .join('') +
      '</ol>'
    )
  }
  function detail() {
    return (
      '<div class="tc-meta">' +
      current.id +
      '<b>' +
      labelScope(current) +
      '</b></div><h2>' +
      copy(current)[0] +
      '</h2>' +
      paths(current) +
      '<div class="tc-actions">' +
      button('live', icon(Play) + t('到模拟器试用', 'Try in simulator'), 'class="tc-primary"') +
      button(
        section === 'wire' ? 'map' : 'wire',
        section === 'wire' ? t('功能框架', 'Map') : t('操作草图', 'Wireframe'),
      ) +
      button('checks', t('记录', 'Log')) +
      '</div>'
    )
  }
  const collapsed = new Set()
  function map() {
    return navigation(t, current, collapsed) +
      '<div class="tc-inspect" id="tcDetail">' +
      button('tree',t('↑ 返回所选分支','↑ Back to selected branch'),'class="nt-return"') +
      detail() + '</div>'
  }
  const langUi = (cn) =>
    t(
      cn,
      {
        返回: 'Back',
        上一项: 'Previous',
        下一项: 'Next',
        确认: 'Enter',
        电源: 'Power',
        长按: 'Hold',
        短按: 'Tap',
        切换灯效: 'Next effect',
        开关: 'Toggle',
        屏幕亮度: 'Screen brightness',
        '息屏 / 唤醒': 'Blank / wake',
        灯光键: 'Light key',
        灯光: 'Light',
        灯效: 'Effect',
        '底座 RGB': 'Base RGB',
        减亮: 'Dim',
        增亮: 'Brighten',
        侧旋钮: 'Side dial',
      }[cn] || cn,
    )
  function wire() {
    return (
      '<div class="tc-wire"><div class="tc-sketch"><div class="tc-prototype"><div class="tc-wireHead">600 × 1024' +
      button('restart', icon(RotateCcw), 'title="' + t('重来', 'Restart') + '"') +
      '</div><div id="tcMock"></div><div id="wireDeck"></div></div></div><div class="tc-trace"><div class="tc-traceTitle">' +
      t('输入回放', 'Input history') +
      '</div><ol id="tcSteps"></ol><div id="quickSketch"></div><p>' +
      t(
        '草图与整机共用屏幕和按键逻辑，空间舱为示意。草图不改已有设置。外部服务未接入时仅显示连接条件。标尺与导入请到模拟器试用。',
        'Private sketch with shared LCD and inputs, schematic chamber. Disconnected services show connection requirements. Use the simulator for calibration and imports.',
      ) +
      '</p></div></div><div class="tc-inspect"><select id="wireFeature" aria-label="' +
      t('场景起点', 'Entry point') +
      '">' +
      features
        .map(
          (f) =>
            '<option value="' +
            f.id +
            '" ' +
            (current === f ? 'selected' : '') +
            '>' +
            groupName(f) +
            ' / ' +
            copy(f)[0] +
            '</option>',
        )
        .join('') +
      '</select>' +
      detail() +
      '</div>'
    )
  }
  function baseState() {
    if (!scratch.on || !scratch.baseLight) return 'RGB · ' + t('已关闭', 'Off')
    const effect = effectName(scratch)
    const mode = scratch.baseMode ? t('动态', 'Dynamic') : t('静态', 'Static')
    return 'RGB · ' + mode + ' · ' + t(effect, translate(effect, 'en')) + ' · ' + scratch.baseBrightness + '%'
  }
  function steps(op, delta = 1) {
    if (op) {
      input(scratch, op, delta)
      const label = {
        turn: t('主旋钮', 'Dial'),
        dim: t('侧旋钮', 'Side'),
        side: t('短按侧旋钮', 'Press side dial'),
        back: t('返回', 'Back'),
        lamp: t('短按灯光键', 'Tap light key'),
        lampHold: t('长按灯光键', 'Hold light key'),
        power: t('电源', 'Power'),
        enter: t('按压', 'Press'),
      }[op]
      trail.push([
        label + (['dim', 'turn'].includes(op) ? (delta > 0 ? ' +' : ' ') + delta : ''),
        scratch.on && (op === 'lamp' || op === 'lampHold') ? baseState()
          : scratch.on && op === 'dim' ? t('屏幕光', 'Screen') + ' · ' + scratch.screenBrightness + '%'
            : stateName(scratch, t),
      ])
      highlight(by('wireDeck'), op === 'lampHold' ? 'lamp' : op, delta)
      if (section === 'keys') followInput(root, op)
    }
    readDeck(by('wireDeck'), scratch)
    sketch.draw(op === 'turn' ? delta : undefined)
    if (by('quickSketch')) {
      const mode = scratch.mode
      const choose = (key, label) => button('mockToggle', label, 'data-key="' + key + '"')
      const extra =
        mode === 'photos'
          ? choose('crop', scratch.crop === 'cover' ? t('填满屏幕', 'Fill') : t('完整显示', 'Fit')) +
            choose('stamp', t('叠加时钟', 'Stamp') + (scratch.stamp ? ' ✓' : ''))
          : mode === 'chamber'
            ? choose('prop', [t('空舱', 'Empty'), t('手办', 'Figure'), t('盆栽', 'Plant')][scratch.prop]) +
              choose('clock', t('时间', 'Clock') + (scratch.clock ? ' ✓' : ''))
            : ''
      by('quickSketch').innerHTML =
        (scratch.on && scratch.screenAwake && scratch.page === 'show' ? extra : '') +
        (scratch.on ? choose('baseLight', baseState()) : '')
    }
    const list = trail.length ? trail : [[t('起点', 'Start'), stateName(scratch, t)]]
    by('tcSteps').innerHTML = list
      .slice(-6)
      .map(([a, b]) => '<li><small>' + a + '</small>' + icon(ArrowRight) + b + '</li>')
      .join('')
  }
  function keys() {
    return (
      keyTree(t) +
      '<div class="tc-inspect"><div class="tc-meta">03B / INPUT</div><h2>' +
      t('按键示意', 'Controls') +
      '</h2><div class="tc-keyHelp">' +
      t('上排 · 正面按键与主旋钮', 'Top · Front controls and dial') +
      '</div><div id="wireDeck"></div><div class="tc-keyHelp">' +
      t('下排 · 灯键和侧面的扁旋钮', 'Bottom · Light key and side dial') +
      '</div><div id="tcMock" hidden></div><ol id="tcSteps"></ol><p>' +
      t(
        '侧旋钮转动调屏幕亮度，短按熄屏或原地唤醒。灯光键短按切下一项，长按满 800 ms 开关底座 RGB。试按后核对高亮分支。',
        'Turn the side dial to dim or brighten the screen. Press to blank or wake. Tap the light key for the next preset or hold 800 ms to toggle RGB. Check the highlighted branch.',
      ) +
      '</p><div class="tc-actions">' +
      button('wire', t('查看交互草图', 'Open wireframe') + icon(ArrowRight), 'class="tc-primary"') +
      '</div></div>'
    )
  }
  function rules() {
    return (
      '<div class="tc-rules">' +
      standardGroups
        .map(
          ([cn, en, rows]) =>
            '<div><h3>' +
            t(cn, en) +
            '</h3>' +
            rows
              .map(([label, z, e]) => '<div><strong>' + label + '</strong><span>' + t(z, e) + '</span></div>')
              .join('') +
            '</div>',
        )
        .join('') +
      '</div>'
    )
  }
  function checks() {
    const items = features.filter((f) => filter === 'all' || record(f).status === filter)
    const options = (rows, value) =>
      rows
        .map(
          (row) =>
            '<option value="' +
            row[0] +
            '" ' +
            (row[0] === value ? 'selected' : '') +
            '>' +
            text(row) +
            '</option>',
        )
        .join('')
    const fields =
      '<div class="tc-filters"><select id="tcSource" aria-label="' +
      t('验证环境', 'Evidence source') +
      '">' +
      options(sources, source) +
      '</select><select id="tcFilter" aria-label="' +
      t('进度筛选', 'Status filter') +
      '">' +
      options([['all', '全部状态', 'All states'], ...statusList], filter) +
      '</select>' +
      button('export', icon(FileDown) + 'JSON') +
      button('report', icon(Printer) + t('报告', 'Report')) +
      '</div>'
    const results = items
      .map((f) =>
        button(
          'choose',
          '<small>' +
            f.id +
            '</small><span>' +
            copy(f)[0] +
            '</span><strong class="tc-' +
            record(f).status +
            '">' +
            text(status(f)) +
            '</strong>',
          'data-feature="' + f.id + '" ' + active(f === current),
        ),
      )
      .join('')
    return (
      '<div class="tc-reviewList">' +
      fields +
      '<div class="tc-progress"><i style="width:' +
      (done() / features.length) * 100 +
      '%"></i></div><div class="tc-legend">' +
      done() +
      ' / ' +
      features.length +
      ' ' +
      t(
        '通过 · 不同环境分别记录，结果仅保存在当前浏览器。',
        'passed · separate evidence by environment, saved in this browser only.',
      ) +
      '</div>' +
      (results || '<p>' + t('没有符合条件的项目', 'No matching items') + '</p>') +
      '</div><div class="tc-inspect" id="tcDetail"><div class="tc-meta">' +
      current.id +
      '<b>' +
      text(sources.find((s) => s[0] === source)) +
      '</b></div><h2>' +
      copy(current)[0] +
      '</h2>' +
      paths(current) +
      '<div class="tc-verdict">' +
      statusList
        .map((row) =>
          button(
            'mark',
            text(row),
            'data-state="' + row[0] + '" ' + active(record(current).status === row[0]),
          ),
        )
        .join('') +
      '</div><textarea id="tcNotes" maxlength="1600" placeholder="' +
      t('实测值、设备版本、问题和复现步骤…', 'Measurements, build, issue and steps…') +
      '">' +
      esc(record(current).note) +
      '</textarea><div id="tcSaved"></div><div class="tc-actions">' +
      button('live', icon(Play) + t('试用', 'Try'), 'class="tc-primary"') +
      button('next', t('下一项', 'Next') + icon(ArrowRight)) +
      '</div></div>'
    )
  }

  function saved() {
    if (!by('tcSaved')) return
    const date = record(current).date
    by('tcSaved').textContent = !persistent
      ? t('未能写入浏览器，请先导出报告', 'Storage unavailable. Export the report.')
      : date
        ? t('已存于本机 · ', 'Saved · ') + new Date(date).toLocaleString()
        : t('待手动记录', 'Awaiting review')
  }
  function save(change) {
    const id = tag(current)
    if (persistent) log = read()
    log[id] = {
      ...record(current),
      ...change,
      date: new Date().toISOString(),
      ui: uiLanguage(),
      lcd: lcdLanguage(),
      viewport: [innerWidth, innerHeight, devicePixelRatio],
    }
    try {
      localStorage.setItem(key, JSON.stringify(log))
      persistent = true
    } catch {
      persistent = false
    }
    saved()
  }
  function download(json) {
    const stamp = new Date().toISOString()
    const body = {
      version,
      model: '03B',
      date: stamp,
      env: navigator.userAgent,
      ui: uiLanguage(),
      lcd: lcdLanguage(),
      records: log,
      features,
    }
    const report =
      '<!doctype html><html lang="' +
      t('zh-CN', 'en') +
      '"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TimesCube 03B</title><style>body{font:15px/1.6 system-ui;color:#202226;max-width:1000px;margin:auto;padding:4%}h1{font-size:32px}h2{font-size:18px}section{break-inside:avoid;border-top:1px solid #aaa;padding:12px 0}b{color:#954318}p{white-space:pre-wrap;overflow-wrap:anywhere}small{color:#626677}li{margin-bottom:5px}</style><h1>TimesCube 03B · ' +
      t('项目走查', 'Walkthrough') +
      '</h1><p>' +
      version +
      ' / ' +
      stamp +
      ' / ' +
      uiLanguage() +
      ' + ' +
      lcdLanguage() +
      '</p><small>' +
      esc(navigator.userAgent) +
      '</small>' +
      features
        .map(
          (f) =>
            '<section><h2>' +
            f.id +
            ' · ' +
            copy(f)[0] +
            '</h2>' +
            paths(f) +
            '<p>' +
            sources
              .map((row) => {
                const r = log[f.id + '/' + row[0]]
                return (
                  '<b>' +
                  text(row) +
                  ' · ' +
                  text(statusList.find((x) => x[0] === (r?.status || 'todo'))) +
                  '</b>' +
                  (r
                    ? ' <small>' +
                      esc([r.date, r.ui, r.lcd, r.viewport].join(' / ')) +
                      '</small><br>' +
                      esc(r.note)
                    : '')
                )
              })
              .join('<br>') +
            '</p></section>',
        )
        .join('') +
      '</html>'
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([json ? JSON.stringify(body, null, 2) : report], {
        type: json ? 'application/json' : 'text/html;charset=utf-8',
      }),
    )
    a.download = 'TimesCube-03B-' + stamp.slice(0, 19).replaceAll(':', '-') + (json ? '.json' : '.html')
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  }
  function draw(keep = false) {
    const mapTop = root.querySelector('.nt-map')?.scrollTop || 0
    const prev = root.querySelector('.tc-body')?.scrollTop || 0
    const listTop = root.querySelector('.tc-reviewList')?.scrollTop || 0
    root.innerHTML =
      '<div class="tc-header"><div id="reviewTitle">' +
      icon(Workflow) +
      'TimesCube <small>/ ' +
      t('项目走查', 'Review') +
      '</small></div><span>v' +
      version +
      '</span>' +
      button('close', icon(X), 'aria-label="' + t('关闭', 'Close') + '"') +
      '</div><div class="tc-tabs">' +
      tabs.map((row) => button(row[0], text(row), active(section === row[0]))).join('') +
      '</div><div class="tc-body tc-' +
      section +
      '">' +
      { map, keys, wire, rules, checks }[section]() +
      '</div>'
    for (const branch of root.querySelectorAll('[data-route]')) {
      branch.ontoggle = () => {
        if (!branch.isConnected) return
        if (branch.open) collapsed.delete(branch.dataset.route)
        else collapsed.add(branch.dataset.route)
      }
    }
    sketch.watch(!!by('wireDeck'))
    if (by('wireDeck')) {
      makeDeck(by('wireDeck'), langUi, steps)
      steps()
    }
    saved()
    if (keep) {
      root.querySelector('.tc-body').scrollTop = prev
      if (section === 'map') root.querySelector('.nt-map').scrollTop = mapTop
      if (root.querySelector('.tc-reviewList')) root.querySelector('.tc-reviewList').scrollTop = listTop
    }
    root.querySelector('.tc-tabs [aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'nearest' })
    locationState()
  }
  function finish() {
    if (!running) return
    running = false
    restore()
    by('caseReturn')?.remove()
  }
  function open(page, id) {
    finish()
    if (tabs.some((row) => row[0] === page)) section = page
    if (getFeature(id)) pick(getFeature(id))
    if (!root.open) root.showModal()
    draw()
    const focus = root.querySelector('#tcMock canvas') || root.querySelector('[data-action="close"]')
    focus.focus({ preventScroll: true })
    if (section === 'map' && id) {
      root.querySelector('.nt-map [aria-pressed=true]')?.scrollIntoView({block:'nearest'})
    }
    schedule()
  }
  function live() {
    root.close()
    locationState()
    if (current.start === 'phone' || current.id === 'face.locale' || current.id === 'tool.lang') {
      show(current.start === 'phone' ? 'phone' : 'language')
      return
    }
    if (current.id === 'tool.memory') {
      show('debug')
      by('reset').scrollIntoView({ block: 'nearest' })
      return
    }
    running = true
    tryCase(seed(current))
    if (current.start === 'base') {
      const select = by('view3d')
      select.value = 'bottom'
      select.dispatchEvent(new Event('change'))
    }
    const back = document.createElement('button')
    back.id = 'caseReturn'
    back.setAttribute('data-localized', '')
    back.innerHTML = icon(CornerDownLeft) + t('返回走查', 'Back to review')
    back.title = copy(current)[0]
    back.onclick = () => open('checks', current.id)
    by('topTools').before(back)
    if (current.start === 'scale' || current.id === 'tool.pixel') show('ruler')
  }
  root.addEventListener('close', () => {
    if (!root.open) {
      sketch.watch(false)
      locationState()
    }
  })
  root.addEventListener('input', (e) => {
    if (e.target.id === 'tcNotes') save({ note: e.target.value })
  })
  root.addEventListener('change', (e) => {
    const target = e.target
    if (target.id === 'wireFeature') pick(getFeature(target.value))
    else if (target.id === 'tcSource') source = target.value
    else if (target.id === 'tcFilter') filter = target.value
    else return
    draw()
  })
  const lampKeyboard = lightKeyboard(root,steps)
  root.addEventListener('keydown', (e) => {
    if (!by('wireDeck') || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,select'))
      return
    const op = shortcut(scratch, e.key.length===1 ? e.key.toLowerCase() : e.key)
    if (!op || (e.key === 'Escape' && scratch.page === 'show' && !scratch.quick) ||
      (e.key === 'Enter' && e.target.closest('button') && !e.target.closest('#wireDeck'))) return
    e.preventDefault()
    if (op[0] === 'lamp') return lampKeyboard(e)
    if (op[0] === 'turn') root.querySelector('#tcMock canvas')?.focus({ preventScroll: true })
    if (!e.repeat || ['turn', 'dim'].includes(op[0])) steps(...op)
  })
  root.addEventListener('click', (e) => {
    const target = e.target.closest('button')
    if (!target) return
    if (target.dataset.nav) {
      for (const node of root.querySelectorAll('[data-route]')) {
        node.open = target.dataset.nav === 'all'
        if (node.open) collapsed.delete(node.dataset.route)
        else collapsed.add(node.dataset.route)
      }
      return
    }
    if (target.dataset.action === 'tree') {
      root.querySelector('.nt-map [aria-pressed=true]')?.scrollIntoView({block:'center'})
      return
    }
    if (target.dataset.expand) {
      for (const node of root.querySelectorAll('.km-branches details')) node.open = target.dataset.expand === 'all'
      return
    }
    if (target.hasAttribute('data-press')) {
      steps('enter')
      return
    }
    const { action, feature, state } = target.dataset
    if (!action) return
    if (tabs.some((row) => row[0] === action)) {
      section = action
      draw()
      return
    }
    if (action === 'close') return root.close()
    if (action === 'live') return live()
    if (action === 'mockToggle') {
      const k = target.dataset.key
      if (k === 'baseLight') return steps('lampHold')
      if (k === 'prop') scratch.prop = (scratch.prop + 1) % 3
      else if (k === 'crop') scratch.crop = scratch.crop === 'cover' ? 'contain' : 'cover'
      else scratch[k] = !scratch[k]
      trail.push([target.textContent, stateName(scratch, t)])
      steps()
      return
    }
    if (action === 'restart') {
      pick(current)
      draw(true)
      return
    }
    if (action === 'mark') {
      save({ status: state })
      draw(true)
      return
    }
    if (action === 'report' || action === 'export') return download(action === 'export')
    if (action === 'choose' || action === 'next') {
      pick(
        action === 'choose'
          ? getFeature(feature)
          : features[(features.indexOf(current) + 1) % features.length],
      )
      draw(true)
      if (innerWidth <= 820) by('tcDetail').scrollIntoView({ block: 'start' })
      else root.querySelector('[data-feature="' + current.id + '"]')?.scrollIntoView({ block: 'nearest' })
    }
  })
  return {
    open,
    refresh() {
      if (root.open) draw(true)
    },
  }
}
