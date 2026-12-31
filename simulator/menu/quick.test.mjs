import test from 'node:test'
import assert from 'node:assert/strict'
import { quickGeometry, quickPosition } from './quick-paint.js'
import { createState, input, quickItems, quickIndex, tapDisplay, startSetup, tick } from '../model.js'

test('七款照片表盘排在通用表盘前，两个陈列项置尾', () => {
  assert.deepEqual(quickItems(createState()).map(item => item.face ?? item.title),
    [13, 12, 14, 15, 16, 17, 18, 0, 1, 2, 3, 4, 5, '手办', '盆栽'])
})

const turn = (s, n = 1) => input(s, 'turn', n)
const settled = (s) => tick(s, s.quick.started + 160)

test('连续旋转以最后一格为准，静止 160 ms 才应用，应用后保留 1200 ms', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_800_000_000_000 })
  const s = createState()
  turn(s)
  const first = s.quick.started
  assert.deepEqual([s.page, s.quick.focus, s.face, s.recent], ['show', 8, 0, '0'])
  t.mock.timers.tick(120)
  turn(s, 2)
  t.mock.timers.tick(20)
  turn(s, -1)
  const last = s.quick.started
  assert.equal(last - first, 140)
  assert.equal(s.quick.focus, 9)
  tick(s, first + 160)
  tick(s, last + 159)
  assert.deepEqual([s.face, s.recent], [0, '0'])
  tick(s, last + 160)
  assert.deepEqual([s.mode, s.face, s.recent], ['faces', 2, '2,0'])
  tick(s, last + 1359)
  assert.equal(s.quick.focus, 9)
  tick(s, last + 1360)
  assert.ok(!s.quick)
  assert.deepEqual([s.page, s.face, s.recent], ['show', 2, '2,0'])
})

test('全部表盘与陈列预览：立即按下、停转后按下均只选用，再按才进入功能', () => {
  const downloads = 0xfc0
  const items = quickItems(createState({ downloads }))
  assert.equal(items.length, 21)
  for (const [index, target] of items.entries()) {
    for (const linger of [false, true]) {
      const s = createState({ downloads })
      const step = index - items.findIndex(item => item.face === s.face)
      turn(s, step + 1)
      turn(s, -1)
      const end = s.quick.started + 2000
      if (linger) settled(s)
      input(s, 'enter')
      assert.ok(!s.quick)
      assert.equal(s.page, 'show', target.title)
      if (target.prop) assert.deepEqual([s.mode, s.prop], ['chamber', target.prop])
      else assert.deepEqual([s.mode, s.face], ['faces', target.face])
      const recent = s.recent
      input(s, 'enter')
      tick(s, end)
      assert.equal(s.recent, recent)
      assert.equal(s.page, target.face >= 12 ? 'photoFlow' : 'menu', target.title)
      if (target.face >= 12) assert.equal(s.photoFlow.id, target.face)
    }
  }
})

test('点按屏幕确认目标，侧旋钮熄屏与电源休眠取消未应用的预览', () => {
  for (const key of ['tap', 'side', 'power']) {
    const s = createState()
    turn(s, 2)
    const end = s.quick.started + 5000
    if (key === 'tap') tapDisplay(s, 300, 512)
    else input(s, key)
    assert.ok(!s.quick, key)
    if (key === 'side' || key === 'power') input(s, key)
    tick(s, end)
    assert.deepEqual([s.face, s.recent], key === 'tap' ? [2, '2,0'] : [0, '0'], key)
    assert.equal(s.page, 'show', key)
  }
})

test('已应用的表盘在返回、再转一格并按下、重建偏好后保持一致', () => {
  const s = createState()
  turn(s)
  settled(s)
  input(s, 'back')
  assert.deepEqual([s.page, s.face], ['show', 1])
  turn(s)
  input(s, 'enter')
  assert.deepEqual([s.page, s.face, s.recent], ['show', 2, '2,1,0'])
  input(s, 'back')
  const restored = createState(s)
  assert.ok(!restored.quick)
  assert.deepEqual([restored.mode, restored.face], ['faces', 2])
})

