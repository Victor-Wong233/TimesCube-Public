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
    'setup.app',
    'setup',
    'App 配网与绑定|选择语言 → 模拟 App 配网|观察配对、连接和激活，选择授权绑定，再用暂不绑定重试|成功后进入主页。仅联网不代表已绑定，无真实账号授权|过程中返回取消，重新选择配网方式',
    'App setup|Language → simulated app|Watch pairing, connection and activation. Approve binding, then repeat and defer|Enter home. Connectivity is independent from simulated binding|Back cancels pending work',
  ],
  [
    'setup.wifi',
    'setup',
    '网络异常与重试|选择语言 → 搜索 Wi-Fi|试密码错误、超时、重试与取消，再选开放网络连接|失败说明原因，取消后结果失效，连接成功后按下进主页|逐级退至配网，可跳过',
    'Wi-Fi retries|Language → scan|Test invalid password, timeout, retry and cancel. Connect to an open network|Show cause. Ignore cancelled work. Press on success for home|Back to setup or skip',
  ],
  [
    'face.browse',
    'faces',
    '主页快捷预览|星环主页，未下载表盘|单击左右键或转主旋钮看五卡滑动，再转到手办、盆栽和首款|中心放大，上下各露两张。六款后接手办、盆栽，均叠加时间日期，再回星环|停止转动自动应用，按下进入菜单',
    'Quick preview|Orbit, no downloads|Tap either arrow or turn the dial to slide five cards. Continue through the figure and plant, then wrap|Large centre card with two visible above and two below. Six faces, then figure and plant with time and date, wrap to Orbit|Pause to apply. Press to open menu',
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
    '日期与语言|语言 → 显示屏|切换日语、泰语、德语，查看六款表盘和菜单|日期与设备菜单随显示屏改变。控制界面保持原语言，无裁切|关窗后保留选择',
    'Date and locale|Languages → LCD|Pick Japanese, Thai and German. Check six faces and the menu|Date and menu follow LCD language. Controls stay unchanged. No clipping|Close to retain selection',
  ],
  [
    'face.actions',
    'library',
    '款式与收藏|我的表盘|旋转预览，按下收藏，按分类筛选，再应用。取消最后一个收藏|收藏标记、最近记录与空列表提示可辨，预览不更改原表盘|应用回主页，返回放弃预览',
    'Preview and save|My faces|Turn to preview, favourite, filter, apply. Remove the last favourite|Show saved state, recents and empty results. Preview does not apply|Apply to home or Back to discard',
  ],
  [
    'face.market',
    'market',
    '表盘市场|我的表盘 → 表盘市场|按分类预览，先取消下载，再完成。回列表应用，检查主页快切后试移除|下载款排在摆件前。确认移除后退出快切序列，内置款保留|返回分类，再回我的表盘',
    'Face store|My faces → Store|Pick a category, preview, cancel a download and retry. Apply and check quick preview, then remove|Downloads appear before objects. Removal requires confirmation and updates the sequence|Back to categories, then library',
  ],
  [
    'face.offline',
    'library',
    '市场离线反馈|离线 → 我的表盘|进入表盘市场，选择一款尝试下载|显示联网提示，本地列表不新增，原表盘仍可用|返回主菜单，可到设备设置配网',
    'Offline store|Offline → My faces|Choose a store face to download|Prompt to connect. Installed faces remain available and unchanged|Back to menu, Wi-Fi in Settings',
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
    '选图与展示|相簿管理 → 示例|旋转浏览网格，按下看大图，再按下进入操作，应用到主页|主页显示所选照片，旋转只在该相簿切换|操作 → 大图 → 网格 → 相簿管理。照片主页返回表盘',
    'Choose a photo|Albums → Samples|Turn in the grid, press to preview, press for actions, apply to home|Display chosen photo and cycle inside that album|Back through preview and grid. Photo home returns to clock',
  ],
  [
    'photo.remove',
    'albums',
    '本机照片与移除|相簿管理 → 本机照片|检查空态。试用中在内容面板导入，进大图操作，先取消再确认移除|移除默认取消，只影响本次导入，示例和磁盘原件不受影响|确认后检查网格与空态',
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
    'utility.authorization',
    'calendarBound',
    '授权与解除|联网并绑定 App → 日历设置|选 Google 或 Microsoft，先取消再授权，查看示例日程，再解除|仅演示授权，不访问真实账号。取消不改变来源，离线时检查缓存|退回月历，再回实用工具',
    'Calendar access|Connected and bound → Calendar settings|Pick Google or Microsoft, cancel then authorise. Inspect a demo event and unlink|Simulation only. No real accounts. Cancel keeps source. Check cache offline|Back to month, then tools',
  ],
  [
    'settings.night',
    'night',
    '夜间模式|设备设置 → 夜间模式|开启后设置跨午夜时段和亮度，再关闭|关闭隐藏关联项，开启可调起止时间和亮度，检查生效边界|返回设备设置原行',
    'Night mode|Settings → Night mode|Enable, set overnight hours and brightness, then disable|Dependent controls hidden when off. Check hour boundaries|Back to settings row',
  ],
  [
    'settings.temperature',
    'temperature',
    '色温滑条|设备设置 → 色温|旋转从较冷逐级调至较暖，返回后重进，再调节并按下|滑条与浅色区域同步预览。返回恢复旧值，确认后保留新值|回到设备设置的色温行',
    'Temperature slider|Settings → Temperature|Turn from cooler to warmer, go back, reopen, adjust and press|Slider and pale areas preview together. Back restores the old value, press to keep the new one|Return to Temperature in Settings',
  ],
  [
    'settings.slideshow',
    'slideshow',
    '照片播放|设备设置 → 照片播放|设置显示方式、轮播间隔和叠加时钟，再从相簿管理核对|两处共用同一组照片偏好，不切换当前主页|返回照片播放，再返回设备设置',
    'Photo playback|Settings → Photos|Set fit, interval and overlay. Verify in Albums|Shared photo settings, unchanged home|Back to playback then settings',
  ],
  [
    'settings.wifi',
    'wifi',
    'Wi-Fi 与绑定|设备设置 → Wi-Fi|取消连接再重试，检查未联网提示、授权绑定、解绑确认及断开|仅模拟。取消保留原连接或绑定，断网不等于解绑|退出配网，回到 Wi-Fi 行',
    'Wi-Fi and binding|Settings → Wi-Fi|Cancel then reconnect. Test offline prompt, bind, confirm unbind and disconnect|Simulation only. Cancel keeps connection or binding. Disconnect does not unbind|Back to Wi-Fi row',
  ],
  [
    'settings.date',
    'dateTime',
    '日期与时间|设备设置 → 日期与时间|切换 24 小时制、日期格式和时区，关闭自动后编辑日期时间|仅手动时显示编辑入口，核对本地与 UTC 偏移跨日|返回取消时区，按下应用，再恢复自动',
    'Date and time|Settings → Date and time|Toggle 24-hour time and date order. Try a UTC offset and manual time|Editors only in manual mode. Check dates across time zones|Back cancels time zone. Press to apply. Restore automatic time',
  ],
  [
    'tool.lang',
    'lcd',
    '双语言与重访|语言 → 模拟器 / 显示屏|首访检查双简中。设界面英文，在设备设置切显示语言，先取消再确认并刷新|两套选择分开保存，列表同序。取消保留原语言|语言面板可独立切回',
    'Independent languages|Language → UI and LCD|Check both start in Simplified Chinese. Set UI to English. Cancel then confirm an LCD choice and reload|Independent saved choices. Back cancels, order stays fixed|Set each language back separately',
  ],
  [
    'settings.specs',
    'specs',
    '设备规格|设备设置 → 设备规格|核对产品名称、面板参数、分辨率和存储容量|7 英寸 IPS，600 × 1024，存储空间 4 Gb，未将容量当作运行内存|返回设备设置',
    'Device info|Settings → Device info|Verify model, panel, resolution and storage|7-inch IPS, 600 × 1024 and 4 Gb of storage. RAM unspecified|Back to Settings',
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
    '偏好与重置|正常模式 → 空间舱|修改摆件、两组灯和语言，刷新后恢复默认设置|导入仅在当前页，重置保留语言、配网、标尺和走查记录|回星环与默认灯值',
    'Preferences and reset|Normal mode → Chamber|Change prop, lights and language. Reload and reset|Imports are temporary. Reset keeps language, network, calibration and reviews|Return to Orbit and default lighting',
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

// Keep metadata generation independent from the live clock and simulated services.
export function startView({ start }) {
  if (['chamber', 'reef', 'base', 'sundial', 'photos'].includes(start)) return 'orbit'
  if (['faces', 'language', 'phone'].includes(start)) return 'whole'
  return 'screen'
}
