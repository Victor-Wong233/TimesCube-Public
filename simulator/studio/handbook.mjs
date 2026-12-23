import { chromium } from 'playwright'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { features, groups, version } from './catalog.js'
import { standardGroups, controlRules } from './standards.js'
import { menu, stack } from '../menu/geometry.js'
import { languages } from '../locale/catalog.js'
const dir = resolve(process.argv[2] || '.local/handbook')
const hero = process.argv[3]
  ? 'data:image/png;base64,' + readFileSync(resolve(process.argv[3])).toString('base64')
  : ''
mkdirSync(dir, { recursive: true })
const output = join(dir, 'TimesCube-03B-项目走查手册')
const base = 'http://127.0.0.1:4820/'
const pages = []
const link = (q, text) => '<a href="' + base + q + '">' + text + ' ↗</a>'
const n = (i) => String(i).padStart(2, '0')
function sheet(section, title, desc, markup) {
  pages.push(
    '<section><div class="folio"><b>Times<span>Cube</span>　/　03B</b><em>' +
      section +
      '</em></div><h1>' +
      title +
      '</h1><p class="intro">' +
      desc +
      '</p>' +
      markup +
      '<footer><b>TimesCube　·　交互与显示规范　/　' +
      version +
      '</b><i>' +
      n(pages.length + 1) +
      '</i></footer></section>',
  )
}
const styles = `
@page{size:A4 landscape;margin:0}
*{box-sizing:border-box}body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;font:14px/1.53 "Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",system-ui,sans-serif;color:#20232a;background:#b5b6b8}
section{position:relative;break-after:page;background:#f8f8f6;width:297mm;height:209.8mm;margin:0 auto;padding:37px 56px 52px;overflow:hidden}section:last-child{break-after:auto}
.folio,footer,.pair,.trail,.legend{display:flex;align-items:center;justify-content:space-between;gap:18px}
.folio{border-bottom:1px solid #c8cbce;padding-bottom:13px;font-size:15px}span,a{color:#be500c}a{text-decoration:none;font-weight:600}
em,i{font-style:normal;font-size:12px;letter-spacing:2px;font-weight:600;color:#545b64}
footer{position:absolute;bottom:25px;left:56px;right:56px;border-top:1px solid #cacdd1;padding-top:10px;color:#6f747c;font-size:11px;letter-spacing:.45px}
h1{margin:27px 0 6px;font-size:33px;line-height:1.3;letter-spacing:-.6px}h2{font-size:20px;margin:0 0 10px}h3{font-size:16px;margin:0 0 7px}p{margin:0;color:#4c535e}.intro{font-size:14px;margin-bottom:26px}
.cover{color:white;background:#18191c;padding-top:56px}
.cover img{position:absolute;right:0;top:0;width:53%;height:100%;object-fit:cover;object-position:50% 47%}
.cover>div{position:relative;width:57%;height:100%;display:flex;flex-direction:column;align-items:flex-start}
.cover h1{font:610 77px/1 Arial,sans-serif;letter-spacing:-4px;margin:126px 0 15px}
.cover span,.cover a{color:#ff9148}.cover h2{font-weight:450;letter-spacing:2px;font-size:27px}
.cover p{color:#c1c6ce;max-width:445px;line-height:1.9;margin:19px 0;font-size:15px}
.cover .id{margin-top:auto;color:#b9bdc5;letter-spacing:1px}.cover em{color:#fff;letter-spacing:3px}
.structure{display:grid;grid-template-columns:repeat(3,1fr);gap:22px 36px}
.structure>div{border-top:2px solid #30343a;padding:13px 0 3px}
.structure h2{display:flex;line-height:1.15;gap:12px;align-items:baseline}
.structure a{display:flex;justify-content:space-between;align-items:center;border-top:1px solid #dcdee1;font-size:14px;font-weight:400;padding:4px 0;color:#31363c}
.structure small,small{font-size:12px;color:#68717c;font-family:Arial,sans-serif;letter-spacing:.25px}
.trail{background:#25292f;color:#fff;padding:14px 20px;font-size:15px;margin-bottom:25px}.trail b{color:#ff9959}
table{width:100%;border-collapse:collapse;text-align:left;font-size:14px;table-layout:fixed}
td,th{vertical-align:top;padding:12px 15px;border-bottom:1px solid #d5d9dd;line-height:1.68}
th{background:#e8e9e9;font-weight:550;color:#555c65}
td:first-child{font-weight:600}td small{display:block;margin-top:6px}td:first-child a{font-size:13px}
.controls td{padding:10px 12px}.controls tr td:nth-child(2){font-family:Arial,sans-serif;font-size:15px;white-space:nowrap;color:#ad4c13}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:50px}.cols h2{border-top:2px solid #24272a;padding-top:14px}
.rule{padding:3px 0;border-bottom:1px solid #ddd}.rule b{font-size:15px}.rule p{margin-top:2px;line-height:1.38;font-size:13px}
.legend{margin-top:28px;background:#f1e7dc;padding:16px 20px;color:#633412;font-size:14px}
.languages{display:grid;grid-template-columns:repeat(4,1fr);gap:0 24px;margin-top:17px}
.languages div{padding:11px 0;border-top:1px solid #d5d7da}
.languages small{width:74px;display:inline-block}
.wires{display:flex;justify-content:space-between;gap:24px;margin:5px 0 35px}
.wires>div{width:18%}.wires h3{margin:16px 0 5px}.wires p{font-size:13px;line-height:1.7}
.lcd{background:#1c1e24;color:white;width:155px;height:264.53px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:13px;border:4px solid #2c2f34;border-radius:14px;line-height:1.2}
.lcd b{font:32px/1.3 Arial}.lcd i{color:#cacbd3;font-size:10px;letter-spacing:.7px}
.lcd div{font-size:13px;padding:6px 13px;border:1px solid #555864;border-radius:16px;width:75%;text-align:center}
.lcd:has(.sel){position:relative;background:#c3c3c3;color:#35373b}
.lcd:has(.sel) div{position:absolute;left:50%;transform:translate(-50%,-50%);display:grid;place-items:center;padding:0;border-radius:40px;background:#ffffff55;border-color:#ffffffaa}
.lcd:has(.sel) .sel{background:linear-gradient(130deg,#ffdf81,#ffa59d);font-weight:bold;color:#131418}
.lcd:has(.light-list){background:#c3c3c3;color:#1b1c20;gap:8px}
.lcd .light-list{border:0;text-align:left;padding:0;width:90%;font-size:10px}
.light-list small{display:block;margin:8px 5px 4px}.light-list span{display:block;color:inherit;background:#ffffff44;padding:5px 8px}
.light-list span:first-of-type,.light-list span:nth-of-type(3){border-radius:9px 9px 0 0}
.light-list span:nth-of-type(2),.light-list span:last-child{border-radius:0 0 9px 9px}
.light-list span:first-of-type{background:#111;color:white;border-radius:9px}
.lcd svg{height:90px;width:110px}
.criteria{line-height:1.7;font-size:14px;padding-left:19px}
@media screen{section{margin:12px auto}body{padding:12px 0}}
`
pages.push(
  '<section class="cover">' +
    (hero ? '<img alt="03B 整机" src="' + hero + '">' : '') +
    '<div><em>03B　 /　 PRODUCT REVIEW　 ·　 ' +
    version +
    '</em><h1>Times<span>Cube</span></h1><h2>模拟器规范与项目走查手册</h2><p>7 英寸透明空间舱　 /　 600 × 1024　 /　 IPS<br>存储空间 4 Gb。沿 ' + features.length + ' 条路径，从首次开机开始核对交互、显示与返回逻辑。模拟器、手机、样机分别记录。</p>' +
    link('?review=map', '打开本机走查台') +
    '<div class="id">DIVOOM　 ·　 TIMESCUBE　 /　 DESIGN &amp; ENGINEERING</div></div></section>',
)
for (const [start, end, title, description] of [
  [0, 3, '首次使用与主页', '选择语言 → Wi-Fi → 跳过 → 星环主页 → 按下主旋钮进入菜单。点击功能编号可进入本机走查台。'],
  [3, 6, '灯光、工具与设备设置', '旋转主旋钮选择功能，按下确认，返回键逐层退出。服务未接入时仅说明连接条件。重置与清除分别确认。'],
  [6, 9, '通用操作与模拟器附录', '表盘主页快切可直接选手办和盆栽，内容面板可调试摆件和数字场景。手机预览使用真实局域网。'],
]) sheet(
  '01　 /　 SYSTEM MAP',
  title,
  description,
  '<div class="trail"><b>按下主旋钮</b>' + menu.join('<span>›</span>') + '<b>按下确认</b></div><div class="structure">' +
    groups.slice(start, end)
      .map(
        ([key, label], i) =>
          '<div><h2><span>' +
          n(start + i + 1) +
          '</span>' +
          label +
          '</h2>' +
          features
            .filter((f) => f.group === key)
            .map(
              (f) =>
                '<a href="' +
                base +
                '?review=map&amp;feature=' +
                f.id +
                '">' +
                f.cn[0] +
                '<small>' +
                f.id +
                ' ↗</small></a>',
            )
            .join('') +
          '</div>',
      )
      .join('') +
    '</div>',
)
const svg = (shape) =>
  '<svg viewBox="0 0 120 100" stroke="#bfc6cf" stroke-width="1.7" fill="none">' + shape + '</svg>'
