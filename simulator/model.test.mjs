import { rgbFrame } from './menu/rgb.js'
import { choices } from './menu/geometry.js'
import { menu, defaults, tick, nightActive } from './model.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createState,
  input,
  fitPhoto,
  widthFor,
  profiles,
  presets,
  tapDisplay,
  dialMotion,
  menuHit,
  shortcuts,
} from './model.js'

test('主旋钮正反连续多步与环绕', () => {
  const ids = [13,12,14,15,16,17,18,0,1,2,3,4,5]
  const count = ids.length + 2
  for (const delta of [-120, -8, -1, 0, 1, 6, 7, 50]) {
    const s = createState({ mode: 'faces' })
    input(s, 'turn', delta)
    const index = (((ids.indexOf(s.face)+delta) % count) + count) % count
    if (delta) tick(s, s.quick.started + 160)
    else assert.ok(!s.quick)
    if (index < ids.length) assert.deepEqual([s.mode, s.face], ['faces', ids[index]])
    else assert.deepEqual([s.mode, s.scene, s.prop], ['chamber', 0, index - ids.length + 1])
  }
})
test('菜单、电源、返回与灯光互不改写内容', () => {
  const s = createState({ mode: 'faces', color: 0 })
  input(s, 'enter')
  input(s, 'turn', 1)
  input(s, 'enter')
  input(s, 'enter')
  drive(s, 'e', 'e')
  assert.equal(s.mode, 'photos')
  input(s, 'turn', -1, 5)
  assert.equal(s.photo, 4)
  input(s, 'enter')
  input(s, 'turn', 1)
  input(s, 'enter')
  input(s, 'enter')
  assert.equal(s.page, 'screenBrightness')
  input(s, 'back')
  assert.equal(s.page, 'group')
  drive(s, 1, 'e', -1)
  assert.equal(s.page, 'screenColor')
  assert.equal(s.color, 0)
  input(s, 'enter')
  assert.equal(s.color, presets.length - 1)
  input(s, 'back')
  assert.equal(s.page, 'menu')
  input(s, 'power')
  input(s, 'turn', 1, 5)
  assert.equal(s.on, false)
  assert.equal(s.photo, 4)
  input(s, 'enter')
  assert.equal(s.page, 'show')
  assert.equal(s.mode, 'photos')
  input(s, 'back')
  assert.equal(s.mode, 'faces')
})
test('横图完整显示与填满画面分别等比处理', () => {
  assert.deepEqual(fitPhoto(1200, 600, 'contain'), [0, 362, 600, 300])
  assert.deepEqual(fitPhoto(1200, 600, 'cover'), [-724, 0, 2048, 1024])
  assert.equal(widthFor(false), 600)
  assert.ok(Math.abs(widthFor(true) - 570.527) < 0.1)
})
test('数字场景转动预览表盘，按下主旋钮中断时不移动摆件或切换场景', () => {
  const s = createState({ mode: 'chamber', scene: 1, prop: 2, size: 75, heading: 45 })
  input(s, 'turn', 1)
  assert.equal(s.quick.focus, 8)
  input(s, 'enter')
  assert.deepEqual([s.scene, s.prop, s.size, s.heading], [1, 0, 75, 45])
  assert.ok(!s.quick)
  assert.deepEqual([s.mode,s.face,s.page],['faces',1,'show'])
  input(s, 'enter')
  assert.equal(s.page, 'menu')
})
test('旧设置缺失或相册已移除时，使用有效回退值', () => {
  const s = createState({ face: 33, photo: 19, interval: -1, mode: 'music', color: -7 })
  assert.equal(s.face + s.photo + s.interval + s.color, 0)
  assert.equal(s.mode, 'faces')
})

test('分离照明旧数据合并为单项屏幕亮度，保留有效的新设置', () => {
  for (const [saved, expected] of [
    [{ top: 65, bottom: 45 }, 55],
    [{ top: 95, bottom: 20 }, 60],
    [{ top: 60, bottom: 'bad' }, 60],
    [{ bottom: 0 }, 0],
    [{ top: null, bottom: NaN }, defaults.screenBrightness],
    [{ top: 80, bottom: 80, screenBrightness: 0 }, 0],
    [{ screenBrightness: -1 }, 0],
    [{ screenBrightness: 180 }, 100],
  ]) {
    const state = createState(saved)
    assert.equal(state.screenBrightness, expected)
    for (const key of ['top', 'bottom', 'light']) assert.equal(Object.hasOwn(state, key), false)
  }
  const invalid = createState({ baseMode: -1, staticIndex: 8, dynamicIndex: 1.2, baseBrightness: 120 })
  assert.deepEqual(
    [invalid.baseMode, invalid.staticIndex, invalid.dynamicIndex, invalid.baseBrightness],
    [0, 0, 0, 100],
  )
})

