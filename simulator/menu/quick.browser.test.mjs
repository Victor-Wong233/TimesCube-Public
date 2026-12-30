import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'

const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
assert.ok((await fetch(host)).ok, host)
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({ headless: true })
  try {
    const touch = engine === webkit
    const page = await browser.newPage({
      viewport: touch ? { width: 744, height: 1133 } : { width: 1366, height: 900 },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: touch ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(12000)
    const q = (selector) => page.locator(selector)
    const click = (selector) => (touch ? q(selector).tap() : q(selector).click())
    const next = '#keyDeck [data-op="turn"][data-steps="1"]'
    const press = (key) => page.keyboard.press(key)
    const quick = (index) =>
      q('#lcd[data-page="show"][data-quick="' + index + '"]').waitFor({ state: 'attached' })
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('timescube:v1')))
    const until = (mode, key, value) =>
      page.waitForFunction(
        ([mode, key, value]) => {
          const data = JSON.parse(localStorage.getItem('timescube:v1'))
          return data?.mode === mode && data[key] === value
        },
        [mode, key, value],
      )

    // Fix Date without suspending the renderer or the simulator's update interval.
    let clock = Date.parse('2026-12-17T10:08:00+08:00')
    const advance = (ms) => page.clock.setFixedTime(new Date((clock += ms)))
    await advance(0)
    // Exercise the full rotation from the first standard dial regardless of the demo cover.
    await page.addInitScript(() => {
      if (!localStorage.getItem('timescube:v1'))
        localStorage.setItem('timescube:v1', JSON.stringify({simulatorCoastDefaultApplied:true, welcomed:true, mode:'faces', face:0}))
    })
    await page.goto(host, { waitUntil: 'networkidle' })
    await click('#screen')
    await quick('')
    await press('ArrowRight')
    await quick(8)
    await click(next)
    await quick(9)
    await press('ArrowRight')
    await quick(10)
    // All detents in one browser task must retarget before the next paint.
    const burst = await page.evaluate(() => ['ArrowRight','ArrowRight','ArrowLeft','ArrowLeft'].map(key => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles:true }))
      return document.querySelector('#lcd').dataset.quick
    }))
    assert.deepEqual(burst, ['11','12','11','10'])
    assert.equal((await saved()).face, 0)
    await advance(160)
    await until('faces', 'face', 3)
    assert.equal((await saved()).recent, '3,0')
    await quick(10)
    // On the five-card stack all four secondary cards must still reveal
    // artwork. Sample inside the exposed strips, away from the glass rim.
    const visible = await q('#lcd').evaluate((canvas) => {
      const c = canvas.getContext('2d')
      const bg = c.getImageData(8, 512, 1, 1).data
      return [95, 220, 512, 804, 929].map((y) => {
        const row = c.getImageData(270, y - 4, 60, 8).data
        let count = 0
        for (let i = 0; i < row.length; i += 4)
          if (Math.abs(row[i] - bg[0]) + Math.abs(row[i + 1] - bg[1]) + Math.abs(row[i + 2] - bg[2]) > 32)
            count++
        return count
      })
    })
    assert.ok(
      visible.every((n) => n > 60),
      JSON.stringify(visible),
    )
    await advance(1200)
    await quick('')
    await click('#openContent')
    await q('#cards [aria-pressed=true][title="暮峰"]').waitFor({ state: 'attached' })
    await press('ArrowRight')
    await quick(11)
    await press('Enter')
    await quick('')
    await until('faces', 'face', 4)
    await press('Enter')
    await q('#lcd[data-page="menu"][data-quick=""]').waitFor({ state: 'attached' })
    await advance(2000)
    await press('Escape')
    await quick('')
    assert.equal((await saved()).face, 4)
    await press('ArrowLeft')
    await quick(10)
    await click('#cards button[title="方寸时光"]')
    await quick('')
    await advance(2000)
    await until('faces', 'face', 13)

    // Reverse through both physical exhibits, then return to the first face.
    await press('ArrowLeft')
    await quick(14)
    await advance(160)
    await until('chamber', 'prop', 2)
    assert.equal((await saved()).scene, 0)
    await press('ArrowLeft')
    await quick(13)
    await advance(160)
    await until('chamber', 'prop', 1)
    await press('ArrowRight')
    await press('ArrowRight')
    await quick(0)
    await advance(160)
    await until('faces', 'face', 13)
    for (let i = 1; i <= 6; i++) await press('ArrowRight')
    await quick(6)
    await advance(160)
    await until('faces', 'face', 18)
    // A press in the linger interval dismisses the preview only. The
    // next press on the multi-photo face opens its components.
    await quick(6)
    await press('Enter')
    await quick('')
    await press('Enter')
    await q('#lcd[data-page="photoFlow"][data-quick=""]').waitFor({ state: 'attached' })
    await press('Escape')
    await quick('')
    assert.ok(!Object.hasOwn(await saved(), 'quick'))
    // The demo must replace a saved empty chamber with the mountain cover. A single press must animate
    // even if there is no previous preview, and must never rotate test scenes.
    await page.evaluate(() => {
      const key = 'timescube:v1'
      const state = JSON.parse(localStorage.getItem(key))
      Object.assign(state, { mode: 'chamber', scene: 0, prop: 0, face: 0, clock: true })
      localStorage.setItem(key, JSON.stringify(state))
    })
    await page.goto(host+'?preview=home', { waitUntil: 'networkidle' })
    await quick('')
    await until('faces','face',3)
    await q('#cards button[title="星环"]').evaluate(button=>button.click())
    await until('faces','face',0)
    await click('#orbit')
    const model = q('#product[data-ready="true"]')
    await model.waitFor()
    const previous = '#stage #keyDeck [data-op="turn"][data-steps="-1"]'
    // Sample the central artwork, excluding the other four cards. Compare
    // pixels, not PNG bytes (WebKit can vary the encoding between reads).
    const cardPixels = () =>
      q('#lcd').evaluate((canvas) => {
        const pixels = canvas.getContext('2d').getImageData(200, 340, 200, 344).data
        const samples = []
        for (let i = 0; i < pixels.length; i += 4 * 23) samples.push(pixels[i + 1])
        return samples
      })
    const distance = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length
    await click('#stage ' + next)
    await quick(8)
    assert.equal((await saved()).scene, 0)
    const start = await cardPixels()
    await advance(80)
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    const mid = await cardPixels()
    await advance(80)
    await until('faces', 'face', 1)
    const end = await cardPixels()
    const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
    const differences = [distance(start, mid), distance(mid, end), distance(start, end)]
    console.log(engine.name(), { reduced, differences })
    if (!reduced) assert.ok(differences.every((d) => d > 5), 'one step must actually animate')
    else assert.ok(differences.every((d) => d < 3), 'reduced motion keeps the preview still')
    await advance(1200)
    await quick('')
    await click(previous)
    await quick(7)
    await advance(160)
    await until('faces', 'face', 0)
    await advance(1200)
    await quick('')
    if (!touch) {
      const rect = await model.boundingBox()
      const x = rect.x + rect.width / 2
      // Project the original Blender dial centre at the front camera pose.
      const y = rect.y + rect.height * (0.5 + (0.129 - 0.0299) / (2 * (0.727 - 0.06879) * Math.tan(Math.PI / 15)))
      const dragRight = async (x, y) => {
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x + 18, y)
        await page.mouse.up()
      }
      await dragRight(x, y)
      await quick(8)
      await page.mouse.move(x, y)
      await page.mouse.wheel(0, 120)
      await quick(7)
      assert.equal(await q('#magnification').innerText(), '100%')
      assert.equal(await model.getAttribute('data-yaw'), '0')
      const dial = await q('#stage #keyDeck [data-op="enter"]').boundingBox()
      await dragRight(dial.x + dial.width / 2, dial.y + dial.height / 2)
      await quick(8)
    }
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'quick switch, five cards, input interruption and display persistence passed')
  } finally {
    await browser.close()
  }
}