const scenes = [
  [
    '主页快切',
    '转一格看五卡，停转 160 ms 后应用最后一项，再过 1200 ms 收起。按下进入菜单。',
    '<b>10:28</b><i>12月18日　周五</i>' +
      svg(
        '<circle cx="60" cy="50" r="33"/><ellipse cx="60" cy="50" rx="56" ry="9" transform="rotate(-19 60 50)" stroke="#ff954c"/>',
      ),
  ],
  [
    '菜单',
    '转动主旋钮选择，按下进入。按返回键退到当前内容。',
    stack(2).map(({name,y,width,height,scale,focus})=>
      '<div style="top:'+100*y/1024+'%;width:'+100*width/600+'%;height:'+100*height/1024+'%;font-size:'+9*scale+'px" class="'+(focus?'sel':'')+'">'+name+'</div>',
    ).join(''),
  ],
  [
    '照片',
    '旋转换图，可选完整显示和叠加时钟。返回到上一次表盘。',
    svg(
      '<rect x="5" y="5" width="110" height="90" rx="5"/><path d="M5 69l30-31 37 37 23-23 20 20"/><circle cx="83" cy="28" r="9"/>',
    ) + '<b>10:28</b>',
  ],
  [
    '模拟器空间舱',
    '表盘之后接手办和盆栽，前屏显示时间与日期。内容面板可调大小和朝向。',
    '<b>10:28</b>' +
      svg(
        '<rect x="35" y="5" width="50" height="32" rx="14"/><path d="M49 17v8m22-8v8M45 37l-5 37h41l-7-37M51 74v12m19-12v12"/><ellipse cx="60" cy="88" rx="47" ry="8" stroke="#ff9850"/>',
      ),
  ],
  [
    '灯光控制',
    '亮度实时调整。屏幕颜色、底座类型与效果按下应用，返回取消。四区联动。',
    '<strong>灯光控制</strong><div class="light-list"><small>屏幕光</small><span>亮度</span><span>颜色</span>' +
      '<small>底座 RGB 氛围灯</small><span>开关</span><span>灯光选择</span><span>静态灯光</span><span>亮度</span></div>',
  ],
]
sheet(
  '02　 /　 INTERACTION',
  '交互草图',
  '示意图用于检查层级与状态。实物尺寸、真实时钟、动画及导入操作在模拟器中核对。',
  '<div class="wires">' +
    scenes
      .map(
        ([title, hint, body], i) =>
          '<div><div class="lcd">' +
          body +
          '</div><h3><span>' +
          n(i + 1) +
          '</span>　' +
          title +
          '</h3><p>' +
          hint +
          '</p></div>',
      )
      .join('') +
    '</div><div class="legend">草图演练　　星环 → 反转一格看盆栽 → 再退一格看手办 → 停转应用 → 按下进菜单 → 返回仍是手办' +
    link('?review=wire&feature=face.browse', '操作草图') +
    '</div>',
)
function table(head, rows, widths, cls = '') {
  return (
    '<table class="' +
    cls +
    '"><colgroup>' +
    widths.map((w) => '<col style="width:' + w + '%">').join('') +
    '</colgroup><thead><tr>' +
    head.map((h) => '<th>' + h + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows.map((row) => '<tr>' + row.map((cell) => '<td>' + cell + '</td>').join('') + '</tr>').join('') +
    '</tbody></table>'
  )
}
sheet(
  '03　 /　 KEY LOGIC',
  '按键与手势',
  '电脑和平板常驻按键，手机点「按键」操作两只旋钮。验证侧旋钮熄屏和灯光键长按 800 ms。编码器、触控与实际时序以样机复测为准。',
  table(
    ['控件', '替代输入', '行为与边界'],
    controlRules.map(([a, , c, d]) => [a, c, d]),
    [18, 15, 67],
    'controls',
  ),
)
const groupRules = ([title, , rules]) =>
  '<div><h2>' +
  title +
  '</h2>' +
  rules.map(([name, rule]) => '<div class="rule"><b>' + name + '</b><p>' + rule + '</p></div>').join('') +
  '</div>'
sheet(
  '04　 /　 DISPLAY',
  '校准与排版',
  '浏览器设为 100%。打开「比例尺」，用直尺对齐橙色标线，勾选已核对并应用。手机与桌面分别保存。',
  '<div class="cols">' +
    groupRules(['显示基准、语言与快切', '', [...standardGroups[0][2], ...standardGroups[1][2].filter(([id]) => id === '19 × 19' || id === 'X 300 · Y 512')]]) +
    groupRules(['排版与色彩', '', standardGroups[1][2].filter(([id]) => id !== '19 × 19' && id !== 'X 300 · Y 512')]) +
    '</div><div class="legend">屏幕编号 __________　 DPR ________　 标线实测 ________ mm　 宽 ________ mm　 高 ________ mm' +
    link('?tool=ruler', '打开标尺') +
    '</div>',
)
sheet(
  '05　 /　 LOCALES & MOBILE',
  '语言与手机验收',
  '模拟器和显示屏可分别选择 19 种语言。检查组合时，至少覆盖不同语言的交叉设置与重载。',
  '<div class="languages">' +
    Object.entries(languages)
      .map(([code, title]) => '<div><small>' + code + '</small><b>' + title + '</b></div>')
      .join('') +
    '</div><div class="cols" style="margin-top:32px"><div><h2>界面与 LCD</h2><p>先切界面为法语、设备为日语。核对菜单、屏幕七色、两类底座灯光、六款表盘和日期。检查泰语上下标及德语、俄语长词，换回简体中文后复查照片原文件名。</p><p style="margin-top:18px">' +
    link('?tool=language', '打开语言设置') +
    '</p></div><div><h2>同网手机</h2><p>在电脑选择与手机同网的 IPv4 地址，启动预览并扫码。试单指转动、双指缩放、正面横滑及屏幕平移。更新快照后刷新，结束时点停止预览。</p><p style="margin-top:18px">' +
    link('?tool=phone', '打开手机预览') +
    '</p></div></div><div class="legend">电脑与手机偏好独立。入口仅在可信局域网使用，一次性入场，最长 8 小时。请勿将邀请码写入报告。</div>',
)
let offset = 0
for (const [key, title] of groups) {
  const cases = features.filter(f => f.group === key)
  const size = Math.ceil(cases.length / Math.ceil(cases.length / 4))
  for (let index = 0; index < cases.length; index += size) {
    const items = cases.slice(index, index + size)
    const start = offset
    const end = offset + items.length
    offset = end
    const tests = items.map((f) => [
      '<strong>' + f.cn[0] + '</strong><br>' + link('?review=checks&feature=' + f.id, f.id),
      f.cn[1] + '<br>' + f.cn[2],
      f.cn[3] + '<br><span>返回</span>　' + f.cn[4],
      '□ 通过<br>□ 问题<br>□ 待复核',
    ])
    sheet(
      '06　 /　 TEST CASES　 ·　 ' + n(start + 1) + ' — ' + n(end),
      title,
      '项目版本 ___________　 检查人 ___________　 日期 ___________　 环境　□ 模拟器　□ 实体手机　□ 硬件样机',
      table(['编号与项目', '入口及操作', '预期结果与返回', '结果'], tests, [19, 29, 39, 13]) +
        '<div class="legend">记录　　机型 / 固件 ___________　 语言组合 ___________　 偏差及证据 __________________________________</div>',
    )
  }
}
sheet(
  '07　 /　 HANDOFF',
  '异常与交接',
  '模拟器走通后，分别进行手机浏览器及硬件验收。可在走查记录页导出离线报告或结构化 JSON。',
  '<div class="cols">' +
    standardGroups.slice(2).map(groupRules).join('') +
    '</div><div class="legend">问题单　　附上功能编号、入口状态、按键顺序、预期与实测、版本及截图。' +
    link('?review=checks', '打开记录页') +
    '</div>',
)
const html =
  '<!DOCTYPE html><html lang="zh-Hans"><meta charset="utf-8"><title>TimesCube 03B · 项目走查手册</title><style>' +
  styles +
  '</style><body>' +
  pages.join('') +
  '</body></html>'
writeFileSync(output + '.html', html)
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage()
  await page.emulateMedia({ media: 'print' })
  await page.setContent(html, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  const gaps = await page.locator('section').evaluateAll((pages) =>
    pages.map((section) => {
      const foot = section.querySelector('footer')
      return foot
        ? Math.floor(
            foot.getBoundingClientRect().top - foot.previousElementSibling.getBoundingClientRect().bottom,
          )
        : 0
    }),
  )
  console.log('Footer clearances', gaps)
  if (gaps.some((n) => n < 0)) throw Error('Check page height')
  await page.pdf({ path: output + '.pdf', preferCSSPageSize: true, printBackground: true, outline: true })
  console.log('PDF and HTML', pages.length, 'pages', output)
} finally {
  await browser.close()
}
