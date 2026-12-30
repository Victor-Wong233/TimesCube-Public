export const version = '0.2.0'
export const groups = [
  ['setup', '首次使用', 'First use'],
  ['face', '我的表盘', 'My faces'],
  ['photo', '相簿管理', 'Albums'],
  ['light', '灯光控制', 'Lighting'],
  ['utility', '实用工具', 'Utilities'],
  ['settings', '设备设置', 'Settings'],
  ['nav', '导航与电源', 'Navigation & power'],
  ['bay', '模拟器 · 空间舱', 'Simulator chamber'],
  ['tool', '显示与联调', 'Display & review'],
]
// Each row carries a stable ID, live starting point, then matching CN and EN review steps.
// The workbench, isolated sketches, evidence ledger and printable index all read these rows.
const rows = [
  [
    'setup.language',
    'setup',
    '首启与语言|新用户首次打开|转动主旋钮浏览语言，确认简体中文，从配网页按返回|19 种语言，默认简体中文。确认后进入配网，返回保留选择|首屏返回不会跳过引导',
    'First boot|New user|Browse languages, choose Simplified Chinese and go back from setup|19 languages, default Simplified Chinese. Selection retained on return|Back cannot bypass setup',
  ],
  [
    'setup.skip',
    'setup',
    '离线进入主页|选择语言 → 配网|选择跳过，按下进入菜单，转五格后返回|星环主页，菜单定位我的表盘。五项循环，顶部无品牌标题|返回星环，设备设置可重新配网',
    'Offline start|Language → setup|Skip, press the dial, turn five steps and go back|Orbit home → My faces. Five cards wrap without a brand heading|Back to Orbit. Reconnect in Settings',
  ],
  [
    'setup.wifi',
    'setup',
    '搜索 Wi-Fi|选择语言 → Wi-Fi|添加新的 Wi-Fi 网络，搜索后返回并跳过|核对搜索列表和信号，离线时可以跳过|退至 Wi-Fi，跳过进主页',
    'Find Wi-Fi|Language → Wi-Fi|Add network, search, go back, then skip|Check network list and signal. Offline setup can be skipped|Return to Wi-Fi, skip to home',
  ],
  [
    'face.browse',
    'faces',
    '主页快捷预览|星环主页，未下载表盘|单击左右键或转主旋钮看五卡滑动，再转到手办、盆栽和首款|中心放大，上下各露两张。七款照片表盘、六款普通表盘后接手办、盆栽，均叠加时间日期，再回方寸时光|快切按下只应用，回到主页再按进入组件、相簿或菜单',
    'Quick preview|Orbit, no downloads|Tap either arrow or turn the dial to slide five cards. Continue through the figure and plant, then wrap|Large centre card with two visible above and two below. Six photo faces, six standard faces, then figure and plant with time and date, wrap to Square Time|Pause to apply. Press for the photo album or menu',
  ],
  [
    'face.contrast',
    'sundial',
    '明暗与遮挡|日晷与小手办|切空舱、手办，再改深潜，调整屏幕光亮度|白底能辨认后壁与摆件，深色指针和背景遮光更多|切屏幕看原始画面',
    'Light and dark|Sundial with a figurine|Compare empty, figurine and Depth. Vary screen brightness|White reveals the back wall. Dark hands and backgrounds block more light|Screen shows original pixels',
  ],
  [
    'face.locale',
    'faces',
    '日期与语言|语言 → 显示屏|切换日语、泰语、德语，查看十款表盘和菜单|日期与设备菜单随显示屏改变。控制界面保持原语言，无裁切|关窗后保留选择',
    'Date and locale|Languages → LCD|Pick Japanese, Thai and German. Check ten faces and the menu|Date and menu follow LCD language. Controls stay unchanged. No clipping|Close to retain selection',
  ],
  [
    'face.actions',
    'library',
    '款式与收藏|我的表盘|旋转预览，按下收藏，按分类筛选，再应用。取消最后一个收藏|收藏标记、最近记录与空列表提示可辨，预览不更改原表盘|应用回主页，返回放弃预览',
    'Preview and save|My faces|Turn to preview, favourite, filter, apply. Remove the last favourite|Show saved state, recents and empty results. Preview does not apply|Apply to home or Back to discard',
  ],
  [
    'face.tabs',
    'library',
    '表盘分类|我的表盘 → 顶部分类|从左至右点按最近使用、收藏、全部，再用主旋钮检查空收藏|顶部三等分，焦点与实际列表一致|按下恢复原位置，返回主菜单',
    'Face filters|My faces → tabs|Tap Recent, Favourites and All, then try the dial with no favourites|Three equal tabs match the list|Press to restore position. Back to menu',
  ],
  [
    'face.photo',
    'library',
    '照片表盘|我的表盘 → 光影时钟|应用后按旋钮，试用整本和单张；快切至海岸假日，按下应用再按选择三个组件|预览不改图，各自保留选择，显示比例正确|返回表盘，再返回主菜单',
    'Photo faces|My faces → Light & Shadow|Apply and press for album or single photo. Quick switch and press for each widget|Preview preserves selection. Verify independent photos and proportions|Back to face then menu',
  ],
  [
    'face.offline',
    'library',
    '离线表盘|离线 → 我的表盘|收藏一款内置表盘，切到收藏后应用|离线可使用本地资源，不依赖账号|回到主页',
    'Local faces|Offline → My faces|Favourite a built-in face and apply from favourites|Local resources work without an account|Back home',
  ],
  [
    'photo.import',
    'photos',
    '导入与移除|照片 → 导入照片|多选横竖图片，混入损坏文件，逐张移除|有效照片可切换，无效文件提示。移除最后一张回示例，刷新清空导入|返回表盘',
    'Import and remove|Photos → Import|Mix portrait, landscape and broken files, then remove one by one|Valid files remain usable. Errors are reported. Last removal returns to samples. Reload clears imports|Back returns to clock',
  ],
  [
    'photo.crop',
    'photos',
    '构图与叠字|照片 → 示例|对横图切换填满和完整显示，开启叠加时钟|填满等比居中裁切，完整模式留边，时钟位于下方|关闭叠字可看原照片',
    'Fit and overlay|Photos → Samples|Switch Fill and Fit on a landscape image, enable clock|Fill crops centrally. Fit adds margins. Clock appears near the bottom|Turn clock off for original photo',
  ],
  [
    'photo.loop',
    'photos',
    '轮播与中断|照片 → 自动轮播|选五秒，打开菜单等待六秒，退出再等五秒|菜单和息屏期间不换图。返回重新计时，仅在当前图库循环|关闭轮播停在当前图',
    'Playback and pause|Photos → Slideshow|Pick 5 s, enter menu for 6 s, exit and wait 5 s|No advance in menu or sleep. Restart timer on return, wrap in the same album|Off keeps the current image',
  ],
  [
    'photo.gallery',
    'albums',
    '选图与展示|相簿管理 → 设备相册|旋转浏览网格，按下选操作，查看后返回，选择从当前照片播放|主页显示所选照片，旋转只在该相簿切换|大图 → 网格 → 相簿管理。照片主页返回表盘',
    'Choose a photo|Albums → Device album|Turn in the grid, press for actions, preview then play|Display chosen photo and cycle inside that album|Back through preview and grid. Photo home returns to clock',
  ],
  [
    'photo.remove',
    'albums',
    '本机照片与移除|相簿管理 → 本机照片|检查空态。试用中在内容面板导入，进入照片操作，先取消再确认移除|移除默认取消，只影响本次导入，示例和磁盘原件不受影响|确认后检查网格与空态',
    'Local removal|Albums → Local|Check empty state. Use Content to import, open photo actions. Cancel then remove|Cancel by default. Only session photos change, never original files or samples|Check grid and empty state',
  ],
  [
    'light.split',
    'screenBrightness',
    '屏幕光亮度|灯光控制 → 屏幕光 → 亮度|旋转到上限，反向一格后返回。再进入调低一格并按下|每格 5 个百分点，统一调光，实时生效。两种退出均保留，底座不变|回亮度行，再退至主菜单',
    'Screen brightness|Lighting → Screen → Brightness|Turn to maximum, reverse once and go back. Reopen, dim one step and press|Unified live 5-point steps. Both exits retain the level. RGB is unchanged|Return to the same row, then main menu',
  ],
  [
    'light.menu',
    'screenColor',
    '屏幕光颜色|灯光控制 → 屏幕光 → 颜色|旋转浏览七色，返回后重进，再选一种颜色并确认|返回保留旧色，按下才应用。屏幕亮度和底座不变|回颜色行，再退至主菜单',
    'Screen colour|Lighting → Screen → Colour|Browse seven colours and go back. Reopen, choose a colour and press|Back keeps the old colour. Only confirmation applies. Brightness and RGB are unchanged|Back to Colour, then main menu',
  ],
  [
    'light.rgb',
    'base',
    '底座开关与反光|灯光控制 → 底座 RGB 氛围灯 → 开关|底部检查四区，复位看正面。按下关闭，再按开启|焦点留在开关行。四区联动，正面有桌面反光，底视图无桌面光斑，关灯无残光|退至主菜单，复位视角',
    'Base and reflection|Lighting → Base RGB → Switch|Check four zones from below, reset to front and toggle twice|Keep focus. All zones respond together. Desk reflection is visible from the front, hidden below and absent when off|Back to menu. Reset camera',
  ],
  [
    'light.zones',
    'baseMode',
    '灯光选择|灯光控制 → 底座 RGB 氛围灯 → 灯光选择|切换静态灯光与动态灯效，先返回再确认。分别设定一种，来回切换|返回不改类型。确认后四区一起切换，两类各自记住上次选择|回灯光选择行，核对下一行名称',
    'Lighting type|Lighting → Base RGB → Lighting type|Switch static and dynamic. Cancel, then confirm. Set one option per type and switch back|Back keeps the type. Press changes all four zones together. Each type recalls its own choice|Check the next row after returning',
  ],
  [
    'light.effect',
    'baseEffect',
    '静态灯光与动态灯效|灯光控制 → 底座 RGB 氛围灯 → 当前类型|试选后返回，重进确认。分别浏览 8 种静态灯光和 8 种动态灯效|返回保留原选择，确认后四区联动，屏幕光保持不变|回当前类型原行，重进核对选中项',
    'Static and dynamic|Lighting → Base RGB → Current type|Choose, cancel, reopen and confirm. Browse eight static and eight dynamic presets|Back keeps the previous selection. Press applies across all four zones and leaves screen lighting unchanged|Reopen the same row to verify selection',
  ],
  [
    'light.level',
    'baseBrightness',
    '底座亮度|灯光控制 → 底座 RGB 氛围灯 → 亮度|逐格调低，按下。重进调高后返回|四区亮度实时联动，每格 5 个百分点。屏幕亮度和所选灯效不变|按下或返回均保留，回底座亮度行',
    'Base brightness|Lighting → Base RGB → Brightness|Dim in steps and press. Reopen, increase and go back|All four zones change together in live 5-point steps. Screen brightness and the current effect stay fixed|Press or Back keeps the level and restores focus',
  ],
  [
    'light.dimmer',
    'faces',
    '侧面扁旋钮|星环主页 → 实用工具 → 秒表|启动秒表。短按侧旋钮熄屏，等 3 秒后再按。用 S 熄屏后试转动或按 [ / ]|原页唤醒，计时连续，RGB 不变。转动可唤醒并调屏幕亮度，每格 5 个百分点|暂停并归零，逐级回主页',
    'Side dial|Home → Utilities → Stopwatch|Start, press the side dial to blank, wait 3 s and press again. Blank with S and turn or use [ / ]|Wake on the same stopwatch with elapsed time intact. RGB stays unchanged. Turning wakes and adjusts screen brightness in 5-point steps|Pause, reset and return home',
  ],
  [
    'light.keys',
    'faces',
    '灯光键短按与长按|星环主页 → 底座 RGB 开启|短按灯光键，长按 800 ms 关灯并松手，短按点亮，再用 L 长按两次|短按在当前类型循环，关闭时点亮并切下一项。长按只开关，松手不换效果，屏幕不变|恢复原灯效，核对仍在主页',
    'Light key|Home with base RGB on|Tap the key. Hold 800 ms to switch off and release. Tap once, then hold L twice|Tap advances within the current type, turning RGB on if off. Hold only toggles RGB. No extra action on release. Screen is unchanged|Restore the original effect on home',
  ],
  [
    'utility.pomodoro',
    'pomodoro',
    '番茄钟|实用工具 → 番茄钟|设置专注时长、休息和轮次。开始、暂停、继续，提前返回|暂停时计时静止，阶段切换有画面反馈，提前结束不在后台继续|提前结束后再按返回，回到工具原行',
    'Pomodoro|Utilities → Pomodoro|Set work, breaks and repeats. Start, pause, resume and leave early|Pause freezes time, transitions have visual feedback. Early exit stops plan|Back again after ending to leave',
  ],
  [
    'utility.stopwatch',
    'stopwatch',
    '秒表|实用工具 → 秒表|开始、分段计次，返回再进入，暂停查看记录，归零|离页继续运行，暂停读数固定，归零清除计次|返回工具列表',
    'Stopwatch|Utilities → Stopwatch|Start, record laps, leave and reopen. Pause to review laps. Reset|Runs off-page. Pause freezes time. Reset clears laps|Back to tools',
  ],
  [
    'utility.countdown',
    'countdown',
    '倒计时|实用工具 → 倒计时|调整为 1 分钟，开始、暂停、继续，退出等待结束|剩余时间正确，到期有视觉提示，无声音。归零可以重新计时|返回工具，运行中离页继续',
    'Countdown|Utilities → Countdown|Set 1 minute. Start, pause, resume and leave until completion|Visual, silent completion. Reset to start again|Back to tools. Runs off-page',
  ],
  [
    'utility.scoreboard',
    'scoreboard',
    '计分板|实用工具 → 计分板|切换双方，按下进入编辑，旋转加减分，先取消再确认重置|只改变所选一侧，0–999 分。确认重置后双方清零|按下或返回结束编辑，再返回工具',
    'Scoreboard|Utilities → Scoreboard|Choose side, press to edit, turn to score. Cancel then confirm reset|Only selected side changes within 0–999. Reset clears both|Press or Back leaves edit. Back to tools',
  ],
  [
    'utility.calendar',
    'calendar',
    '日期与日程|实用工具 → 日历|转动跨月，按下查看日程，切换月份并回今天|高亮随选择移动，无日程有空态，回今天定位正确|日程 → 月历 → 实用工具',
    'Calendar|Utilities → Calendar|Turn across a month boundary, open agenda, change month and return to today|Selection tracks focus, empty dates show feedback, today highlighted|Agenda → month → tools',
  ],
  [
    'utility.sources',
    'calendar',
    '日历来源|实用工具 → 日历 → 日历设置|选择 Google 或 Microsoft，按返回后再选本地日历|外部服务未接入时说明连接条件，日期和本地日历保留|退至原来源行，再回日程或月历',
    'Calendar sources|Calendar → Calendars|Select Google or Microsoft, then return to the local calendar|Show disconnected state. Preserve the selected day and local calendar|Return to source, agenda or month',
  ],
  [
    'settings.night',
    'night',
    '夜间模式|设备设置 → 夜间模式|开启后设置跨午夜时段和亮度，再关闭|关闭隐藏关联项，开启可调起止时间和亮度，检查生效边界|返回设备设置原行',
    'Night mode|Settings → Night mode|Enable, set overnight hours and brightness, then disable|Dependent controls hidden when off. Check hour boundaries|Back to settings row',
  ],
  [
    'settings.brightness',
    'screenBrightness',
    '屏幕亮度|设备设置 → 屏幕亮度|调整亮度，核对侧旋钮与灯光控制|上下光源统一调节，每格 5%，底座 RGB 独立|按下或返回保留，回到原行',
    'Screen brightness|Settings → Screen brightness|Change level and compare side dial and Lighting|Both emitters change in 5-point steps. RGB is independent|Press or go back to keep',
  ],
  [
    'settings.slideshow',
    'slideshow',
    '幻灯片设置|设备设置 → 幻灯片设置|调速度和相框背景，切换排序与倒转，开关标题、时钟、天气和温度|随机时禁用倒转，返回照片核对效果|返回幻灯片设置，再返回设备设置',
    'Slideshow settings|Settings → Slideshow|Change speed, frame, order, reverse, title, clock and weather|Shuffle disables reverse. Verify on photos|Back to playback then settings',
  ],
  [
    'settings.wifi',
    'wifi',
    'Wi-Fi|设备设置 → Wi-Fi|添加新的 Wi-Fi 网络，搜索并检查开放与加密网络|核对调试区 App 已配网与搜索列表两种场景|返回 Wi-Fi，再退到设置原行',
    'Wi-Fi|Settings → Wi-Fi|Add network, search and inspect open and secured networks|Check provisioned and network search scenarios|Back to Wi-Fi, then Settings',
  ],
  [
    'settings.date',
    'dateTime',
    '日期格式|设备设置 → 日期格式|切换 24 小时制，选择日期格式|仅两项，提供 9 种格式。上级行与选中项显示相同格式|返回取消，按下应用',
    'Date format|Settings → Date format|Toggle 24-hour time and select a date format|Two rows only. Summary matches the selected format|Back cancels, press to apply',
  ],
  [
    'tool.lang',
    'lcd',
    '双语言与重访|语言 → 模拟器 / 显示屏|首访检查双简中。设界面英文，在设备设置切设备语言，先取消再确认并刷新|两套选择分开保存，列表同序。取消保留原语言|语言面板可独立切回',
    'Independent languages|Language → UI and LCD|Check both start in Simplified Chinese. Set UI to English. Cancel then confirm an LCD choice and reload|Independent saved choices. Back cancels, order stays fixed|Set each language back separately',
  ],
  [
    'settings.wind',
    'windUnit',
    '风速单位|偏好 → 风速单位|在弹窗内选择 m/s、km/h、mph 或 kt，按下确认|当前值有勾选标记，返回不提交预选|回到风速单位',
    'Wind unit|Preferences → Wind unit|Choose m/s, km/h, mph or kt|Check saved choice. Back discards pending choice|Back to wind unit',
  ],
  [
    'settings.tempUnit',
    'tempUnit',
    '温度|偏好 → 温度|在弹窗内选择摄氏度或华氏度|确认保存单位，不改变屏幕色彩|回到温度',
    'Temperature|Preferences → Temperature|Choose Celsius or Fahrenheit|Save unit without changing display colour|Back to temperature',
  ],
  [
    'settings.pc',
    'pcStudio',
    'PC端表盘创作&MCP|偏好 → PC端表盘创作&MCP|核对创作工具与 MCP 两个二维码|扫码链接与官方项目一致，显示联系信息|返回偏好原行',
    'PC studio & MCP|Preferences → PC studio|Inspect both QR codes|Check tool and MCP links and contact details|Back to preference row',
  ],
  [
    'settings.grid',
    'pixelGrid',
    '像素网格|偏好 → 像素网格|默认开启。按下切换后查看 16×16、32×32 及普通照片|只为两种方形像素图叠加网格，不影响菜单与普通图片|留在开关行，返回主菜单',
    'Pixel grid|Preferences → Grid|On by default. Toggle and view 16×16, 32×32 and standard photos|Only square 16 and 32 pixel images use the grid|Stay on switch, Back to menu',
  ],
  [
    'settings.about',
    'about',
    '关于|设备设置 → 系统管理 → 关于|检查可用空间和单个版本号，按下切换自动更新|500 MB 减去导入文件字节数，最低 0 MB。版本 500011。开关保存更新偏好|返回关于原行',
    'About|Settings → System → About|Check free space and version. Toggle auto update|500 MB less imported bytes, clamped to zero. Version 500011. Save update preference|Back to About row',
  ],
  [
    'settings.code',
    'bindingCode',
    '设备绑定码|系统管理 → 设备绑定码|查看设备连接状态|无设备时提示先连接设备，不生成数字或二维码|回到设备绑定码',
    'Binding code|System → Binding code|Check connection|No device, no generated numbers or QR code|Back to code row',
  ],
  [
    'settings.reset',
    'resetSettings',
    '重置设置和网络|系统管理 → 重置设置和网络|先返回，再进入确认，核对首次使用|默认取消。确认恢复设备偏好，保留内容，重新选择语言|取消回原行，确认进入首启',
    'Reset settings and network|System → Reset|Cancel first, then confirm and check first use|Cancel by default. Reset preferences and keep content|Cancel to row, confirm to first use',
  ],
  [
    'settings.clear',
    'clearStorage',
    '清除内置存储数据|系统管理 → 清除内置存储数据|先取消，后确认清除，检查可用空间|仅移除导入副本与下载表盘，保留内置内容、偏好和电脑原文件|回到清除原行',
    'Clear storage|System → Clear storage|Cancel, then confirm and check free space|Remove imported copies and downloaded faces only. Keep preferences and original files|Back to clear row',
  ],
  [
    'nav.menu',
    'menu',
    '菜单与返回|任一展示页按主旋钮|转五格，经灯光控制进入屏幕光亮度，再按三次返回|焦点卡片居中，重叠处选前卡。逐层退至亮度行、主菜单和原展示|旋钮打开菜单，返回收起',
    'Menu stack|Press the dial on any display|Cycle five, open Lighting → Screen brightness and go back three times|Front card wins overlaps. Restore focus, then previous display|Press to enter, Back to close',
  ],
  [
    'nav.dial',
    'faces',
    '主旋钮步进|星环主页|快速向右两格再退一格。停稳后再转，立即按下或熄屏|停转 160 ms 应用深潜，再过 1200 ms 收起。按下进菜单或熄屏均丢弃待选项|返回保留已应用的深潜',
    'Dial steps|Orbit home|Turn two steps forward and one back quickly. Once settled, turn then immediately press or blank the screen|After 160 ms apply Depth. Hide cards 1200 ms later. Opening the menu or blanking drops pending changes|Back keeps the applied face',
  ],
  [
    'nav.power',
    'photos',
    '整机休眠与唤醒|照片展示|按 P，转动、调灯，再按主旋钮唤醒|整机休眠期间忽略旋转和调灯，唤醒恢复原照片与灯光|返回进入表盘',
    'Sleep and wake|Photo display|Press P, turn and dim, then press dial|While asleep settings stay fixed. Wake restores photo and lighting|Back returns to clock',
  ],
  [
    'nav.touch',
    'faces',
    '触摸与旋转|正面视图|横滑预览，改到 3D 整机单指拖动机身，再双指缩放|正面可见五卡，3D 拖动机身只转视角。双指结束无误点|弯箭头复位视角',
    'Touch and orbit|Front view|Swipe on the front, then drag the 3D shell and pinch|Swipe shows five cards. Dragging the shell only orbits. No tap after pinch|Use the reset arrow',
  ],
  [
    'bay.prop',
    'chamber',
    '实物与透明前屏|空间舱 → 透明陈列|内容面板选手办或盆栽，再调大小和朝向。试空舱，关闭时钟|空舱禁用实物调节。实物位于显示层之后，关闭时钟后导出透明图|选回手办并开启时间',
    'Objects and clear LCD|Chamber → Clear|Choose a figure or plant in Content. Adjust size and angle. Try Empty and hide clock|Empty disables object controls. Objects stay behind LCD. Export is transparent without the clock|Restore figure and time',
  ],
  [
    'bay.digital',
    'reef',
    '数字场景|空间舱 → 赛博鱼缸|暂停、继续，再在内容面板选择浮空生态|动画停止和恢复，摆件姿态不受影响。暂停后时钟仍计时|选择透明陈列退出',
    'Digital scenes|Chamber → Aquarium|Pause and resume, then pick Ecosystem in Content|Motion stops and resumes. Prop pose stays fixed. Clock continues when paused|Return to clear display',
  ],
  [
    'bay.clips',
    'chamber',
    '本地视频|有三个代理视频的开发服务|分别播放斗鱼、金鱼、鲨鱼，开关模拟透显|画面 600 × 1024，无声。代理不全或手机静态包中隐藏入口|选透明陈列，重新勾选显示时间',
    'Local clips|Dev server with all proxies|Play betta, goldfish and shark. Toggle transmission|Silent 600 × 1024. Entries hidden without all files or on phone builds|Choose Clear and turn clock back on',
  ],
  [
    'tool.scale',
    'scale',
    '实物标尺|比例尺 → 校准|实体尺对准基准线，应用原大，换屏后再测|核对两边毫米数及裁切提示，原大允许平移。记录尺读数与误差|选择适应窗口',
    'Physical ruler|Ruler → Calibration|Match the reference to a real ruler. Apply actual size, then retest on another screen|Measure both axes, check crop and pan. Record measurements and errors|Select Fit',
  ],
  [
    'tool.pixel',
    'screen',
    '像素与导出|屏幕 → 比例尺|切换像素倍率、图纸比例和测试图，导出 PNG|图区可变宽，圆形按方案变化。导出始终为 600 × 1024，不混入标尺及外壳|关闭测试图，恢复适应',
    'Pixels and export|Screen → Ruler|Try integer ratios, drawing aspect, test pattern and export|Width and circle follow the reference. PNG stays 600 × 1024 with no overlays or shell|Hide chart and fit',
  ],
  [
    'tool.mobile',
    'phone',
    '手机同网预览|电脑 → 手机预览|启动服务，手机扫码，旋转、缩放并刷新页面|手机有模型与菜单，原件与本机视频不可见。新浏览器不能复用旧码|在电脑停止本次预览',
    'Phone over LAN|Desktop → Phone preview|Start, scan, orbit, pinch and reload on phone|Model and menu available. No originals or local clips. New browsers cannot reuse the code|Stop this session on desktop',
  ],
  [
    'tool.camera',
    'chamber',
    '整机与回退|3D 整机 → 视角|核对六面和五个特写，再模拟模型加载失败|正常时正面同源。失败时转平面预览，能用表盘和照片|复位或重载模型',
    'Camera and fallback|3D → View|Check six views and five details, then block the GLB|Front shares the model. A failed load uses flat preview with clock and photos|Reset view or reload',
  ],
  [
    'tool.memory',
    'chamber',
    '偏好与重置|正常模式 → 空间舱|修改摆件、两组灯和语言，刷新后恢复默认设置|导入仅在当前页，重置保留语言、标尺和走查记录|回星环与默认灯值',
    'Preferences and reset|Normal mode → Chamber|Change prop, lights and language. Reload and reset|Imports are temporary. Reset keeps language, calibration and reviews|Return to Orbit and default lighting',
  ],
]
const physical = ['tool.scale', 'tool.mobile']
export const features = rows.map(([id, start, cn, en]) => ({
  id,
  start,
  group: id === 'tool.lang' ? 'settings' : id.split('.')[0],
  cn: cn.split('|'),
  en: en.split('|'),
  scope: physical.includes(id)
    ? 'physical'
    : id.startsWith('tool.') || id.startsWith('bay.') || id === 'face.locale'
      ? 'studio'
      : 'device',
}))

// Keep metadata generation independent from the live clock and remote services.
export function startView({ start }) {
  if (['chamber', 'reef', 'base', 'sundial', 'photos'].includes(start)) return 'orbit'
  if (['faces', 'language', 'phone'].includes(start)) return 'whole'
  return 'screen'
}
