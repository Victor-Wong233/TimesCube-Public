import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'

const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
assert.ok((await fetch(host)).ok)
const engines = process.argv.includes('--webkit') ? [webkit] : [chromium]
for (const engine of engines) {
  const browser = await engine.launch({ headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 744, height: 1133 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: engine === webkit ? 2 : 1,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(25000)
    await page.goto(host+'?preview=home')
    assert.deepEqual(await page.locator('.switch-view button').evaluateAll(buttons => buttons.map(b => b.id)),
      ['screen', 'orbit', 'whole', 'layers'])
    const q = (selector) => page.locator(selector)
    const tap = (selector) => q(selector).tap()
    const frame = () => q('#stage').boundingBox()
    const active = '#product[data-ready="true"]'
    await q(active).waitFor()
    // The WebGL buffer can still contain pixels when the composited product
    // disappears after rotation. Check visible metal, not just data-ready.
    async function verifyProduct() {
      const rect = await q(active).boundingBox()
      const side = Math.floor(Math.min(rect.width, rect.height) * 0.65)
      const clip = {
        x: Math.floor(rect.x + (rect.width - side) / 2),
        y: Math.floor(rect.y + (rect.height - side) / 2),
        width: side,
        height: side,
      }
      const shot = await page.screenshot({ clip, scale: 'css' })
      const lit = await page.evaluate(async (png) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + png
        await img.decode()
        const sample = document.createElement('canvas')
        sample.width = sample.height = 64
        const ctx = sample.getContext('2d')
        ctx.drawImage(img, 0, 0, 64, 64)
        const pixels = ctx.getImageData(0, 0, 64, 64).data
        let count = 0
        for (let i = 0; i < pixels.length; i += 4) {
          if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 105) count++
        }
        return count
      }, shot.toString('base64'))
      assert.ok(lit > 160, '3D product disappeared after resizing: ' + lit)
    }
    async function verifySideKeys() {
      const stage = await frame()
      const product = await q(active).boundingBox()
      const next = await q('#next').boundingBox()
      const top = await q('#stage #keyDeck > div:has([data-op="lamp"])').boundingBox()
      const bottom = await q('#stage #keyDeck > div:has([data-op="enter"])').boundingBox()
      assert.equal(await q('#keyDeck').count(), 1)
      assert.ok(top && bottom, 'both banks belong in the preview')
      assert.ok(top.y >= (await q('#focus').boundingBox()).y + 44)
      assert.ok(top.y + top.height < next.y && bottom.y > next.y + next.height)
      assert.ok(bottom.y + bottom.height <= stage.y + stage.height)
      assert.ok(Math.abs(product.width - stage.width * 0.96) < 1, 'preserve canvas width and RGB spill')
      const x = stage.x + stage.width / 2
      assert.ok(Math.abs(product.x + product.width / 2 - x) < 1)
      for (const bank of [top, bottom]) {
        assert.ok(bank.x > x + product.height * 0.31, 'leave space for the rotating 03B body')
        assert.ok(Math.abs(bank.x + bank.width / 2 - next.x - next.width / 2) < 1)
      }
      assert.ok(await q('#stage #keyDeck button, #next').evaluateAll((buttons) =>
        buttons.length === 10 && buttons.every((b) => {
          const r = b.getBoundingClientRect()
          return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        }),
      ), 'each key and the central arrow must receive its own tap')
    }
    async function layout(width, height, tablet) {
      await page.setViewportSize({ width, height })
      await page.waitForFunction((w) => innerWidth === w, width)
      await page.waitForTimeout(180)
      await verifyProduct()
      const stage = await frame()
      const box = await q('aside').boundingBox()
      assert.ok(stage.width * stage.height >= width * height * 0.59, 'preview area ' + width)
      const below = width < height
      assert.ok(below ? stage.y + stage.height <= box.y + 1 : stage.x + stage.width <= box.x + 1)
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.documentElement.scrollHeight <= innerHeight + 1 &&
            !window.scrollY,
        ),
      )
      const verify = async (selector) => {
        const rect = await q(selector).boundingBox()
        assert.ok(
          rect &&
            rect.x >= 0 &&
            rect.y >= 0 &&
            rect.x + rect.width <= width + 1 &&
            rect.y + rect.height <= height + 1,
          selector + ' outside viewport ' + width + 'x' + height,
        )
      }
      if (!tablet) await tap('#openKeys')
      for (const id of ['#keyDeck', '#focus', '#tools3d', '.switch-view']) await verify(id)
      await tap('#openLight')
      if (tablet) {
        await verifySideKeys()
        for (const selector of ['#keyDeck button', '#dockTools button:not([hidden])']) {
          assert.ok(
            await q(selector).evaluateAll((nodes) =>
              nodes.every((n) => n.offsetWidth >= 44 && n.offsetHeight >= 44),
            ),
            selector,
          )
        }
        for (const selector of ['#colors button:last-child', '#baseBrightness', '#rgbSample'])
          await verify(selector)
        assert.ok(
          await q('#dockBody').evaluate(
            (el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1,
          ),
        )
      }
      await tap('#openContent')
      await tap('#faces')
      assert.equal(await q('#faces').getAttribute('aria-pressed'), 'true')
      await tap('#chamber')
      await tap('#openDebug')
      assert.equal(await q('#keyDeck').isVisible(), tablet)
      await q('#reset').scrollIntoViewIfNeeded()
      assert.deepEqual(await frame(), stage)
      assert.equal(await page.evaluate(() => scrollY), 0)
      await tap('#openLight')
      console.log(engine.name(), width, height, 'stage', stage.width, stage.height)
    }
    await layout(744, 1133, true)
    await tap('#keyDeck [data-op="dim"][data-steps="1"]')
    assert.equal(await q('#screenBrightness').inputValue(), '60')
    await tap('#colors button:first-child')
    await tap('#seeBase')
    await page.waitForFunction(() => document.querySelector('#product').dataset.pitch === '-89.9')
    await layout(1133, 744, true)
    assert.equal(await q('#screenBrightness').inputValue(), '60')
    assert.equal(await q('#colors button:first-child').getAttribute('aria-pressed'), 'true')
    assert.equal(await q('#product').getAttribute('data-pitch'), '-89.9')
    assert.equal(await q('#rgbSample i').count(), 4)
    assert.equal(await q('#rgbLabel').innerText(), '静态灯光 · 青紫')
    await tap('#home3d')
    await tap('#openDebug')
    assert.equal(await q('#events li').count(), 1)
    await tap('#clearEvents')
    assert.equal(await q('#events li').count(), 0)
    await layout(1133, 644, true)
    await layout(744, 1024, true)
    await tap('#focus')
    assert.equal(await q('aside').isVisible(), false)
    assert.equal(await q('#keyDeck').isVisible(), false)
    assert.equal((await frame()).height, 1024)
    await tap('#focus')
    await layout(1078, 905, true)
    const original = await q(active).boundingBox()
    for (let i = 0; i < 3; i++) await tap('#plus3d')
    await q('#keyPad #keyDeck').waitFor()
    assert.deepEqual(await q(active).boundingBox(), original, 'zoom should not reframe the canvas')
    await tap('#home3d')
    await q('#stage #keyDeck').waitFor()
    await q('#view3d').selectOption('panel')
    await q('#keyPad #keyDeck').waitFor()
    assert.deepEqual(await q(active).boundingBox(), original, 'leave the close-up unobstructed')
    await tap('#home3d')
    await q('#stage #keyDeck').waitFor()
    await layout(390, 844, false)
    await layout(844, 390, false)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
