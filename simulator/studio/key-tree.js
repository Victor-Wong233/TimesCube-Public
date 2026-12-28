import { controlRules } from './standards.js'
import './key-tree.css'

// Each branch follows the same order as the device controls in the handbook.
const paths = [
  [
    ['首次使用', '选择语言、搜索 Wi-Fi 或跳过', 'First use', 'Choose language, search Wi-Fi or skip'],
    ['主页快切', '左右键或旋钮滑动五卡。已安装表盘 → 手办 → 盆栽 → 首款表盘', 'Quick preview', 'Arrows or dial slide five cards. Installed faces → figure → plant → first face'],
    ['空舱 / 数字场景', '含视频。从上次表盘快切，场景在内容面板选择', 'Empty / digital', 'Including clips. Resume from the last face. Select scenes in Content'],
    ['连转 / 反转', '逐格累计。停转 160 ms 应用最后一项，再过 1200 ms 收起', 'Keep turning', 'Count every step in either direction. Apply after 160 ms idle. Hide 1200 ms later'],
    ['照片主页', '仅在当前相簿内换图', 'Photo home', 'Cycle only within the current album'],
    ['相簿 / 表盘', '移动网格焦点、浏览大图或预览款式', 'Content', 'Move through grid, preview photos or faces'],
    ['实用工具', '移动操作焦点、调时长或分数、切换日期', 'Utilities', 'Select action, change duration, score or date'],
    ['菜单 / 选项', '移动焦点，按下确认', 'Menus', 'Move focus, press to confirm'],
    ['亮度', '单独调屏幕光或底座 RGB，每格 ±5%，即时生效', 'Brightness', 'Screen or base RGB, 5 points per step, applied live'],
    ['颜色 / 灯效', '浏览屏幕七色、底座类型、8 种静态灯光或 8 种动态灯效', 'Colour / effect', 'Browse seven screen colours, RGB type and eight presets per type'],
    ['设备偏好', '滚动分组列表，预选风速或温度单位，按下保存', 'Preferences', 'Scroll groups and preview units. Press to save'],
  ],
  [
    ['首次使用', '确认语言 → Wi-Fi → 跳过 → 星环主页', 'First use', 'Confirm language → setup or skip → Orbit'],
    ['主页 / 快切', '普通表盘和摆件打开主菜单。快切选中照片表盘时应用并进入对应相簿', 'Home / preview', 'Open menu. On photo face preview, apply and open its album'],
    ['网格 / 表盘', '操作 → 查看或应用，移除需再次确认', 'Library', 'Actions → preview or apply. Confirm removals'],
    ['计时工具', '执行所选操作，如开始、暂停或继续', 'Timers', 'Run selected action such as start, pause or resume'],
    ['菜单 / 选项', '进入功能或应用选择', 'Menus', 'Open item or apply selection'],
    ['亮度 / 开关', '按下保留亮度。底座开关行直接切换 RGB', 'Levels / switch', 'Press to keep brightness. Toggle RGB on its switch row'],
    ['颜色 / 灯效', '应用颜色、灯光类型或效果，底座四区联动', 'Colour / effect', 'Apply screen colour, RGB type or effect. All four zones work together'],
    ['关于', '按下切换自动更新，亮度与像素网格各自独立', 'About', 'Press to toggle auto update independently of the display controls'],
    ['系统管理', '重置、清除分别确认，默认取消。确认重置回首启，清除回原行', 'System', 'Separate confirmations default to Cancel. Reset goes to setup. Clear returns to the same row'],
    ['整机休眠', '仅唤醒，保留原内容', 'Asleep', 'Wake without opening menu'],
  ],
  [
    ['首次使用', '网络列表退至 Wi-Fi，Wi-Fi 退至语言，首屏不跳过', 'Setup', 'Back from list to Wi-Fi and language. Cannot bypass first page'],
    ['单位和日期格式', '退出弹窗，保留原值', 'Units and date format', 'Dismiss without applying changes'],
    ['实用工具', '退编辑或详情。番茄钟离页结束，秒表和倒计时继续运行', 'Tools', 'Leave details. Pomodoro stops, stopwatch and countdown continue'],
    ['灯光控制', '保留亮度，取消未确认的选色、类型和效果，回到原行', 'Lighting', 'Keep brightness. Cancel pending colours, types or effects and restore focus'],
    ['播放速度', '按下编辑，右转加快，按下保存，返回取消', 'Slide speed', 'Press to edit, turn right for faster playback, press to save or back to cancel'],
    ['设置页', '取消未确认的单位或系统操作，返回原行', 'Settings', 'Discard pending units or system actions and return to the same row'],
    ['菜单', '返回原展示页', 'Menu', 'Restore previous display'],
    ['照片', '返回上次表盘', 'Photos', 'Return to last face'],
    ['照片表盘','预览返回不改图，逐层回到表盘，再返回进入主菜单','Photo faces','Back leaves preview unchanged. Back from face opens menu'],
    ['表盘 / 摆件', '停留在当前页，返回不撤销快切', 'Face / object', 'Stay on the home screen. Back does not undo a quick switch'],
  ],
  [
    ['开机', '收起菜单，暂停轮播，整机休眠', 'On', 'Close menu, pause slides and sleep'],
    ['整机休眠', '电源或主旋钮唤醒。保留首启引导进度', 'Asleep', 'Wake with Power or the main dial. Keep setup progress'],
  ],
  [
    ['旋转 · [ / ]', '唤醒并统一调屏幕光亮度，每格 ±5%，底座亮度不变', 'Turn · [ / ]', 'Wake and adjust screen brightness in 5-point steps, leaving RGB unchanged'],
    ['短按 · S', '仅熄屏，放弃未应用的快切目标。保留页面、计时和 RGB', 'Press · S', 'Blank the screen and drop pending previews. Keep the page, timers and RGB'],
    ['再按 · S', '原地唤醒，核对焦点和经过的时间', 'Again · S', 'Wake on the same page. Check focus and elapsed time'],
  ],
  [
    ['短按 · L', '在当前类型中切下一项。关闭时同时点亮底座 RGB', 'Tap · L', 'Advance within the current RGB type, turning it on if off'],
    ['长按 · L', '满 800 ms 只开关底座 RGB，保留原选择，松手不再切换', 'Hold · L', 'At 800 ms toggle RGB once and keep the selection. No extra action on release'],
    ['屏幕光', '亮度、颜色和亮灭状态不受灯光键影响', 'Screen', 'Screen brightness, colour and wake state stay unchanged'],
  ],
  [
    ['点按', '展示页打开菜单，点菜单卡片直接进入', 'Tap', 'Open menu or enter a card'],
    [
      '正面 / 屏幕',
      '横滑换项，列表可竖滑，放大后平移',
      'Front / LCD',
      'Swipe to browse, scroll lists or pan when enlarged',
    ],
    ['3D 整机', '单指旋转，双指缩放', '3D model', 'Drag to orbit, pinch to zoom'],
  ],
]
export function keyTree(t) {
  const branches = controlRules
    .map(([cn, en, hot], i) => {
      const leaves = paths[i]
        .map(([a, b, c, d]) => `<li><b>${t(a, c)}</b><span>${t(b, d)}</span></li>`)
        .join('')
      return `<details open><summary><strong>${t(cn, en)}</strong><kbd>${hot}</kbd></summary>
      <ul>${leaves}</ul></details>`
    })
    .join('')
  return `<div class="tc-keyMap">
    <div class="km-tools"><b>${t('按键逻辑思维导图', 'Control mind map')}</b>
      <button data-expand="all">${t('展开全部', 'Expand all')}</button>
      <button data-expand="none">${t('全部收起', 'Collapse all')}</button></div>
    <div class="km-tree"><div class="km-root">TimesCube<small>${t('按键与手势', 'Controls')}</small></div>
      <div class="km-branches">${branches}</div></div>
    <p>${t('主旋钮每圈 20 格，每格 18°，拖动 15 px 一格。滑动超过 32 px 切换。侧旋钮短按保留页面，电源键使整机休眠。Esc 优先关闭弹窗或退出专注。', '20 steps per turn, 18° or 15 px per step. Swipe over 32 px. Side press preserves the page. Power puts the whole device to sleep. Esc closes dialogs or focus mode first.')}</p>
  </div>`
}
export function followInput(root, action) {
  const branches = root.querySelectorAll('.km-branches details')
  const index = { turn: 0, enter: 1, back: 2, power: 3, dim: 4, side: 4, lamp: 5, lampHold: 5 }[action]
  branches.forEach((node, i) => {
    node.classList.toggle('is-current', i === index)
    if (i === index) node.open = true
  })
}
