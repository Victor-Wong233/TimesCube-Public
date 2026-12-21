import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'

const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/?preview=lights'
assert.ok((await fetch(host)).ok, host)
const colors = ['青紫', '琥珀', '暖白', '冷白', '薄荷', '冰蓝', '薰衣草', '樱粉']
const effects = ['呼吸', '渐变', '流光', '彩虹', '追光', '潮汐', '星闪', '极光']
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({ headless: true })
  try {
    const page = await browser.newPage({
      viewport: { width: 744, height: 1133 },
      isMobile: true,
      hasTouch: true,
    })
    page.setDefaultTimeout(12000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const q = (selector) => page.locator(selector)
    const key = (op) => q('#keyDeck [data-op="' + op + '"]')
    const press = async (...keys) => {
      for (const k of keys) await page.keyboard.press(k)
    }
    const wait = (name, index) =>
      q(
        '#lcd[data-menu-cursor="2"][data-page="' +
          name +
          '"]' +
          (index == null ? '' : '[data-focus="' + index + '"]'),
      ).waitFor({ state: 'attached' })
    const group = (index) => wait('group', index)
    const label = async (value) => assert.equal(await q('#rgbLabel').textContent(), value)
    const sample = () => q('#rgbSample i').evaluateAll((els) => els.map((el) => el.style.backgroundColor))
    const changing = async () => {
      const frame = await sample()
      await page.waitForFunction(
        (initial) =>
          [...document.querySelectorAll('#rgbSample i')].some(
            (el, i) => el.style.backgroundColor !== initial[i],
          ),
        frame,
      )
    }
    const checked = async (id, value) => assert.equal(await q('#' + id).isChecked(), value, id)
    const brightness = async (id) => Number(await q('#' + id).inputValue())
    const adjust = async (name, index) => {
      const initial = await brightness(name)
      await press('Enter')
      await wait(name)
      await press('ArrowLeft', 'Enter')
      await group(index)
      assert.equal(await brightness(name), initial - 5)
    }
    await page.goto(host)
    await group(0)
    await q('#openLight').tap()
    await q('#screenBrightness').waitFor()
    assert.deepEqual(
      await q('#lightPanel .lights:not(.base-lights) [type=range]').evaluateAll((els) =>
        els.map((el) => el.id),
      ),
      ['screenBrightness'],
    )
    assert.equal(await q('#top, #bottom').count(), 0)
    await checked('light', true)
    await checked('baseLight', true)
    await label('静态灯光 · 青紫')
    const original = await sample()
    assert.equal(original.length, 4)
    assert.ok(original.every(Boolean))
    await adjust('screenBrightness', 0)
    await press('ArrowDown', 'Enter')
    await wait('screenColor')
    const swatch = () => q('#colors [aria-pressed="true"]').getAttribute('title')
    const before = await swatch()
    await press('ArrowDown', 'Enter')
    await group(1)
    assert.notEqual(await swatch(), before)
    await press('ArrowDown', 'Enter')
    await group(2)
    await checked('baseLight', false)
    await checked('light', true)
    await press('Enter')
    await checked('baseLight', true)

    await press('ArrowDown', 'Enter')
    await wait('baseMode', 0)
    await press('Enter')
    await group(3)
    await press('ArrowDown')
    async function exercise(mode, names) {
      for (let i = 1; i <= names.length; i++) {
        await press('Enter')
        await wait('baseEffect', i - 1)
        await press('ArrowDown')
        await wait('baseEffect', i % names.length)
        await label(mode + ' · ' + names[i - 1])
        await press('Enter')
        await group(4)
        await label(mode + ' · ' + names[i % names.length])
        if (names === colors && i === 1) assert.notDeepEqual(await sample(), original)
        if (names === effects) await changing()
      }
    }
    await exercise('静态灯光', colors)
    assert.deepEqual(await sample(), original)
    await key('lamp').tap()
    await label('静态灯光 · 琥珀')
    await press('ArrowUp', 'Enter', 'ArrowDown', 'Enter')
    await group(3)
    await label('动态灯效 · 呼吸')
    await press('ArrowDown')
    await exercise('动态灯效', effects)
    await key('lamp').click()
    await label('动态灯效 · 渐变')
    await press('Enter', 'ArrowDown', 'Escape')
    await group(4)
    await label('动态灯效 · 渐变')
    await press('ArrowDown')
    await adjust('baseBrightness', 5)
    await press('ArrowUp', 'Enter')
    await wait('baseEffect', 1)
    // Holding must toggle once. Releasing must not advance to a different effect.
    await key('lamp').click({ delay: 1050 })
    await checked('baseLight', false)
    await label('动态灯效 · 渐变')
    await page.keyboard.down('l')
    await page.waitForTimeout(1050)
    await checked('baseLight', true)
    await page.keyboard.down('l')
    await page.keyboard.up('l')
    await checked('baseLight', true)
    await label('动态灯效 · 渐变')
    await press('l')
    await label('动态灯效 · 流光')
    await wait('baseEffect', 2)

    const level = await brightness('screenBrightness')
    await key('side').tap()
    await checked('light', false)
    await checked('baseLight', true)
    await wait('baseEffect', 2)
    await q('#keyDeck [data-op="dim"][data-steps="1"]').tap()
    await checked('light', true)
    assert.equal(await brightness('screenBrightness'), level + 5)
    await wait('baseEffect', 2)
    await press('Escape')
    await group(4)
    await press('ArrowUp', 'Enter', 'ArrowUp', 'Enter')
    await group(3)
    await label('静态灯光 · 琥珀')
    await press('Enter', 'ArrowDown', 'Enter')
    await label('动态灯效 · 流光')
    assert.deepEqual(errors, [])
    console.log(engine.name(), '· lighting menu, 16 options, mode memory, hold, touch and wake OK')
  } finally {
    await browser.close()
  }
}