test('静态颜色和动态灯效各八项，对应四个方向的联动色值，互不覆盖选择', () => {
  const s = createState({ rgbRear: '#1a2b3c', rgbLeft: 'bad' })
  const original = [defaults.rgbFront, '#1a2b3c', defaults.rgbLeft, defaults.rgbRight]
  drive(s, 'e', 2, 'e', 4, 'e')
  assert.equal(s.page, 'baseEffect')
  assert.deepEqual(choices(s), ['青紫', '琥珀', '暖白', '冷白', '薄荷', '冰蓝', '薰衣草', '樱粉'])
  for (let i = 0; i < 8; i++) {
    assert.deepEqual([s.staticIndex, s.choice], [i, i])
    const expected = i === 0 ? original : Array(4).fill(presets[i - 1])
    assert.deepEqual(rgbFrame(s, 0), expected)
    assert.deepEqual(rgbFrame(s, 1000), expected)
    input(s, 'lamp')
  }
  assert.deepEqual([s.staticIndex, s.choice], [0, 0])
  drive(s, 4, 'e', -1, 'e')
  assert.deepEqual(choices(s), ['静态灯光', '动态灯效'])
  drive(s, 1, 'e', 1, 'e')
  assert.deepEqual(choices(s), ['呼吸', '渐变', '流光', '彩虹', '追光', '潮汐', '星闪', '极光'])
  const animations = new Set()
  for (let i = 0; i < 8; i++) {
    assert.deepEqual([s.dynamicIndex, s.staticIndex, s.choice], [i, 4, i])
    const frame = rgbFrame(s, 0)
    assert.equal(frame.length, 4)
    frame.forEach((color) => assert.match(color, /^#[0-9a-f]{6}$/i))
    const next = rgbFrame(s, 845)
    assert.notDeepEqual(frame, next)
    animations.add(next.join())
    input(s, 'lamp')
  }
  assert.equal(animations.size, 8)
  assert.equal(s.dynamicIndex, 0)
  drive(s, 5, 'e', -1, 'e', -1, 'e', 1, 'e')
  assert.equal(s.choice, 4)
  const restored = createState(s)
  assert.deepEqual([restored.baseMode, restored.staticIndex, restored.dynamicIndex], [0, 4, 5])
  assert.equal(restored.rgbRear, '#1a2b3c')
})
test('磨砂卡片按前后顺序命中，边角与提示区留白不触发选择', () => {
  const s = createState()
  tapDisplay(s, 300, 512)
  assert.equal(s.page, 'menu')
  for (const [x, y] of [
    [55, 432],
    [5, 293],
    [300, 76],
    [300, 950],
    [NaN, 728],
  ]) {
    assert.equal(menuHit(x, y, s.cursor), -1)
    tapDisplay(s, x, y)
    assert.equal(s.page, 'menu')
    assert.equal(s.cursor, 0)
  }
  assert.equal(menuHit(300, 470, s.cursor), 0)
  tapDisplay(s, 300, 651)
  tapDisplay(s, 300, 528)
  tapDisplay(s, 84, 192)
  tapDisplay(s, 300, 410)
  assert.deepEqual([s.page, s.mode], ['show', 'photos'])
})
test('侧旋钮切换息屏，旋转唤醒并按 5% 限幅，长短按灯光键只控制底座', () => {
  const s = createState({ screenBrightness: 95, baseBrightness: 25 })
  drive(s, 'e', 2, 'e', 1, 'e')
  const page = [s.page, s.choice, s.turns]
  input(s, ...shortcuts.s)
  assert.equal(s.screenAwake, false)
  drive(s, 1, 'e', 'b')
  input(s, 'dim', 0)
  assert.equal(s.screenAwake, false)
  input(s, 'lampHold')
  assert.deepEqual([s.baseLight, s.staticIndex, s.screenAwake], [false, 0, false])
  input(s, ...shortcuts.l)
  assert.deepEqual([s.baseLight, s.staticIndex, s.screenAwake], [true, 1, false])
  input(s, 'lampHold')
  input(s, 'dim', 4)
  assert.deepEqual([s.screenAwake, s.screenBrightness, s.dimmerTurns], [true, 100, 4])
  assert.deepEqual([s.page, s.choice, s.turns], page)
  input(s, ...shortcuts['['])
  assert.equal(s.screenBrightness, 95)
  input(s, 'dim', -40)
  assert.equal(s.screenBrightness, 0)
  input(s, ...shortcuts[']'])
  assert.deepEqual([s.screenBrightness, s.baseLight, s.staticIndex, s.baseBrightness], [5, false, 1, 25])
  input(s, 'side')
  input(s, 'side')
  assert.equal(s.screenAwake, true)
  input(s, 'power')
  for (const op of ['dim', 'turn', 'side', 'lamp', 'lampHold', 'back']) input(s, op)
  assert.deepEqual(
    [s.on, s.screenBrightness, s.baseLight, s.staticIndex, s.turns],
    [false, 5, false, 1, page[2]],
  )
  input(s, 'enter')
  assert.equal(s.page, 'show')
})
test('旋钮锁定拖动主轴，亚步进与跨轴动作不额外换项', () => {
  const drag = {}
  assert.deepEqual(
    [
      [4, 1],
      [10, -5],
      [15, 2],
      [30, -90],
      [22, 3],
      [15, 15],
    ].map(([x, y]) => dialMotion(drag, x, y)),
    [0, 0, 1, 1, 0, -1],
  )
  assert.equal(dialMotion({}, 1, -30), 2)
})
test('所有走查编号唯一，中英文五字段与启动状态可解析', async () => {
  const { features, groups } = await import('./studio/catalog.js')
  const { seed } = await import('./studio/scenario.js')
  assert.equal(features.length, new Set(features.map((f) => f.id)).size)
  assert.ok(features.length >= 45)
  for (const f of features) {
    assert.ok(groups.some((g) => g[0] === f.group))
    for (const parts of [f.cn, f.en]) {
      assert.equal(parts.length, 5)
      assert.ok(parts.every(Boolean))
    }
    const { state, view } = seed(f)
    assert.ok(['screen', 'whole', 'orbit'].includes(view))
    assert.ok(
      [
        'menu',
        'show',
        'screenBrightness',
        'screenColor',
        'setup',
        'baseMode',
        'baseEffect',
        'baseBrightness',
        'group',
        'night',
        'dateTime',
        'grid',
        'tool',
        'slideshow',
        'windUnit', 'tempUnit', 'pcStudio', 'bindingCode', 'resetSettings', 'clearStorage',
        'language',
        'about',
      ].includes(state.page),
    )
    assert.ok(['faces', 'photos', 'chamber'].includes(state.mode))
  }
})

function drive(s, ...actions) {
  for (const key of actions)
    typeof key === 'number' ? input(s, 'turn', key) : input(s, key === 'e' ? 'enter' : 'back')
}
test('五个菜单、设置逐级返回、亮度即时生效与灯光预选取消', () => {
  const s = createState()
  assert.deepEqual(menu, ['我的表盘', '相簿管理', '灯光控制', '实用工具', '设备设置'])
  drive(s, 'e', -1, 'e', 8, 'e', -1, 'b')
  assert.equal(s.choice, 8)
  assert.equal(s.deviceLanguage, 'zh-Hans')
  drive(s, 'e', -1)
  assert.equal(input(s, 'enter'), 'en')
  drive(s, 3, 'e')
  assert.equal(s.page, 'about')
  drive(s, 'b', 'b', -2, 'e')
  assert.deepEqual(choices(s), ['亮度', '颜色', '开关', '灯光选择', '静态灯光', '亮度'])
  drive(s, 5, 'e', 22)
  assert.equal(s.page, 'baseBrightness')
  assert.equal(s.baseBrightness, 100)
  tapDisplay(s, 300, 192)
  assert.equal(s.baseBrightness, 50)
  drive(s, 'e')
  assert.deepEqual([s.page, s.choice], ['group', 5])
  drive(s, -3, 'e')
  assert.deepEqual([s.baseLight, s.choice, s.page], [false, 2, 'group'])
  drive(s, 'e', 1, 'e', 1, 'b')
  assert.deepEqual([s.baseMode, s.choice], [0, 3])
  drive(s, 1, 'e', 3, 'b')
  assert.deepEqual([s.staticIndex, s.choice], [0, 4])
  drive(s, -4, 'e', -40)
  assert.equal(s.screenBrightness, 0)
  tapDisplay(s, 300, 192)
  drive(s, 'b')
  assert.deepEqual([s.screenBrightness, s.page, s.choice], [50, 'group', 0])
})
test('设备相册删除保留焦点，取消不动原图，幻灯片设置可独立调整', () => {
  const s = createState({crop:'cover',interval:0,stamp:false})
  drive(s,'e',1,'e','e',7,'e',2,'e','e')
  assert.deepEqual(s.galleryDeleted, [])
  drive(s,'e',1,'e')
  assert.deepEqual([s.galleryDeleted,s.photoFlow.index],[['device-6'],7])
  drive(s,'b','b',-2,'e',1,'e','e',2,'e')
  assert.equal(s.interval, 5)
  assert.equal(s.page, 'slideshow')
  assert.equal(choices(s).length, 7)
  drive(s, 'e', -2, 'b')
  assert.equal(s.interval, 5)
  drive(s, 'e', -2, 'e')
  assert.equal(s.interval, 15)
  drive(s, 2, 'e', 2, 'e', 1, 'e')
  assert.equal(s.photoOrder, 2)
  assert.equal(s.reverseOrder, false)
})
test('表盘顶部仅三类，空收藏可返回全部，已有本地表盘可应用、收藏和移除', () => {
  const s = createState({ downloads: 64 })
  drive(s, 'e', 'e')
  drive(s, 'b')
  assert.equal(s.page, 'faceFilter')
  assert.equal(choices(s).length, 3)
  drive(s, -1, 'e')
  assert.equal(s.page, 'faceFilter')
  drive(s, 1, 'e', 6, 'e', 1, 'e')
  assert.equal(s.favorites, 64)
  drive(s, -1, 'e')
  assert.equal(s.face, 6)
  assert.equal(createState(s).face, 6)
  drive(s, 'e', 'e', 'e', 2, 'e', 1, 'e')
  assert.deepEqual([s.face, s.favorites, s.downloads], [0, 0, 0])
})
test('夜间时段跨日，关闭后不显示依赖选项，日期格式仅两项且返回不改变格式', () => {
  const s = createState()
  drive(s, 'e', -1, 'e', 2, 'e')
  assert.equal(choices(s).length, 1)
  drive(s, 'e')
  assert.equal(choices(s).length, 4)
  assert.ok(nightActive(s, new Date(2026, 11, 1, 23)))
  assert.ok(!nightActive(s, new Date(2026, 11, 2, 7)))
  drive(s, 'b', 3, 'e')
  assert.deepEqual(choices(s), ['24 小时制', '日期格式'])
  drive(s, 'e', 1, 'e')
  assert.equal(s.hour24, false)
  drive(s, 1, 'b')
  assert.equal(s.dateFormat, 0)
  assert.equal(s.page, 'dateTime')
  drive(s, 'e', 1, 'e')
  assert.equal(createState(s).dateFormat, 3)
  const patterns = ['yyyy-mm-dd', 'dd-mm-yyyy', 'mm-dd-yyyy', 'yyyy.mm.dd', 'dd.mm.yyyy', 'mm.dd.yyyy', 'yyyy/mm/dd', 'dd/mm/yyyy', 'mm/dd/yyyy']
  for (const [index, pattern] of patterns.entries()) {
    drive(s, 'e')
    assert.deepEqual(choices(s), patterns)
    drive(s, index - s.choice, 'e')
    const restored = createState(s)
    drive(restored, 'e', -1, 'e', 5, 'e', 1, 'e')
    assert.equal(choices(restored)[restored.choice], pattern)
  }
})

test('照片快切立即按下只应用，再次按下进入目标相簿，预览返回不应用，专属选择隔离', () => {
  const s = createState({face:13})
  drive(s,1,'e')
  assert.equal(s.page,'show')
  drive(s,'e')
  assert.equal(s.photoFlow.id,12)
  assert.equal(s.quick,undefined)
  drive(s,'e',1,'e')
  assert.deepEqual(s.photoBooks[12],{album:'device',photo:null})
  drive(s,'e','e','e',1,'e','e','b')
  assert.equal(s.photoBooks[12].photo,null)
  drive(s,'e',1,'e')
  assert.equal(s.photoBooks[12].photo,1)
  for(const id of [13,14,15,16,17]) {
    drive(s,id===13?-1:id===14?2:1,'e','e')
    assert.equal(s.photoFlow.id,id)
    drive(s,id-13-s.photoFlow.index,'e',1,'e')
    assert.equal(s.face,id)
  }
  assert.deepEqual(Object.values(createState(s).photoBooks).map(b=>b.photo),[1,0,1,2,3,4])
  drive(s,'b')
  assert.equal(s.page,'menu')
})
test('栏目返回恢复各自浏览位置',()=>{
  const s=createState({face:13,favorites:7})
  drive(s,'b','e',4,'b',-1,'e',2,'b',1,'e')
  assert.equal(s.choice,4)
  drive(s,'b',-1,'e')
  assert.equal(s.choice,2)
})

test('相簿首尾衔接时封面随卡片连续移动，焦点渐变且触摸跟随画面', async () => {
  const { albumRows } = await import('./menu/library.js')
  const center = r => r.y + r.h / 2
  assert.deepEqual(albumRows(0), albumRows(6))
  assert.equal(albumRows(0).length, 5)
  const half = albumRows(5.5)
  for (const id of [5,0]) {
    const row = half.find(r=>r.i === id)
    assert.equal(row.focus, 0.5)
    assert.equal(center(row), 660 + (id === 5 ? -100.8 : 100.8))
    assert.equal(row.q, Math.sqrt(0.9))
  }
  const s = createState()
  drive(s,'e',1,'e',-1)
  tapDisplay(s,300,528,-0.1)
  assert.equal(s.page,'photoFlow')
  assert.equal(s.photoFlow.album,'device')
})

test('表盘与相簿共用连续景深，短收藏列表不重复，首尾反向切换保留相邻卡片', async () => {
  const { faceRows } = await import('./menu/library.js')
  for (const count of [0,1,2,3,4,5,10]) {
    const ids = Array.from({length:count},(_,i)=>i)
    const rows = faceRows(ids,0)
    assert.equal(rows.length,Math.min(5,count))
    assert.deepEqual(rows,faceRows(ids,count))
    assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  }
  const ids = Array.from({length:10},(_,i)=>i)
  const half = faceRows(ids,-0.5)
  assert.deepEqual(half,faceRows(ids,9.5))
  for (const id of [9,0]) {
    const row = half.find(r=>r.id===id)
    assert.equal(row.focus,0.5)
    assert.equal(row.y+row.h/2,700+(id===9?-97.5:97.5))
    assert.equal(row.q,Math.sqrt(0.9))
  }
})

test('按下与抬起按当前画面命中相同卡片，切换过半后不误触下一张', async () => {
  const { resourceHit } = await import('./menu/library.js')
  for (const group of [0,1]) {
    const s = createState()
    drive(s,'e',group,'e')
    const y = group ? 528 : 560
    const first = resourceHit(s,300,y,0)
    assert.equal(resourceHit(s,300,y,0.4),first)
    assert.notEqual(resourceHit(s,300,y,0.6),first)
    assert.equal(resourceHit(s,300,y,0.6),resourceHit(s,300,y,1))
    assert.equal(resourceHit(s,300,y,0.6),resourceHit(s,300,y + 8,0.6))
  }
})

test('主菜单首尾卡片按五次平滑曲线淡出，换边前完全透明', async () => {
  const { stack } = await import('./menu/geometry.js')
  const edge = t => stack(t).find(row=>row.index===3)
  assert.equal(edge(0.5).opacity,0)
  assert.equal(edge(0.625).opacity,0.103515625)
  assert.equal(edge(1).opacity,1)
})

test('相框背景仅黑底和白底，旧模糊回退黑底，旋转可循环', () => {
  const s = createState({frameBackground:2,photoOrder:2})
  assert.equal(s.frameBackground,0)
  assert.equal(s.photoOrder,2)
  Object.assign(s,{page:'slideshow',choice:1})
  drive(s,'e')
  assert.deepEqual(choices(s),['黑底','白底'])
  assert.equal(s.choice,0)
  drive(s,-1,'e')
  assert.equal(s.frameBackground,1)
  assert.equal(createState({frameBackground:1}).frameBackground,1)
  drive(s,'e',1,'e')
  assert.equal(s.frameBackground,0)
})
