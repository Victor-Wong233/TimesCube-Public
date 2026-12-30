import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { stack } from '../menu/geometry.js'
import { languages, translate } from './catalog.js'

const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
assert.ok((await fetch(host)).ok)
const browser = await chromium.launch({ headless: true })
try {
  for (const width of [1280, 360]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      isMobile: width < 800,
      hasTouch: width < 800,
      reducedMotion: 'reduce',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.clock.setFixedTime(new Date(2028, 1, 29, 15, 48, 6))
    await page.goto(host+'?preview=home')
    await page.locator('#localeButton').click()
    assert.equal(await page.locator('#uiLocale').inputValue(),'zh-Hans')
    const codes = Object.keys(languages)
    for (const selector of ['#uiLocale', '#lcdLocale']) {
      assert.deepEqual(await page.locator(selector + ' option').evaluateAll((opts) => opts.map((o) => o.value)), codes)
    }
    await page.locator('#uiLocale').selectOption('fr')
    assert.equal(await page.locator('#lcdLocale').inputValue(), 'zh-Hans')
    await page.locator('#lcdLocale').selectOption('ja')
    assert.equal(await page.locator('#uiLocale').inputValue(), 'fr')
    assert.equal(await page.locator('.language-sample').getAttribute('lang'), 'ja')
    assert.match(await page.locator('.language-sample').innerText(), /文字盤/)
    await page.reload()
    await page.locator('#uiLocale').waitFor({ state: 'attached' })
    assert.equal(await page.locator('#uiLocale').inputValue(), 'fr')
    assert.equal(await page.locator('#lcdLocale').inputValue(), 'ja')
    await page.locator('#screen').click()
    await page.locator('#openContent').click()
    await page.locator('#faces').click()
    // The leap-day/menu test uses the Dusk face; photo faces open their own albums.
    await page.locator('#cards').getByTitle(translate('暮峰','fr'),{exact:true}).click()
    const checks = await page.evaluate(async (codes) => {
      await document.fonts.ready
      const el = (id) => document.getElementById(id)
      const choose = (id, code) => {
        el(id).value = code
        el(id).dispatchEvent(new Event('change'))
      }
      const lcd = el('lcd')
      const ctx = lcd.getContext('2d')
      const fill = ctx.fillText.bind(ctx)
      let lines = []
      ctx.fillText = (value, x, y, max) => {
        const size = parseFloat(ctx.font.match(/([\d.]+)px/)[1])
        const pos=ctx.getTransform().transformPoint({x,y})
        lines.push({ value: String(value), x:pos.x, y:pos.y, max, size, measured: ctx.measureText(value).width })
        fill(value, x, y, max)
      }
      const rows = []
      for (const code of codes) {
        el('faces').click()
        const original = lcd.toDataURL()
        choose('uiLocale', code)
        const identical = original === lcd.toDataURL()
        lines = []
        choose('lcdLocale', code)
        const date = lines.find(({ y }) => y === 918)?.value
        lines = []
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
        const menu = lines
        lines = []
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        await Promise.resolve()
        const face = el('cards').firstElementChild.title
        el('chamber').click()
        await Promise.resolve()
        const clips = []
        for (const target of document.querySelectorAll(
          'header, .switch-view, #dockTools, #dockTools button, .tabs, .tabs button, #props button, #scenes button, aside',
        )) {
          if (target.scrollWidth > target.clientWidth + 1 || (target.scrollHeight > target.clientHeight + 1 && target.tagName !== 'ASIDE')) {
            clips.push(target.id || target.tagName)
          }
        }
        if (document.documentElement.scrollWidth > innerWidth) clips.push('page')
        const copy = []
        for (const id of ['guide', 'about']) {
          el(id).click()
          await Promise.resolve()
          copy.push(el('details').textContent)
          el('details').close()
        }
        rows.push({ code, date, face, identical, menu, clips, copy })
      }
      return rows
    }, codes)
    for (const { code, date, face, identical, menu, clips, copy } of checks) {
      const key = code + ' · ' + width
      assert.ok(identical, 'UI changed LCD pixels ' + key)
      assert.ok(date?.includes('29'), key)
      assert.equal(face, translate('方寸时光', code), key)
      assert.deepEqual(clips, [], key)
      const entries=menu.filter(line=>line.max===255)
      assert.equal(entries.length,5,key)
      for(const {y,name} of stack(0)){
        const entry=entries.find(line=>Math.abs(line.y-y)<0.01)
        assert.equal(entry?.value,translate(name,code),key)
        assert.ok(entry.size>=18 && entry.measured<=entry.max+1,key+' '+JSON.stringify(entry))
      }
      if (!['zh-Hans', 'zh-Hant', 'ja'].includes(code)) assert.doesNotMatch(copy.join(''), /\p{Script=Han}/u, key)
    }

    // A local photo can have exactly the same name as a built-in face.
    const image = await page.locator('#lcd').evaluate((canvas) => canvas.toDataURL().split(',')[1])
    await page.locator('#files').setInputFiles({ name: '星环.png', mimeType: 'image/png', buffer: Buffer.from(image, 'base64') })
    await page.locator('#cards[data-imported=true] button').first().waitFor()
    await page.locator('#localeButton').click()
    await page.locator('#uiLocale').selectOption('en')
    assert.equal(await page.locator('#cards button').first().getAttribute('title'), '星环')
    assert.equal(await page.locator('#cards button span').first().textContent(), '星环')
    assert.deepEqual(errors, [])
    console.log(width, '· 19 languages · UI, LCD, saved state, dates, menu, guides, file names and layout OK')
    await page.close()
  }
} finally {
  await browser.close()
}
