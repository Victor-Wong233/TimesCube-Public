import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { readFile } from 'node:fs/promises'

const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
assert.ok((await fetch(host)).ok)
for (const engine of [webkit, chromium]) {
  const browser = await engine.launch({ headless: true })
  try {
    const tablet = engine === webkit
    const page = await browser.newPage({
      viewport: tablet ? { width: 744, height: 1133 } : { width: 1280, height: 880 },
      hasTouch: true,
      isMobile: tablet,
      reducedMotion: tablet ? 'no-preference' : 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.setDefaultTimeout(15000)
    const q = (selector) => page.locator(selector)
    const wait = (name, cursor) =>
      q(
        '#lcd[data-page="' +
          name +
          '"][data-menu-settled=true]' +
          (cursor === undefined ? '' : '[data-menu-cursor="' + cursor + '"]'),
      ).waitFor({ state: 'attached' })
    const press = async (...keys) => {
      for (const key of keys) await page.keyboard.press(key)
    }
    const point = async (y) => {
      const rect = await q('#lcd').boundingBox()
      return [rect.x + rect.width * 0.5, rect.y + (rect.height * y) / 1024]
    }
    const tap = async (y) => page.touchscreen.tap(...(await point(y)))
    await page.goto(host + '?preview=menu')
    await wait('menu', 0)
    assert.equal(await q('#screen').getAttribute('aria-pressed'), 'true')
    assert.equal(await q('#lcd').getAttribute('lang'), 'zh-Hans')
    assert.equal(await q('html').getAttribute('lang'), 'zh-Hans')
    await tap(964)
    await wait('menu', 0)
    await q('#lcd').evaluate(canvas => {
      const ctx = canvas.getContext('2d')
      const drawImage = ctx.drawImage.bind(ctx)
      canvas.menuIcons = []
      ctx.drawImage = (image,x,y,w,h,...args) => {
        if (w === 72 && h === 72) {
          const matrix = ctx.getTransform()
          canvas.menuIcons.push({left: matrix.a*x + matrix.e, scale:matrix.a})
        }
        return drawImage(image,x,y,w,h,...args)
      }
    })
    const animated = await page.evaluate(() => {
      for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown']) {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      }
      return document.querySelector('#lcd').dataset.menuSettled === 'false'
    })
    assert.equal(animated, tablet)
    await wait('menu', 0)
    const icons = await q('#lcd').evaluate(canvas => canvas.menuIcons)
    assert.ok(icons.length >= 5)
    assert.ok(icons.every(({left,scale}) => Math.abs(left - (300 - 180*scale)) < 0.01))
    await press('ArrowUp', 'Enter')
    await wait('group', 4)
    const swipe = async (from, to) => {
      await page.mouse.move(...(await point(from)))
      await page.mouse.down()
      await page.mouse.move(...(await point(to)), { steps: 4 })
      await page.mouse.up()
    }
    await swipe(740, 300)
    await tap(664)
    await wait('about')
    await press('Escape')
    await swipe(300, 740)
    await press('Enter')
    await wait('screenBrightness')
    await press('Escape', ...Array(8).fill('ArrowDown'), 'Enter')
    await wait('language')
    await press('ArrowUp', 'Escape')
    await wait('group', 4)
    assert.equal(await q('#lcdLocale').inputValue(), 'zh-Hans')
    await press('Enter')
    await tap(164)
    await wait('group', 4)
    assert.equal(await q('#lcdLocale').inputValue(), 'en')
    assert.equal(await q('#uiLocale').inputValue(), 'zh-Hans')
    await press('Escape')
    if (tablet) await page.setViewportSize({ width: 1133, height: 744 })
    await page.mouse.move(...(await point(640)))
    await page.mouse.down()
    await page.mouse.move(...(await point(340)), { steps: 4 })
    await page.mouse.up()
    await wait('menu', 0)
    await tap(776)
    await press('Enter')
    await wait('screenBrightness')
    await press('Escape', 'ArrowUp', 'Enter', 'ArrowLeft')
    await wait('baseBrightness', 2)
    await press('Escape', 'Escape', 'ArrowDown', 'Enter', 'ArrowDown', 'Enter')
    await wait('tool', 3)
    await press('Escape')
    await wait('group', 3)
    if (!tablet) {
      const [download] = await Promise.all([page.waitForEvent('download'), q('#export').click()])
      const png = await readFile(await download.path())
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [600, 1024])
      assert.equal(png.toString('base64'), await q('#lcd').evaluate((c) => c.toDataURL().split(',')[1]))
    }
    await page.reload({waitUntil:'networkidle'})
    await wait('menu', 0)
    assert.equal(await q('#lcdLocale').inputValue(), 'en')
    assert.equal(await q('#uiLocale').inputValue(), 'zh-Hans')
    assert.equal(await page.evaluate(() => localStorage.getItem('timescube:v1')), null)
    for (const [view, group] of [['faces',0], ['albums',1]]) {
      await page.goto(host + '?preview=' + view, { waitUntil: 'networkidle' })
      await wait('group',group)
      await q('#lcd').evaluate((canvas, isAlbum) => {
        const ctx = canvas.getContext('2d')
        const roundRect = ctx.roundRect.bind(ctx)
        canvas.coverColumns = []
        ctx.roundRect = (x,y,w,h,...args) => {
          if (isAlbum ? w === 80 && h === 128 : w === 90 && h === 144) {
            const matrix = ctx.getTransform()
            canvas.coverColumns.push({ left: matrix.a * x + matrix.e, scale: matrix.a / 0.75 })
          }
          return roundRect(x,y,w,h,...args)
        }
      }, view === 'albums')
      const settled = await page.evaluate(() => {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key:'ArrowLeft', bubbles:true }))
        return document.querySelector('#lcd').dataset.menuSettled
      })
      assert.equal(settled, String(!tablet))
      await press('ArrowRight','ArrowRight','ArrowLeft')
      await wait('group',group)
      const start = group ? 0 : 6
      assert.equal(await q('#lcd').getAttribute('data-choice'),String(start))
      const count = group ? 6 : 13
      for (let i=1; i<=count; i++) {
        await press('ArrowRight')
        await wait('group',group)
        assert.equal(await q('#lcd').getAttribute('data-choice'),String((start+i)%count))
      }
      const columns = await q('#lcd').evaluate(canvas => canvas.coverColumns)
      assert.ok(columns.length >= 5 * count)
      // Native card anchors follow the parent transform, even between slots.
      const inset = group ? 108 : 172.5
      assert.ok(columns.every(({left,scale}) => Math.abs(left - (300 - inset*scale)) < 0.01))
      for (const scale of [1,0.9,0.81]) {
        assert.ok(columns.some(c => Math.abs(c.scale - scale) < 0.001))
      }
      await press('Enter')
      await wait(group ? 'photoFlow' : 'faceActions')
    }
    assert.deepEqual(errors, [])
    console.log(engine.name(), '· menu, motion, touch, settings, language and reload OK')
  } finally {
    await browser.close()
  }
}
