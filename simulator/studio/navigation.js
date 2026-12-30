import { menu } from '../menu/geometry.js'
import { features, groups } from './catalog.js'
import './navigation.css'

// Group IDs are stable even when an individual route gains another check.
const paths = {
  setup: [
    ['选择语言','旋转浏览 19 种语言，按下确认 → 配网','Language','Browse 19 languages, press to continue'],
    ['搜索 Wi-Fi','查看网络列表 → 返回 Wi-Fi → 跳过','Wi-Fi','Browse networks → Back → Skip'],
    ['进入主页','跳过 → 星环表盘 → 按下主旋钮','Home','Skip → Orbit → press the dial'],
  ],
  face: [
    ['表盘预览','旋转浏览内置和已下载款，按下 → 应用 / 收藏 / 移除下载款','Preview','Turn through installed faces → apply, save or remove a download'],
    ['分类','返回顶部 → 最近使用 / 收藏 / 全部，记忆各栏位置','Filter','Back to Recent / Favourites / All. Restore each position'],
    ['光影时钟','按下主旋钮 → 相簿 → 整本轮播 / 浏览照片 → 查看或仅使用单张','Light & Shadow','Dial → album → slideshow or browse → preview or apply one'],
    ['海岸假日','按下 → 选择组件 → 顶部或右下独立选图，左下选系统相簿 → 应用后回到组件','Coastal Getaway','Press → select component → private top/right photo or shared left album → apply and return'],
    ['方寸时光 / 日光手记 / 宽景时钟 / 横幅拾光 / 长幅印象','按下 → 专属照片 → 查看或仅使用单张。照片表盘主页按返回进入菜单','Photo widgets','Press → private photos → preview or apply one. Back on photo face opens menu'],
    ['应用','管理列表按下应用回主页，返回放弃列表预览','Apply','In the library, apply to return home. Back discards the library preview'],
  ],
  photo: [
    ['设备相册等六个相簿','网格 → 操作 → 查看或从当前照片播放。照片主页返回表盘','Albums','Grid → actions → preview or play. Back from photo home restores clock'],
    ['移除照片','单张或全部，二次确认默认取消。导入在模拟器内容面板','Remove','One or all. Confirm or cancel. Import via simulator Content'],
    ['显示方式','填满屏幕 / 完整显示 → 按下应用','Fit','Fill / contain → press to apply'],
    ['自动轮播','关闭 / 5 / 15 / 60 秒，进入菜单暂停','Slideshow','Off / 5 / 15 / 60 s. Menus pause playback'],
    ['叠加时钟','按下切换。返回逐层回到原展示','Clock','Press to toggle. Back through menus to display'],
  ],
  light: [
    ['屏幕光 · 亮度','旋转每格 ±5%，实时生效。按下或返回保留','Screen level','Turn in 5-point steps, applied live. Press or Back to keep'],
    ['屏幕光 · 颜色','从七色中选择，按下应用，返回取消','Screen colour','Choose from seven colours. Press to apply, Back to cancel'],
    ['底座 RGB · 开关','按下直接开关，焦点留在本行','RGB switch','Press to toggle. Focus stays on this row'],
    ['灯光选择','静态灯光 / 动态灯效 → 按下切换类型，返回取消','RGB type','Static or dynamic → press to switch, Back to cancel'],
    ['静态 / 动态','静态、动态各 8 种。确认后四区联动，两类分别记忆','Static / dynamic','Eight choices per type. Press to apply to all zones. Each type remembers its choice'],
    ['底座 RGB · 亮度','旋转同步调整四区，每格 ±5%。按下或返回保留','RGB level','Adjust all zones in 5-point steps. Press or Back to keep'],
    ['返回','编辑页 → 原分组对应行 → 主菜单的灯光控制 → 原展示','Back','Editor → same group and row → Lighting in main menu → display'],
  ],
  utility: [
    ['番茄钟','设置时长和轮次，按下开始 / 暂停 / 继续。离页结束','Pomodoro','Set intervals and repeats. Start, pause, resume. Exit ends plan'],
    ['秒表','开始 → 计次 → 暂停 → 浏览记录或归零','Stopwatch','Start → laps → pause → review laps or reset'],
    ['倒计时','时长 → 开始 → 暂停 / 继续 → 结束提示。可离页计时','Countdown','Set time → start → pause / resume → completion. Continues off-page'],
    ['计分板','选 A / B → 按下编辑，旋转加减分，重置需确认','Scores','Select A or B, press to edit, turn to score. Confirm reset'],
    ['日历','选日期 → 日程 / 切月 / 今天 / 日历设置 → Google / Microsoft 服务状态','Calendar','Select day → agenda, month, today or calendar settings → Google / Microsoft service status'],
    ['返回','先退出编辑或详情，再回工具原行 → 主菜单','Back','Leave editor or details first → tools row → main menu'],
  ],
  settings: [
    ['屏幕亮度','旋转统一调整，按下或返回保留，与侧旋钮和灯光控制同步','Screen brightness','Turn to adjust. Press or go back to keep. Shared with side dial and Lighting'],
    ['幻灯片设置','播放速度、相框背景、照片显示顺序、倒转显示顺序、显示标题、显示时钟、显示天气和温度','Slideshow settings','Speed, frame, order, reverse, title, clock and weather'],
    ['夜间模式','开启 → 开始、结束、亮度。关闭隐藏关联项','Night mode','Enable for start, end and brightness. Disable to hide them'],
    ['APP配网','等待 App 配网 → 成功进入主页，返回取消','App setup','Wait for app → Home on success or Back to cancel'],
    ['Wi-Fi','添加新的 Wi-Fi 网络 → 搜索 → 开放网络确认 / 加密网络键盘 → 返回原行','Wi-Fi','Add network → Search → Confirm or enter password → Back'],
    ['日期格式','24 小时制、日期格式，确认后回显','Date format','24-hour clock and date order. Confirm to apply'],
    ['风速单位','m/s、km/h、mph、kt，按下应用，返回取消','Wind unit','m/s, km/h, mph, kt. Press to apply, Back to cancel'],
    ['温度','摄氏度 / 华氏度，确认保存，返回取消','Temperature','Celsius / Fahrenheit. Press to save, Back to cancel'],
    ['设备语言','19 种语言，确认只更改 LCD，返回取消','Language','Apply to LCD only. Back cancels'],
    ['PC端表盘创作&MCP','创作工具与 MCP 二维码、联系方式','PC studio & MCP','Editor and MCP QR codes, contact information'],
    ['像素网格 · 16 / 32','按下开关，仅影响 16×16 和 32×32 像素内容','Pixel grid','Toggle grid for 16×16 and 32×32 pixel artwork only'],
    ['关于','查看可用空间和版本 500011，按下自动更新行切换偏好','About','Check remaining MB and version 500011. Press Auto update to toggle'],
    ['设备绑定码','无设备时提示连接条件，返回系统管理原行','Binding code','Needs a connected device. Back to System'],
    ['重置设置和网络','默认取消 → 选择确认 → 恢复偏好并回到首次使用，保留内容','Reset settings and network','Cancel by default. Confirm to restore settings and start setup. Keep content'],
    ['清除内置存储数据','默认取消 → 选择确认 → 移除导入副本与下载表盘，保留偏好，回原行','Clear storage','Confirm to remove imported copies and downloads. Keep settings. Back to row'],
  ],
  nav: [
    ['主页快切','左右键或主旋钮 → 五卡滑动。已安装表盘 → 手办 → 盆栽 → 首款表盘','Quick preview','Arrows or dial → five cards. Installed faces → figure → plant → first face'],
    ['停转','160 ms 应用最后一项，再过 1200 ms 收起。返回不撤销','Pause','Apply after 160 ms idle. Hide 1200 ms later. Back does not undo'],
    ['主旋钮','快切按下只应用，主页再按进入组件、相簿或菜单','Press dial','Press to apply a preview. Press again for components, albums or menu'],
    ['侧面扁旋钮','旋转唤醒并调亮度。短按或 S 原地熄屏 / 唤醒，计时和 RGB 不变','Side dial','Turn to wake and adjust brightness. Press or S to blank or wake, keeping timers and RGB'],
    ['灯光键','短按或 L 在当前类型切下一项，关闭时同时点亮。长按 800 ms 开关 RGB','Light key','Tap or L for the next preset of this type, turning on if off. Hold 800 ms to toggle RGB'],
    ['电源键','整机休眠，电源键或主旋钮唤醒','Power','Sleep the device. Press Power or the main dial to wake'],
    ['手势','正面横滑换项，列表可竖滑。3D 拖动旋转，双指缩放','Gestures','Swipe to browse, drag 3D to orbit, pinch to zoom'],
  ],
  bay: [
    ['表盘快切','空舱、场景和视频 → 左右键或主旋钮 → 从上次表盘滑动预览','Quick preview','Empty, digital or video → arrows or dial → slide from last face'],
    ['前屏内容','内容面板 → 空间舱 → 透明陈列 / 赛博鱼缸 / 浮空生态','Content','Content panel → chamber → clear, aquarium or ecosystem'],
    ['本机视频','开发机有对应素材时可选斗鱼、金鱼、鲨鱼','Local clips','Betta, goldfish and shark when installed on developer machine'],
    ['舱内实物','切换空舱 / 手办 / 盆栽，调大小、朝向、显示时间','Objects','Empty, figurine or plant. Adjust size, angle and time overlay'],
  ],
  tool: [
    ['工具栏','比例尺、语言、手机预览，关闭后回模拟器','Toolbar','Scale, language or mobile preview. Close to return'],
    ['视角 / 调试','复位回正面。恢复默认保留语言和校准','Debug','Reset view to front. Reset settings retains language and calibration'],
  ],
}

