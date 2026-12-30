export const controlRules = [
  [
    '主旋钮 · 旋转',
    'Turn dial',
    '← → ↑ ↓',
    '主页左右键或主旋钮滑动五卡，空舱、数字场景和视频从上次表盘起步。停转 160 ms 应用最后一项。照片按相簿切换，列表移动焦点，亮度每格 ±5%。每圈 20 格，每格 18° 或 15 CSS px。',
    'Arrows or dial slide five cards. Empty, digital and video scenes start from the last face. Pause 160 ms to apply the last item. Browse album photos or list rows. Brightness steps by 5 points. 20 steps per turn, 18° or 15 CSS px each.',
  ],
  [
    '主旋钮 · 按压',
    'Press dial',
    'Enter',
    '确认语言和 Wi-Fi 选择。普通主页按下打开菜单。快切中按下只应用目标。照片表盘再次按下进入组件或相簿。列表按下进入或应用，保留已调亮度。底座开关行直接切换。',
    'Confirm setup. Press for menu. Press to apply a preview. Press again for components or albums. Enter an item or apply a choice. Keep brightness. Toggle RGB directly on its switch row.',
  ],
  [
    '返回键',
    'Back',
    'Esc / ⌫',
    '逐层返回，主页快切不撤销。保留亮度，取消未确认的颜色、灯光类型、效果和单位。确认框默认取消。照片回表盘，照片表盘返回主菜单，番茄钟离页结束。Esc 优先关弹窗。',
    'Go up one level. Back does not undo a quick switch. Keep brightness and discard pending colour, type, effect or unit. Dialogs default to Cancel. Photos return to clock. Exit ends Pomodoro. Esc closes dialogs first.',
  ],
  [
    '电源键',
    'Power',
    'P',
    '切换整机休眠和唤醒。休眠收起菜单并暂停轮播，忽略旋转和调灯。按电源或主旋钮唤醒。',
    'Sleep or wake the whole device. Sleep closes menus, pauses slides and ignores turns and lighting input. Press Power or the main dial to wake.',
  ],
  [
    '侧面扁旋钮',
    'Side dial',
    '[ / ] · S',
    '转动或按 [ / ] 唤醒并统一调节屏幕光亮度，每格 5 个百分点。短按或按 S 熄屏或唤醒。丢弃未应用的快切目标，保留页面、计时和 RGB。',
    'Turn or use [ / ] to wake and adjust screen brightness in 5-point steps. Press or use S to blank or wake. Drop any pending preview. Keep the page, timers and RGB.',
  ],
  [
    '灯光键',
    'Light key',
    'L',
    '短按在当前类型中循环，底座关闭时点亮并切下一项。长按满 800 ms 仅切换 RGB 开关，保留原效果。屏幕光不变。',
    'Tap for the next preset within the current type, turning RGB on if off. Hold for 800 ms to toggle RGB once and keep the preset. Screen lighting stays unchanged.',
  ],
  [
    '前屏与手势',
    'Screen gestures',
    '↔',
    '轻点展示页打开菜单。正面与屏幕横滑超过 32 px 切换。列表也可竖滑，放大后拖动平移。3D 单指转机身，双指缩放。',
    'Tap to open menu. Swipe over 32 px on Front or Screen. Lists also swipe vertically. Drag an enlarged screen to pan. In 3D drag to orbit and pinch to zoom.',
  ],
]
export const standardGroups = [
  [
    '显示基准',
    'Display baseline',
    [
      [
        '600 × 1024',
        '竖屏原生画布。照片、时钟、菜单和 PNG 共用坐标，外壳与校准层不进入导出。',
        'Portrait canvas. Photos, time, menu and PNG share coordinates. No shell or ruler in exports.',
      ],
      [
        '7″ IPS',
        '按 177.8 mm 对角线和方形像素推算约 89.89 × 153.41 mm。图纸有效区暂读 85.920 × 154.214 mm，需确认版本。',
        'Square pixels at a 177.8 mm diagonal give about 89.89 × 153.41 mm. Provisional drawing area is 85.920 × 154.214 mm. Confirm revision.',
      ],
      [
        '1× / 2× / 3× / 4×',
        '像素倍率按设备像素计算。原大按实体尺校准，换屏、变更浏览器缩放或系统缩放后重新量。',
        'Integer scales use device pixels. Match a physical ruler for actual size. Remeasure after monitor, browser or OS zoom changes.',
      ],
      [
        '±0.5 mm',
        '建议复核门槛，每轴单独记录。先测基准线，再测有效区。溢出时平移分段观察，不把适应窗口当原大。',
        'Suggested tolerance per axis. Check the guide first, then measure both axes. Pan if cropped. Fit is not actual size.',
      ],
    ],
  ],
  [
    '排版与色彩',
    'Layout and colour',
    [
      [
        'X 300 · Y 512',
        '主页快切的中心预览放大，上下各露出两张。停转 160 ms 后应用最后一项，再保留预览 1200 ms。',
        'Quick preview enlarges the middle card, with two visible above and below. Apply the last target after 160 ms idle and keep cards visible for another 1200 ms.',
      ],
      [
        'X 300 · Y 528',
        '主菜单五项循环，顶部无品牌标题。焦点卡片 450 × 150 px，中心 (300, 528)。上下各两项，重叠处命中最前卡片。',
        'Five menu items wrap without a brand heading. The 450 × 150 px card centred at (300, 528) has two neighbours on each side. Taps hit the frontmost card.',
      ],
      [
        '27 / 15 px',
        '主菜单与底部提示的基准字号。卡片逐层缩小 10%。检查德语、俄语、泰语与中日韩字形。',
        'Menu and hint sizes. Each layer scales by 0.9. Check German, Russian, Thai and CJK. Allow breathing room for time and photos.',
      ],
      [
        '#FF863C',
        '模拟器橙色标识操作。LCD 焦点居中，采用暖色渐变、彩色图标和 160 ms 过渡。色彩不单独承担状态表达。',
        'Orange denotes actions. LCD focus uses position, warm fill, a colour icon and a 160 ms transition. Colour alone should not convey state.',
      ],
      [
        'LCD / RGB',
        '灯光控制分为屏幕光和底座 RGB 氛围灯两组。亮度实时生效，底座四区联动。设备设置与侧旋钮共用屏幕光亮度。',
        'Lighting has Screen and Base RGB groups. Brightness updates live. All base zones work together. Settings and the side dial share the same screen brightness.',
      ],
      [
        '8 + 8',
        '静态灯光有原版青紫、琥珀、暖白、冷白、薄荷、冰蓝、薰衣草、樱粉。动态灯效有呼吸、渐变、流光、彩虹、追光、潮汐、星闪、极光。两类分别记忆。',
        'Static presets include original cyan and purple, amber, warm white, cool white, mint, ice blue, lavender and pink. Dynamic effects include breathing, gradient, flow, rainbow, chase, tide, twinkle and aurora. Each type remembers its selection.',
      ],
      [
        '19 × 19',
        '界面与设备语言独立。开发走查资料支持简中和英文。首访均为简体中文，已有选择优先。设备时钟默认跟随本机，支持手动设置。',
        'Independent UI and LCD languages. Review tools are bilingual. Both start in Simplified Chinese. Saved choices take priority. Clock uses local time by default or a manual setting.',
      ],
    ],
  ],
  [
    '数据与异常',
    'Data and failure paths',
    [
      [
        'JPEG / PNG / WebP / AVIF',
        '导入长边最多保留 2048 px，仅留当前页面。多选逐张解码，失败单列数量。移除只影响会话。',
        'Keep up to 2048 px on the long side, in page memory only. Decode separately and report failures. Removal affects only this session.',
      ],
      [
        '0 / 5 / 15 / 60 s',
        '轮播默认关闭。菜单、弹窗及息屏暂停，回到展示后重新计时。导入组与示例组分别循环。',
        'Slideshow defaults off. Menus, dialogs and sleep pause it. A new interval starts on return. Albums loop separately.',
      ],
      [
        'WebGL 2',
        '模型载入失败回平面正面。陈列模型不可用时可继续查看表盘、照片。手机预览只提供构建产物。',
        'If the shell fails use flat front view. Clocks and photos remain available without scene rendering. Phone preview only serves build files.',
      ],
      [
        '4 Gb',
        '存储空间 4 Gb。关于页显示 500 MB 减去本次导入的文件大小。服务未接入时不生成网络、绑定码、授权结果或下载记录。',
        '4 Gb storage. About shows 500 MB minus imported files. Disconnected services never generate networks, codes, grants or downloads.',
      ],
      [
        '03B',
        '原始图片、DWG、STEP 与含参考件的 Blender 工程只保留在本机。模型与实体光学、散热、净空分别验收。',
        'Keep original images, drawings and Blender reference assembly local. Verify optics, heat and clearance independently of the model.',
      ],
    ],
  ],
  [
    '样机待确认',
    'Prototype gates',
    [
      [
        '01',
        '验证编码器步进、触控支持、前后电源事件及灯光键 800 ms 阈值。核对长按松手后不会补发短按。',
        'Check encoder steps, touch support, power events and the 800 ms light key threshold. Releasing a hold must not fire a tap.',
      ],
      [
        '02',
        '实测 AA、开窗遮挡、圆形形变、偏振方向、明暗透射、斜视衰减及上下灯串光。',
        'Measure active area, occlusion, circle distortion, polarization, transmission, viewing angle and light bleed.',
      ],
      [
        '03',
        '核对灯区寻址、解码资源、照片存储、真实掉电恢复与机身温升。无扬声器，不纳入音频流程。',
        'Check LED addressing, decoding, photo storage, power loss and temperature. This product has no speaker.',
      ],
    ],
  ],
]
