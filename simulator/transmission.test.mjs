import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { chromium } from 'playwright'

const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
const response = await fetch(host)
assert.ok(response.ok && (await response.text()).includes('TimesCube'), '请先启动 TimesCube 模拟器')

const mean = (pixels) => pixels.reduce((sum, value) => sum + value, 0) / pixels.length
const difference = (a, b) => mean(a.map((value, i) => Math.abs(value - b[i])))

const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('Shader Error')) errors.push(m.text())
  })
  page.setDefaultTimeout(20000)
  await page.clock.setFixedTime(new Date('2026-12-17T10:08:00+08:00'))
  await page.goto(host+'?preview=home')
  await page.waitForSelector('#screen[aria-pressed=true]')
  await page.locator('#orbit').click()
  const product = page.locator('#product[data-ready=true]')
  await product.waitFor()
  await page.evaluate(() => document.fonts.ready)
  await page.locator('#view3d').selectOption('front')
  await page.waitForFunction(() => {
    const { yaw, pitch } = document.querySelector('#product').dataset
    return +yaw === 0 && +pitch === 0
  })

  // 在正视图中只截显示区内部，排除机身灯带、边框和控件。
  const { x, y, width, height } = await product.boundingBox()
  const clip = {
    x: x + width / 2 - height * 0.12,
    y: y + height * 0.29,
    width: height * 0.24,
    height: height * 0.42,
  }
  async function sample() {
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    )
    const image = await page.screenshot({ clip })
    return page.evaluate(async (png) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + png
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = 96
      canvas.height = 160
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
      return Array.from(data).filter((_, i) => i % 4 !== 3)
    }, image.toString('base64'))
  }
  async function rawLCD() {
    const [w, h, png] = await page.locator('#lcd').evaluate((c) => [c.width, c.height, c.toDataURL()])
    assert.deepEqual([w, h], [600, 1024])
    return createHash('sha256').update(png).digest('hex')
  }
  const face = (title) => page.locator('#cards').getByTitle(title).click()
  async function setProp(title) {
    await page.locator('#chamber').click()
    await page.locator('#props').getByText(title).click()
    await page.locator('#faces').click()
  }

  await page.locator('#openContent').click()
  await setProp('空舱')
  await face('日晷')
  await page.locator('#openLight').click()
  const brightness = page.locator('#screenBrightness')
  await brightness.fill('70')
  const empty = await sample()
  const original = await rawLCD()
  await brightness.fill('0')
  const unlit = await sample()
  assert.equal(await rawLCD(), original, '调屏幕光不改原始画布')
  await brightness.fill('35')
  const middle = await sample()
  await brightness.fill('70')
  await page.locator('#openContent').click()
  await face('深潜')
  const darkEmpty = await sample()
  await page.locator('#displayProp').selectOption('1')
  assert.equal(await page.locator('#faces').getAttribute('aria-pressed'), 'true')
  const darkProp = await sample()
  await face('日晷')
  const prop = await sample()
  assert.equal(await rawLCD(), original, '手办改变了原始画布')
  await page.locator('#screen').click()
  assert.equal(await rawLCD(), original, '切换到屏幕视图改变了原始画布')
  assert.equal(await page.locator('#propRow').isVisible(), false)
  assert.deepEqual(errors, [])

  const whiteDelta = difference(empty, prop)
  const darkDelta = difference(darkEmpty, darkProp)
  const lampDelta = mean(empty) - mean(unlit)
  console.log('显示区平均 RGB 差值（0–255）', { whiteDelta, darkDelta, lampDelta })
  assert.ok(whiteDelta > 2, '白底表盘应透见舱内手办')
  assert.ok(whiteDelta > darkDelta * 1.25, '白底表盘应比深色表盘更易透见手办')
  assert.ok(lampDelta > 2, '空舱白底表盘关灯后应明显变暗')
  assert.ok(mean(empty) > mean(middle) && mean(middle) > mean(unlit), '整体亮度应联动并单调增强')
  console.log('通过 3D 透光、舱内实物、灯光及 600 × 1024 原始画布检查')
} finally {
  await browser.close()
}