export function navigation(t, current, collapsed) {
  const branch = (id, index) => {
    const [,cn,en] = groups.find(([key]) => key === id)
    const links = features.filter((f) => f.group === id)
    const focus = links.includes(current)
    const items = paths[id].map(([a,b,c,d]) => `<li><b>${t(a,c)}</b><span>${t(b,d)}</span></li>`).join('')
    const buttons = links.map((f) =>
      `<button data-action="choose" data-feature="${f.id}" aria-pressed="${f === current}">${t(f.cn[0],f.en[0])} ›</button>`,
    ).join('')
    const tag = index === undefined ? t('独立入口','Separate') : '0' + (index+1) + ' · ' + t('一级菜单','Menu')
    return `<details data-route="${id}" ${collapsed.has(id) ? '' : 'open'} class="${focus ? 'is-current' : ''}">
      <summary><strong>${t(menu[index] || cn,en)}</strong><kbd>${tag}</kbd></summary>
      <ul>${items}<li class="nt-links">${buttons}</li></ul></details>`
  }
  return `<div class="tc-keyMap nt-map">
    <div class="km-tools"><b>${t('功能框架思维导图', 'Navigation map')}</b><button data-nav="all">${t('展开全部','Expand all')}</button><button data-nav="none">${t('全部收起','Collapse all')}</button></div>
    <div class="km-tree nt-start"><div class="km-root">${t('新用户','First use')}<small>${t("首启","Setup")}</small></div><div class="km-branches">${branch('setup')}</div></div>
    <div class="nt-entry">${t('转动快切，按下确认。照片表盘再按进入组件或相簿，返回键打开主菜单。普通表盘再按打开主菜单。', 'Turn to preview, press to apply. Press again for components or albums on photo faces, or the menu on other faces. Back opens the menu on photo faces.')}</div>
    <div class="km-tree nt-device"><div class="km-root">${t('主菜单', 'Main menu')}<small>${t('五项循环', '5 items')}</small></div>
    <div class="km-branches">${['face','photo','light','utility','settings'].map(branch).join('')}</div></div>
    <div class="km-tree nt-extra"><div class="km-root">${t('菜单外', 'Outside')}<small>TimesCube</small></div><div class="km-branches">${['nav','bay','tool'].map(id=>branch(id)).join('')}</div></div>
    </div>`
}
