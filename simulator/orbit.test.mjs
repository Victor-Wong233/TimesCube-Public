import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const host = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820) + '/'
const response = await fetch(host)
assert.ok(response.ok && (await response.text()).includes('TimesCube'), '请先启动 TimesCube 模拟器')

async function drag(page, touch, x, y, dx, dy) {
  if (!touch) {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 10 })
    await page.mouse.up()
    return
  }
  // Chromium 单指触摸序列，同时验证浏览器没有把滑动交给页面滚动。
  const session = await page.context().newCDPSession(page)
  try {
    for (let i = 0; i <= 10; i++) {
      await session.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ id: 1, x: x + (dx * i) / 10, y: y + (dy * i) / 10 }],
      })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } finally {
    await session.detach()
  }
}

async function verify(browser, touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: touch,
    hasTouch: touch,
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(15000)
  const product = page.locator('#product[data-ready="true"]')
  const button = (id) => page.locator('#' + id)
  const press = (id) => (touch ? button(id).tap() : button(id).click())
  const pose = () => product.evaluate(({ dataset }) => [+dataset.yaw, +dataset.pitch])
  const waitPose = ([yaw, pitch]) =>
    page.waitForFunction(
      ([yaw, pitch]) => {
        const d = document.querySelector('#product').dataset
        return +d.yaw === yaw && +d.pitch === pitch
      },
      [yaw, pitch],
    )
  await page.clock.setFixedTime(new Date('2026-12-17T10:08:00+08:00'))
  await page.goto(host+'?preview=home')
  await page.waitForSelector('#screen[aria-pressed=true]')
  await page.locator('#orbit').click()
  await product.waitFor()
  assert.equal(await button('orbit').getAttribute('aria-pressed'), 'true')
  const start = await pose()
  assert.deepEqual(start, [0, 0], '3D 整机默认正面')
  assert.equal(await button('view3d').inputValue(), 'front')
  const rect = await product.boundingBox()
  const before = await product.screenshot()
  const scroll = await page.evaluate(() => scrollY)
  await drag(
    page,
    touch,
    rect.x + rect.width / 2,
    rect.y + rect.height / 2,
    Math.min(110, rect.width / 4),
    -Math.min(74, rect.height / 5),
  )

  const checkPose = (home) =>
    page.waitForFunction(
      ({ start, home }) => {
        const { yaw, pitch } = document.querySelector('#product').dataset
        const horizontal = Math.abs(((Number(yaw) - start[0] + 540) % 360) - 180)
        const vertical = Math.abs(Number(pitch) - start[1])
        return home ? horizontal < 0.5 && vertical < 0.5 : horizontal > 2 && vertical > 2
      },
      { start, home },
    )
  await checkPose(false)
  assert.equal(await button('lcd').getAttribute('data-quick'), '', '旋转模型不应开始表盘预览')
  assert.equal(await button('view3d').inputValue(), '', '自由旋转后清除预设视角')
  assert.equal(await page.evaluate(() => scrollY), scroll, '拖动模型时页面发生了滚动')
  assert.ok(!before.equals(await product.screenshot()), '拖动后画面未更新')
  const rotated = await pose()
  await press('whole')
  await product.waitFor()
  await waitPose([0, 0])
  await press('orbit')
  await waitPose(rotated)
  await press('home3d')
  await checkPose(true)
  assert.equal(await button('view3d').inputValue(), 'front')
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2
  if (touch) {
    const session = await page.context().newCDPSession(page)
    try {
      for (const distance of [35, 50, 60]) {
        await session.send('Input.dispatchTouchEvent', {
          type: distance === 35 ? 'touchStart' : 'touchMove',
          touchPoints: [
            { id: 1, x: x - distance, y },
            { id: 2, x: x + distance, y },
          ],
        })
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } finally {
      await session.detach()
    }
  } else {
    await page.mouse.move(x, y)
    await page.mouse.wheel(0, -200)
  }
  await page.waitForFunction(() => parseInt(document.querySelector('#magnification').textContent) > 110)
  await press('magnification')
  await page.waitForFunction(() => document.querySelector('#magnification').textContent === '100%',null,{timeout:3000})
  await button('view3d').selectOption('side')
  await waitPose([90, 0])
  assert.equal(await button('view3d').inputValue(), 'side')
  await button('view3d').selectOption('front')
  await waitPose([0, 0])
  // Open the focused faces, check its actions and return to the watch.
  const click = (y) => (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  await click(y)
  await page.locator('#lcd[data-page=photoFlow]').waitFor({state:'attached'})
  await page.keyboard.press('Escape')
  await page.locator('#lcd[data-page=show]').waitFor({state:'attached'})
  await page.locator('#cards').getByTitle('暮峰',{exact:true}).evaluate(button => button.click())
  await click(y)
  await page.locator('#lcd[data-page=menu]').waitFor({state:'attached'})
  await click(y)
  await click(y)
  await page.locator('#lcd[data-page=faceActions]').waitFor({state:'attached'})
  await page.keyboard.press('Enter')
  await press('openContent')
  await page.locator('#faces[aria-pressed=true]').waitFor()

  // Compare the device, excluding overlaid tabs, hints and camera controls.
  const deviceShot = async () => {
    await page.mouse.move(1, 1)
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    )
    const w = Math.round(rect.height * 0.5)
    const h = Math.round(rect.height * 0.9)
    return page.screenshot({ clip: { x: x - w / 2, y: y - h / 2, width: w, height: h } })
  }
  const front = await deviceShot()
  await press('whole')
  assert.equal(await button('whole').getAttribute('aria-pressed'), 'true')
  await product.waitFor()
  await waitPose([0, 0])
  assert.ok(front.equals(await deviceShot()), '正面与 3D 整机的正视画面不同')
  const face = () => page.locator('#cards [aria-pressed=true]').innerText()
  const first = await face()
  const next = await page.locator('#cards button').evaluateAll(items => (items.findIndex(item=>item.getAttribute('aria-pressed')==='true')+1)%items.length)
  await drag(page, touch, x, y, -Math.min(90, rect.width / 4), 0)
  await page.locator('#lcd[data-page="show"][data-quick="'+next+'"]').waitFor({ state: 'attached' })
  assert.equal(await face(), first, '正面横滑应先预览')
  await page.clock.setFixedTime(new Date('2026-12-17T10:08:00.160+08:00'))
  await page.waitForFunction((label) => {
    const current = document.querySelector('#cards [aria-pressed=true]')
    return current && current.innerText !== label
  }, first)
  assert.notEqual(await face(), first, '正面横滑应切换表盘')
  assert.ok(!front.equals(await deviceShot()), '正面横滑后屏幕内容应更新')
  assert.deepEqual(await pose(), [0, 0], '正面横滑不应旋转模型')
  for (const id of ['screen', 'layers', 'orbit']) {
    await press(id)
    assert.equal(await button(id).getAttribute('aria-pressed'), 'true', id)
  }
  await product.waitFor()
  assert.deepEqual(errors, [])
  await page.close()
  console.log(touch ? '通过 Chromium 手机触摸模拟、复位和视图切换' : '通过桌面鼠标旋转、复位和视图切换')
}

const browser = await chromium.launch({ headless: true })
try {
  await verify(browser, false)
  await verify(browser, true)
  const page = await browser.newPage()
  await page.route('**/models/TimesCube.glb', (route) => route.abort())
  await page.goto(host+'?preview=home')
  await page.locator('#screen[aria-pressed=true]').waitFor()
  await page.waitForSelector('#orbit:disabled')
  assert.equal(await page.locator('#screen').getAttribute('aria-pressed'),'true')
  await page.locator('#whole').click()
  await page.locator('#whole[aria-pressed=true]').waitFor()
  assert.ok(await page.locator('#orbit').isDisabled())
  await page.close()
  console.log('通过模型缺失时的正面视图回退')
} finally {
  await browser.close()
}
