import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
const file = new URL('public/models/TimesCube.glb', import.meta.url)
const model = await readFile(file)

test('03B exports only model surfaces and the three packed product textures', async () => {
  const json = JSON.parse(model.toString('utf8', 20, 20 + model.readUInt32LE(12)))
  assert.match(json.asset.generator, /Blender/)
  assert.equal(json.cameras?.length ?? 0, 0)
  assert.ok(!json.extensionsUsed?.includes('KHR_lights_punctual'))
  assert.ok(!json.nodes.some(({ name }) => /CAD-|studio|STEP|v2 /i.test(name)))
  assert.equal(json.images.length, 3)
  for (const image of json.images) assert.ok(image.bufferView != null && !image.uri)
  assert.ok(json.buffers.every((b) => !b.uri))
  for (const name of ['Screen', 'Shield', 'Body', 'Trim_DiffuserTop', 'Trim_DiffuserBottom']) {
    assert.equal(json.nodes.filter((n) => n.name === name).length, 1)
  }
  const remote = Buffer.from(await (await fetch(host + 'models/TimesCube.glb')).arrayBuffer())
  assert.ok(remote.equals(model), '预览端口与已验证的 Blender 导出件不匹配')
})

for (const mobile of [false, true]) {
  test('03B detail cameras and reset on ' + (mobile ? 'touch' : 'desktop'), async () => {
    const browser = await chromium.launch({ headless: true })
    try {
      const page = await browser.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
        hasTouch: mobile,
        isMobile: mobile,
        reducedMotion: 'reduce',
      })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      await page.goto(host + '?view=handle')
      await page.locator('#orbit').click()
      const product = page.locator('#product')
      const select = page.locator('#view3d')
      const settled = (key) => page.locator('#product[data-settled="' + key + '"]').waitFor()
      await settled('handle')
      assert.equal(await select.inputValue(), 'handle')
      const pose = () => product.evaluate(({ dataset: d }) => [((+d.yaw % 360) + 360) % 360, +d.pitch])
      for (const [name, yaw, pitch] of [
        ['handle', 21, 18],
        ['dial', 25, 12],
        ['panel', 70, 12],
        ['vent', 196, 4],
        ['foot', 18, -69],
      ]) {
        await select.selectOption(name)
        await settled(name)
        assert.deepEqual(await pose(), [yaw, pitch])
        assert.equal(await product.evaluate((o) => o.classList.contains('inspection')), true)
        if (mobile) assert.equal(await page.locator('#orbitHint').isVisible(), false)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
      await page.locator('#plus3d').click()
      assert.equal(await page.locator('#magnification').innerText(), '115%')
      await page.locator('#home3d').click()
      await settled('home')
      assert.deepEqual(await pose(), [0, 0])
      assert.equal(await select.inputValue(), 'front')
      assert.equal(await page.locator('#magnification').innerText(), '100%')
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  })
}