test('只遍历已安装的表盘，下载款 ID 可以不连续，经过的预览不写入最近', () => {
  const s = createState({ face: 5, recent: '5', downloads: (1 << 7) | (1 << 11) })
  turn(s, 1)
  turn(s, 1)
  settled(s)
  assert.deepEqual([s.mode, s.face, s.recent], ['faces', 11, '11,5'])
  turn(s, -1)
  settled(s)
  assert.deepEqual([s.face, s.recent], [7, '7,11,5'])
})

test('末款表盘、手办、盆栽与首款表盘双向环绕，陈列选择在重访后可继续切换', () => {
  let s = createState({ face: 5, recent: '5', heading: 25, size: 76, clock: false })
  for (const [delta, prop] of [
    [1, 1],
    [1, 2],
    [-1, 1],
  ]) {
    turn(s, delta)
    settled(s)
    assert.deepEqual([s.mode, s.scene, s.prop, s.clock], ['chamber', 0, prop, true])
    assert.deepEqual([s.size, s.heading, s.recent], [76, 25, '5'])
    s = createState(s)
  }
  turn(s, -1)
  settled(s)
  assert.deepEqual([s.mode, s.face, s.prop], ['faces', 5, 0])
  turn(s, 3)
  settled(s)
  assert.deepEqual([s.mode, s.face], ['faces', 13])
})

test('预览期间的侧旋钮仍控制亮度，不改目标和应用时间', () => {
  const s = createState({ screenBrightness: 50 })
  turn(s, 2)
  const start = s.quick.started
  input(s, 'dim', 1)
  assert.ok(s.screenBrightness > 50)
  assert.deepEqual([s.quick.focus, s.quick.started], [9, start])
  tick(s, start + 160)
  assert.equal(s.face, 2)
})

test('照片、菜单和首启流程不打开表盘快捷预览', () => {
  const s = createState({ mode: 'photos' })
  turn(s)
  assert.deepEqual([s.page, s.photo], ['show', 1])
  assert.ok(!s.quick)
  input(s, 'enter')
  turn(s)
  assert.equal(s.page, 'menu')
  assert.ok(!s.quick)
  const fresh = createState()
  startSetup(fresh)
  turn(fresh)
  assert.equal(fresh.page, 'setup')
  assert.ok(!fresh.quick)
})

test('单击第一格有起点和半程帧，反向或跨过首尾时从画面当前位置继续', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_800_000_000_000 })
  for (const delta of [-1, 1]) {
    const s = createState({ face: 13 })
    turn(s, delta)
    const q = s.quick
    assert.equal(quickPosition(q, q.started), 0)
    const middle = quickPosition(q, q.started + 80)
    assert.ok(Math.abs(middle - delta / 2) < 1e-6)
    assert.equal(quickPosition(q, q.started + 160), delta)
    t.mock.timers.tick(80)
    turn(s, -delta)
    assert.equal(s.quick.from, middle)
    assert.equal(quickIndex(s), 0)
  }
})

test('空舱、数字场景和视频均从上次表盘进入快切，模拟器场景不占卡位', () => {
  for (const scene of [0, 1, 2, 3, 4, 5]) {
    for (const prop of scene ? [0, 1, 2] : [0]) {
      for (const delta of [-1, 1]) {
        const s = createState({ mode: 'chamber', face: 3, prop, clock: false })
        s.scene = scene // Clip indices are registered by the local video loader.
        turn(s, delta)
        assert.deepEqual([s.quick.from, quickIndex(s)], [10, 10 + delta])
        assert.deepEqual([s.mode, s.scene, s.prop, s.clock], ['chamber', scene, prop, false])
        settled(s)
        assert.deepEqual([s.mode, s.face, s.prop], ['faces', 3 + delta, 0])
        tick(s, s.quick.started + 1360)
        assert.ok(!s.quick)
      }
    }
  }
})

test('快切静止时预览和外框对齐整像素，过渡保持连续', () => {
  for (const i of [-2,-1,0,1,2]) {
    const {art,x,y,w,h} = quickGeometry(i,0)
    assert.ok([...art,x,y,w,h].every(Number.isInteger))
    assert.equal(art[0]*2+art[2],600)
    assert.equal(art[1]*2+art[3],2*y+h)
    assert.ok(Math.abs(art[2]-art[3]*600/1024)<1)
  }
  assert.deepEqual(quickGeometry(0,0).art,[180,307,240,410])
  assert.equal(quickGeometry(0,0.5).art[0],205.5)
})
