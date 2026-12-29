import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { drawing, square } from './metrics.js'

const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
assert.ok((await fetch(host)).ok)
const browser = await chromium.launch({ headless: true })
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.1, actual + ' ≠ ' + expected)

async function check(touch) {
  const viewport = touch ? { width: 390, height: 844 } : { width: 1351, height: 861 }
  const dpr = touch ? 2 : 1.25
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: dpr })
  page.setDefaultTimeout(18000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const by = (id) => page.locator('#' + id)
  const click = (selector) => (touch ? page.locator(selector).tap() : page.locator(selector).click())
  const lcd = by('lcd')
  const stable = () =>
    page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))),
        ),
    )
  const actual = async () => {
    await click('#rulerQuick')
    await click('[data-mode=actual]')
    assert.ok(await by('rulerDialog').evaluate((el) => el.scrollWidth <= el.clientWidth))
  }
  await page.goto(host+'?preview=home')
  await page.locator('#screen[aria-pressed=true]').waitFor()
  await click('#screen')
  await actual()
  assert.equal(await by('rulerApply').isEnabled(), false)
  await by('rulerLength').fill('0')
  assert.equal(await by('rulerWarning').isVisible(), true)
  await by('rulerLength').fill('400')
  const mm = Number(await by('rulerSpan').getAttribute('data-mm'))
  near((await by('rulerSpan').boundingBox()).width, mm * 8)
  await click('#rulerConfirmed')
  await click('#rulerTest')
  await click('#rulerApply')
  await stable()
  const rect = await lcd.boundingBox()
  near(rect.width, square.width * 8)
  near(rect.height, square.height * 8)
  assert.equal(await by('rulerCard').isVisible(), true)
  assert.deepEqual(await lcd.evaluate((c) => [c.width, c.height]), [600, 1024])
  assert.equal(await by('stage').evaluate((el) => el.classList.contains('large')), true)
  const region = await by('viewport').boundingBox()
  const x = region.x + region.width / 2
  const y = region.y + region.height / 2
  if (touch) {
    const session = await page.context().newCDPSession(page)
    try {
      for (let i = 0; i <= 5; i++)
        await session.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ id: 1, x: x + 10 * i, y: y + 20 * i }],
        })
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } finally {
      await session.detach()
    }
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 50, y + 100, { steps: 5 })
    await page.mouse.up()
  }
  await stable()
  assert.ok((await lcd.boundingBox()).y > rect.y + 80)
  await click('#rulerExpand')
  await stable()
  assert.equal(await by('rulerExpand').getAttribute('aria-pressed'), 'true')
  near((await lcd.boundingBox()).width, rect.width)
  await page.keyboard.press('Escape')
  assert.equal(await by('rulerExpand').getAttribute('aria-pressed'), 'false')
  await page.reload()
  await page.locator('#screen[aria-pressed=true]').waitFor()
  await click('#screen')
  await actual()
  assert.equal(await by('rulerLength').inputValue(), '400')
  assert.equal(await by('rulerConfirmed').isChecked(), true)
  await by('rulerProfile').selectOption('2')
  assert.equal(await by('rulerConfirmed').isChecked(), false)
  await by('rulerProfile').selectOption('1')
  await click('[data-aspect=drawing]')
  await click('#rulerApply')
  const panel = await lcd.boundingBox()
  near(panel.width, drawing.width * 8)
  near(panel.height, drawing.height * 8)
  await click('#rulerQuick')
  await click('[data-mode="2"]')
  await click('#rulerApply')
  await stable()
  const zoom = await lcd.boundingBox()
  near(zoom.width * dpr, 1200)
  near(zoom.height * dpr, 2048)
  near(zoom.x * dpr, Math.round(zoom.x * dpr))
  near(zoom.y * dpr, Math.round(zoom.y * dpr))
  await click('#rulerQuick')
  await click('[data-mode=fit]')
  await click('#rulerApply')
  await stable()
  assert.equal(await by('rulerCard').isVisible(), false)
  assert.equal(await by('stage').evaluate((el) => el.classList.contains('large')), false)
  assert.deepEqual(errors, [])
  await page.close()
  console.log(touch ? 'Mobile' : 'Desktop', '· calibration, reference, crop, pan, save, DPR and fit OK')
}
try {
  await check(false)
  await check(true)
} finally {
  await browser.close()
}
