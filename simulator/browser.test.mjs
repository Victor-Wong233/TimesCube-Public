import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
const res = await fetch(host)
assert.ok(res.ok && (await res.text()).includes('TimesCube'))
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (!req.url().startsWith(host) && !req.url().startsWith('blob:') && !req.url().startsWith('data:'))
      errors.push(req.url())
  })
  // Exercise the 2D fallback controls. orbit.test.mjs covers the normal shared GLB front.
  await page.route('**/models/TimesCube.glb', (route) => route.abort())
  await page.goto(host+'?preview=home', { waitUntil: 'networkidle' })
  const get = (id) => page.locator('#' + id)
  const tap = (id) => get(id).click()
  const pressed = async (id) => assert.equal(await get(id).getAttribute('aria-pressed'), 'true', id)
  const lcd = get('lcd')
  await tap('whole')
  await page.locator('#matter[data-ready="true"]').waitFor()
  await pressed('faces')
  await tap('openContent')
  await tap('chamber')
  const contents = () => lcd.evaluate((c) => c.toDataURL().length)
  const matter = () => get('matter').evaluate((c) => c.toDataURL().length)
  const robot = await matter()
  assert.ok(robot > 15000)
  await get('clock').uncheck()
  const noOverlay = await contents()
  assert.ok(noOverlay < 25000)
  await page.locator('#props button').nth(2).click()
  assert.notEqual(await matter(), robot)
  assert.equal(await contents(), noOverlay)
  for (const index of [1, 2]) {
    await page.locator('#scenes button').nth(index).click()
    const size = await contents()
    assert.ok(size > noOverlay)
    await page.waitForTimeout(350)
    assert.notEqual(size, await contents())
    await tap('play')
    const stopped = await contents()
    await page.waitForTimeout(200)
    assert.equal(stopped, await contents())
    await tap('play')
  }
  if (await get('clips').isVisible()) {
    for (const clip of await page.locator('#clips button').all()) {
      await clip.click()
      await page.waitForFunction(
        () => document.querySelector('#lcd').getContext('2d').getImageData(3, 3, 1, 1).data[3] === 255,
      )
      await tap('play')
      const still = await contents()
      await page.waitForTimeout(300)
      assert.equal(await contents(), still)
      await tap('play')
      await page.waitForTimeout(600)
      assert.notEqual(await contents(), still)
      await get('cutout').check()
      assert.equal(await lcd.evaluate((c) => c.getContext('2d').getImageData(3, 3, 1, 1).data[3]), 0)
      await get('cutout').uncheck()
    }
    console.log('已验证三段本机视频、模拟透显与播放控制')
  }
  await tap('openDebug')
  await tap('reset')
  await tap('openContent')
  await tap('faces')
  await page.waitForFunction(() => {
    const ctx = document.querySelector('#lcd').getContext('2d')
    return ctx.getImageData(190, 610, 1, 1).data[0] > 60
  })
  const card = () => page.locator('#cards [aria-pressed=true]').innerText()
  assert.deepEqual(await lcd.evaluate((c) => [c.width, c.height]), [600, 1024])
  const expectCard = async (label) => {
    await page.waitForFunction(
      (expected) => document.querySelector('#cards [aria-pressed=true]')?.innerText === expected,
      label,
    )
    assert.equal(await card(), label)
  }
  assert.equal(await card(), '星环')
  for (const label of ['深潜', '分秒', '暮峰', '弦波', '日晷']) {
    await tap('next')
    await expectCard(label)
  }
  for (const prop of [1, 2]) {
    await tap('next')
    await page.waitForFunction((expected) => {
      const s = JSON.parse(localStorage.getItem('timescube:v1'))
      return s.mode === 'chamber' && s.scene === 0 && s.prop === expected && s.clock
    }, prop)
  }
  await tap('next')
  await expectCard('星环')
  const k = await get('knob').boundingBox()
  await page.mouse.move(k.x + k.width / 2, k.y + k.height / 2)
  await page.mouse.down()
  await page.mouse.move(k.x + k.width / 2 + 21, k.y + k.height / 2)
  await page.mouse.up()
  await expectCard('深潜')
  await tap('knob')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.locator('#lcd[data-page=grid]').waitFor({state:'attached'})
  for(let i=0;i<3;i++) await page.keyboard.press('Enter')
  await pressed('photos')
  await get('interval').selectOption('5')
  await page.waitForFunction(() => document.querySelector('#count').textContent === '02 / 03', null, {
    timeout: 7000,
  })
  await get('interval').selectOption('0')
  await get('files').setInputFiles(fileURLToPath(new URL('./public/art/album.png', import.meta.url)))
  await get('mine').waitFor()
  assert.equal(await card(), 'album')
  await get('crop').selectOption('contain')
  const pixel = () => lcd.evaluate((c) => Array.from(c.getContext('2d').getImageData(300, 150, 1, 1).data))
  assert.deepEqual(await pixel(), [8, 9, 10, 255])
  await tap('stamp')
  await tap('samples')
  await tap('mine')
  await tap('remove')
  assert.equal(await card(), '暮峰')
  await tap('back')
  await pressed('faces')
  await tap('power')
  assert.deepEqual(await pixel(), [2, 2, 2, 255])
  await tap('power')
  await tap('layers')
  await get('angle').fill('48')
  await tap('openLight')
  await get('screenBrightness').fill('90')
  const lights = () =>
    get('device').evaluate((d) => ['--top', '--bottom'].map((k) => +d.style.getPropertyValue(k)))
  assert.deepEqual(await lights(), [0.9, 0.9])
  await tap('light')
  assert.deepEqual(await lights(), [0, 0])
  await tap('screen')
  await tap('zoom')
  assert.equal(Math.round((await lcd.boundingBox()).width), 600)
  await tap('about')
  await tap('panel')
  assert.equal(Math.round((await lcd.boundingBox()).width), 571)
  const [download] = await Promise.all([page.waitForEvent('download'), tap('export')])
  const png = await (await import('node:fs/promises')).readFile(await download.path())
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [600, 1024])
  await tap('fit')
  await tap('focus')
  assert.equal(await page.locator('aside').isVisible(), false)
  await page.keyboard.press('Escape')
  await tap('openDebug')
  await tap('reset')
  for (const [width, height] of [
    [1280, 720],
    [1024, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(120)
    const rect = await get('device').boundingBox()
    assert.ok(
      rect.x >= 0 && rect.x + rect.width <= width + 1 && rect.y > 0 && rect.y + rect.height < height + 5,
      JSON.stringify(rect),
    )
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(errors, [])
  console.log('通过：6 表盘、旋钮、菜单、导入、轮播、裁切、灯光、息屏、比例和 4 种窗口尺寸')
} finally {
  await browser.close()
}
