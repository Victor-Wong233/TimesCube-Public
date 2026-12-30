import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { features, groups } from './catalog.js'
import { readFile } from 'node:fs/promises'

const base = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
assert.ok((await fetch(base)).ok)
const browser = await chromium.launch({ headless: true })
try {
  for (const width of [1366, 390, 320]) {
    const phone = width < 800
    const page = await browser.newPage({
      viewport: { width, height: phone ? 844 : 860 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: phone ? 'reduce' : 'no-preference',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400 && !r.url().includes('/chamber-video/')) errors.push(r.url())
    })
    page.setDefaultTimeout(18000)
    const q = (s) => page.locator(s).first()
    const click = (sel) => (phone ? q(sel).tap() : q(sel).click())
    const act = (id) => click('#reviewRoom [data-action="' + id + '"]')
    await page.goto(base + '?review=map&feature=face.browse')
    await q('#tcDetail').waitFor()
    assert.equal(await page.locator('.nt-links button').count(), features.length)
    assert.equal(await q('.nt-links [aria-pressed=true]').getAttribute('data-feature'), 'face.browse')
    assert.deepEqual(await page.locator('.nt-device summary strong').allTextContents(),
      ['我的表盘', '相簿管理', '灯光控制', '实用工具', '设备设置'])
    assert.match(await q('.nt-start').textContent(), /配网/)
    assert.match(await q('.nt-extra').textContent(), /空间舱/)
    await click('[data-nav=none]')
    assert.equal(await page.locator('[data-route][open]').count(),0)
    await click('[data-nav=all]')
    assert.equal(await page.locator('[data-route][open]').count(), groups.length)
    assert.deepEqual(await page.locator('.nt-links button').evaluateAll(nodes=>nodes.map(n=>n.dataset.feature).sort()),features.map(f=>f.id).sort())
    const state = () => page.evaluate(() => localStorage.getItem('timescube:v1'))
    const initial = await state()
    await act('wire')
    await click('#wireDeck [data-op="turn"][data-steps="1"]')
    await q('#tcMock canvas[data-page="show"][data-quick="8"]').waitFor()
    await click('#wireDeck [data-op="enter"]')
    const lcd = () => q('#tcMock canvas')
    const checkPage = async value => {
      await q('#tcMock canvas[data-page="' + value + '"]').waitFor({timeout: 2000})
    }
    await q('#tcMock canvas[data-page="show"][data-quick=""]').waitFor()
    await click('#wireDeck [data-op="enter"]')
    await checkPage('menu')
    const moving = await page.evaluate(() => {
      const turn = n => document.querySelector('#wireDeck [data-op="turn"][data-steps="'+n+'"]').click()
      turn(1)
      const active = document.querySelector('#tcMock canvas').dataset.menuSettled === 'false'
      turn(-1)
      return active
    })
    assert.equal(moving,!phone)
    await q('#tcMock canvas[data-menu-settled=true]').waitFor()
    const rect = await lcd().boundingBox()
    const position = { x: rect.width / 2, y: rect.height * (512 + 264) / 1024 }
    if (phone) await lcd().tap({position})
    else await lcd().click({position})
    await checkPage('group')
    await click('#wireDeck [data-op="enter"]')
    assert.match(await q('#tcSteps').textContent(), /屏幕光/)
    await click('#wireDeck [data-op="back"]')
    await click('#wireDeck [data-op="back"]')
    await click('#wireDeck [data-op="back"]')
    assert.equal(await state(), initial)
    const start = id => q('#wireFeature').selectOption(id)
    const send = (op, n=1) => click('#wireDeck [data-op="' + op + '"][data-steps="' + (op === 'turn' ? n : 0) + '"]')
    await start('setup.skip')
    await checkPage('setup')
    await send('enter')
    await send('turn')
    await send('turn')
    await send('enter')
    await checkPage('show')
    await send('enter')
    await checkPage('menu')
    if (!phone) {
      // Switch all entry points in one browser task. A fresh select is built
      // on each change, and the new history and preview must be present.
      const visited = await page.evaluate(() => {
        const by = id => document.getElementById(id)
        return Array.from(by('wireFeature').options, ({value}) => {
          const selector = by('wireFeature')
          selector.value = value
          selector.dispatchEvent(new Event('change', {bubbles:true}))
          return by('tcSteps').textContent && by('tcMock').firstChild ? by('wireFeature').value : null
        })
      })
      assert.deepEqual(visited, features.map(f => f.id))
      await start('photo.gallery')
      for (const stage of ['grid','actions']) {
        await send('enter')
        await q('#tcMock canvas[data-page="photoFlow"][data-photo-stage="'+stage+'"]').waitFor()
      }
      await send('enter')
      await checkPage('show')
      await start('utility.stopwatch')
      await send('enter')
      assert.match(await q('#tcSteps').textContent(), /运行中/)
      await send('enter')
      assert.match(await q('#tcSteps').textContent(), /已暂停/)
    }
    await start('face.browse')
    assert.equal(await state(), initial)
    await act('keys')
    const branches = page.locator('.km-branches details[open]')
    assert.equal(await branches.count(), 7)
    await click('[data-expand=none]')
    assert.equal(await branches.count(), 0)
    await click('#wireDeck [data-op="enter"]')
    assert.equal(await branches.count(), 1)
    assert.match(await branches.innerText(), /主旋钮 · 按压/)
    await click('#wireDeck [data-op="back"]')
    await click('[data-expand=all]')
    assert.equal(await branches.count(), 7)
    await act('rules')
    assert.equal(await page.locator('.tc-rules h3').count(), 4)
    await act('checks')
    await click('[data-state=issue]')
    const note = 'Test <script>fail()</script> & 100%'
    await q('#tcNotes').fill(note)
    await q('#tcSource').selectOption('unit')
    assert.equal(await q('#tcNotes').inputValue(), '')
    await q('#tcSource').selectOption('sim')
    assert.equal(await q('#tcNotes').inputValue(), note)
    await page.reload()
    await q('#tcNotes').waitFor()
    assert.equal(await q('#tcNotes').inputValue(), note)
    for (const action of ['export', 'report']) {
      const [download] = await Promise.all([page.waitForEvent('download'), act(action)])
      const s = await readFile(await download.path(), 'utf8')
      if (action === 'export') {
        const data = JSON.parse(s)
        assert.equal(data.records['face.browse/sim'].note, note)
        assert.equal(data.features.length, features.length)
      } else {
        assert.doesNotMatch(s, /<script>/)
        assert.match(s, /&lt;script&gt;/)
      }
    }
    await act('live')
    await q('#caseReturn').waitFor()
    await click('#next')
    await click('#caseReturn')
    await q('#tcNotes').waitFor()
    assert.equal(await state(), initial)
    await act('close')
    await q('#screen[aria-pressed=true]').waitFor()
    await click('#orbit')
    await q('#product[data-ready=true]').waitFor()
    if (!phone) {
      // Trial navigation must not steal the previous detail view or leave the test chart over the menu.
      await q('#view3d').selectOption('handle')
      await q('#product[data-settled=handle]').waitFor()
      await click('#plus3d')
      await click('#review')
      await act('map')
      await click('[data-feature="tool.camera"]')
      await act('live')
      await q('#product[data-settled=home]').waitFor()
      await click('#caseReturn')
      await act('close')
      await q('#product[data-settled=handle]').waitFor()
      assert.equal(await q('#magnification').textContent(), '115%')
      await click('#rulerButton')
      await click('[data-mode="2"]')
      await click('#rulerTest')
      await click('#rulerApply')
      const chart = q('#rulerCard')
      await chart.waitFor()
      const before = await chart.boundingBox()
      await click('#review')
      await act('map')
      await click('[data-feature="nav.menu"]')
      await act('live')
      assert.equal(await chart.isVisible(), false)
      await click('#caseReturn')
      await act('close')
      await chart.waitFor()
      assert.equal((await chart.boundingBox()).height, before.height)
      await click('#orbit')
    }
    if (phone) await click('#openKeys')
    assert.ok(await q('#keyDeck').isVisible())
    await click('#keyDeck [data-op="dim"][data-steps="1"]')
    assert.equal(await q('#screenBrightness').inputValue(), '60')
    assert.equal(await q('#keyDeck output').innerText(), '60%')
    await click('#keyDeck [data-op="power"]')
    await click('#keyDeck [data-op="dim"][data-steps="1"]')
    assert.equal(await q('#screenBrightness').inputValue(), '60')
    await click('#keyDeck [data-op="enter"]')
    if (phone) {
      await page.evaluate(() => scrollTo(0, 0))
      assert.ok(await q('#keyDeck').evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight + 1))
      await click('#moreTools')
      await click('#guide')
      await q('#details[open]').waitFor()
      await click('#details .close')
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.deepEqual(errors, [])
    console.log('通过 ' + width + ' px 功能图、交互草图、按键、分环境证据与报告、偏好隔离')
    await page.close()
  }
} finally {
  await browser.close()
}
