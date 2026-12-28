import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
const base = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({ headless: true })
  try {
    const tablet = engine === webkit
    const page = await browser.newPage({
      viewport: tablet ? { width: 744, height: 1133 } : { width: 1366, height: 900 },
      isMobile: tablet,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(10000)
    page.setDefaultNavigationTimeout(30000)
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.log('Error', e.message)
    })
    const lcd = page.locator('#lcd')
    const state = async (name, step) => {
      await page
        .locator('#lcd[data-page="' + name + '"]' + (step ? '[data-setup-step="' + step + '"]' : ''))
        .waitFor({ state: 'attached' })
      if (process.env.CAPTURE && !tablet) await lcd.screenshot({ path: '.local/' + (step || name) + '.png' })
    }
    const press = async (...keys) => {
      for (const key of keys)
        await page.keyboard.press({ e: 'Enter', b: 'Escape', d: 'ArrowDown', u: 'ArrowUp' }[key] ?? key)
    }
    const tap = async (x, y) => {
      const r = await lcd.boundingBox()
      await page.touchscreen.tap(r.x + (r.width * x) / 600, r.y + (r.height * y) / 1024)
    }
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('timescube:v1')))
    await page.goto(base)
    await page.locator('#screen').click()
    await state('setup', 'language')
    const globe = () => lcd.evaluate(canvas => {
      const frame = canvas.getContext('2d').getImageData(273, 37, 54, 54)
      return Array.from(frame.data).join(',')
    })
    async function checkGlobe() {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.waitForTimeout(350)
      const before = await globe()
      await page.waitForTimeout(550)
      assert.notEqual((await globe()) === before, true, 'Language globe should animate')
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
    await checkGlobe()
    await press('e')
    await state('setup', 'network')
    await tap(300, 333)
    await state('setup','list')
    await press('e')
    await page.waitForTimeout(900)
    await press('b', 'd', 'd', 'e')
    await state('show')
    assert.equal('bound' in (await saved()), false)
    assert.equal((await saved()).welcomed, true)
    await page.reload()
    await page.locator('#screen').click()
    await state('show')
    await press('e')
    await state('menu')
    await press('e')
    await state('group')
    await press('b')
    await state('faceFilter')
    await press('e','d','e')
    await state('faceActions')
    await press('e')
    await state('show')
    assert.equal((await saved()).downloads,0)
    await press('e', 'd', 'e', 'e')
    await state('photoFlow')
    await press('e', 'e')
    await state('show')
    assert.equal((await saved()).mode, 'photos')
    await press('e', 'd', 'e', 'e')
    await state('screenBrightness')
    await press('b', 'u', 'e')
    await state('baseBrightness')
    await press('b', 'u', 'u', 'e')
    await state('baseMode')
    await press('d', 'e', 'd', 'e')
    await state('baseEffect')
    await press('b', 'b', 'd', 'e')
    for (const tool of ['pomodoro', 'stopwatch', 'countdown', 'scoreboard', 'calendar']) {
      await press('e')
      await state('tool')
      assert.equal(await lcd.getAttribute('data-tool'), tool)
      await press('b')
      await state('group')
      if (tool !== 'calendar') await press('d')
    }
    await press('b', 'd', 'e', 'e')
    await state('screenBrightness')
    await press('b','d','e')
    await state('slideshow')
    await press('b','d','e')
    await state('night')
    await press('e','e')
    await press('b', 'd', 'e')
    await state('setup', 'network')
    await press('b', 'd', 'e')
    await state('dateTime')
    await press('e', 'd', 'e')
    await state('dateFormat')
    await press('b', 'b', 'd', 'e')
    await state('windUnit')
    await press('d','e','d','e')
    await state('tempUnit')
    await press('d','e','d','e')
    await state('language')
    await checkGlobe()
    await press('b','d','e')
    await state('pcStudio')
    await press('b','d','e','d','e')
    await state('about')
    await tap(495,224)
    await press('b','d','e')
    await state('bindingCode')
    await press('b','d','e')
    await state('resetSettings')
    await press('e','d','e')
    await state('clearStorage')
    await press('d','b')
    assert.equal((await saved()).pixelGrid,false)
    assert.equal((await saved()).autoUpdate,false)
    const before = await saved()
    await page.goto(base + '?preview=setup')
    await page.locator('#screen').click()
    await state('setup', 'language')
    await press('e', 'd', 'd', 'e')
    await state('show')
    assert.deepEqual(await saved(), before)
    await page.goto(base + '?preview=setup')
    await state('setup', 'language')
    await press('e')
    await state('setup', 'network')
    await page.locator('#appNetwork').evaluate(node => node.click())
    await state('setup', 'success')
    await press('b', 'e')
    await state('setup', 'success')
    await state('show')
    assert.deepEqual(await saved(), before)
    assert.deepEqual(errors, [])
    console.log(
      engine.name(),
      'onboarding, offline services, settings, persistence, all five menus and isolated offline preview passed',
    )
  } finally {
    await browser.close()
  }
}
