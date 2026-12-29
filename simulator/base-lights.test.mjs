import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
assert.ok((await fetch(host)).ok)
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('Shader Error')) errors.push(m.text())
  })
  await page.goto(host + '?preview=home')
  await page.waitForSelector('#screen[aria-pressed=true]')
  await page.locator('#orbit').click()
  const device = page.locator('#product[data-ready=true]')
  await device.waitFor()
  await page.locator('#view3d').selectOption('bottom')
  await page.waitForFunction(() => document.querySelector('#product').dataset.pitch === '-89.9')
  await page.locator('#baseBrightness').evaluate((el) => {
    const box = el.getBoundingClientRect()
    if (box.bottom > innerHeight || box.top < 0) throw Error('底视图应将灯光调节区滚动到视口内')
  })
  const rect = await device.boundingBox()
  // Sample the four diffuser centres using the front/rear and left/right offsets from Blender.
  async function sample() {
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const img = await page.screenshot({ clip: rect })
    return page.evaluate(async (png) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + png
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(image, 0, 0)
      const distanceToBase = 0.727 - 0.129 + 0.00017
      const offset = (canvas.height * 0.043) / (2 * Math.tan(Math.PI / 15) * distanceToBase)
      return [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ].map(([x, y]) =>
        Array.from(
          ctx.getImageData(canvas.width / 2 + x * offset, canvas.height / 2 + y * offset, 1, 1).data,
        ).slice(0, 3),
      )
    }, img.toString('base64'))
  }
  const colors = await sample()
  console.log('底座前、后、左、右灯条 RGB 采样', colors)
  for (const [r, g, b] of colors.slice(0, 2)) assert.ok(g - r > 80 && b - r > 80)
  for (const [r, g, b] of colors.slice(2)) assert.ok(r - g > 55 && b - g > 55)
  await page.locator('#light').uncheck()
  assert.deepEqual(await sample(), colors, '舱内灯不应控制底座')
  await page.locator('#keyDeck [data-op=lamp]').click()
  const changed = await sample()
  for (const [r, g, b] of changed) assert.ok(r > 175 && r > g && g > b, '整体切到琥珀')
  assert.equal(await page.locator('#light').isChecked(), false)
  await page.locator('#baseLight').uncheck()
  assert.ok((await sample()).flat().every((value) => value < 60))
  // At eye level the front rail is mostly hidden. Its reflection should still
  // reach the desktop below the plinth and respond to the brightness slider.
  await page.locator('#view3d').selectOption('front')
  await page.locator('#product[data-settled="front"]').waitFor()
  const desk = async () => {
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    const y = rect.height * 0.5 + (0.129 * rect.height) / (2 * Math.tan(Math.PI / 15) * (0.727 - 0.076))
    const file = await page.screenshot({
      clip: { x: rect.x + rect.width / 2 - 15, y: rect.y + y - 2, width: 30, height: 4 },
    })
    return page.evaluate(async (png) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + png
      await img.decode()
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.drawImage(img, 0, 0)
      const pixels = ctx.getImageData(0, 0, img.width, img.height).data
      let sum = 0
      for (let i = 0; i < pixels.length; i += 4) sum += pixels[i]
      return sum / (pixels.length / 4)
    }, file.toString('base64'))
  }
  const off = await desk()
  await page.locator('#baseLight').check()
  await page.locator('#baseBrightness').fill('20')
  const dim = await desk()
  await page.locator('#baseBrightness').fill('100')
  const bright = await desk()
  console.log('正面桌面反光红通道（关灯、20%、100%）', off, dim, bright)
  assert.ok(dim > off + 20 && bright > dim + 40)
  await page.locator('#baseBrightness').fill('0')
  assert.ok(Math.abs((await desk()) - off) < 2, '零亮度不应残留 RGB 铺光')
  assert.deepEqual(errors, [])
  console.log('底座四个灯区整体切换、屏幕熄灭后仍可调 RGB 通过')
} finally {
  await browser.close()
}
