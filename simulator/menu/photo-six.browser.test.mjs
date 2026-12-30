// TimesVibe 786ed105 · rotary switching, shared albums and private photo collections.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4821) + '/?preview=home'
assert.ok((await fetch(url)).ok)
const faces = [
  [13, 'forest', 1], [12, 'coast', 600/1024], [14, 'alpine', 3/4],
  [15, 'mountain-lake', 16/9], [16, 'waterfall', 4/3], [17, 'autumn-river', 9/16],
]
const extras = ['soft-gradient','skyline','misty-meadow','courtyard-bell','cityscape','forest-dawn']
const browser = await chromium.launch({headless:true})
try {
  const page = await browser.newPage({viewport:{width:1280, height:900}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(8000)
  // Observe the actual canvas bitmap sources, including a reloaded page.
  await page.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype
    const image = proto.drawImage, rect = proto.roundRect, fill = proto.fillRect
    proto.fillRect = function(x,y,w,h) {
      if (this.canvas.id === 'lcd' && w === 600 && h === 1024)
        this.canvas.observed = {images:[],frames:[]}
      return fill.apply(this, arguments)
    }
    proto.drawImage = function(source) {
      if (source.src && /\/(gallery|round2\/wake)\//.test(source.src))
        this.canvas.observed?.images.push(new URL(source.src).pathname)
      return image.apply(this, arguments)
    }
    proto.roundRect = function(x,y,w,h) {
      if (this.canvas.id === 'lcd' && w === 600 && h === 1024)
        this.canvas.observed = {images:[],frames:[]}
      this.canvas.observed?.frames.push([w,h])
      return rect.apply(this, arguments)
    }
  })
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('timescube:v1')))
  const press = async (...keys) => { for (const key of keys) await page.keyboard.press(key) }
  const stage = name => page.locator('#lcd[data-page="'+name+'"]').waitFor()
  const show = async (id, ratio, file) => {
    await page.waitForFunction(src => {
      const c = document.querySelector('#lcd')
      return c.dataset.page === 'show' && c.dataset.quick === '' &&
        c.observed?.images.some(name => name.endsWith(src))
    }, file)
    assert.equal((await saved()).face, id)
    const [w,h] = await page.locator('#lcd').evaluate(c => c.observed.frames[0])
    assert.ok(Math.abs(w/h-ratio) < 0.0001, 'Unexpected crop for '+id)
  }
  await page.goto(url, {waitUntil:'networkidle'})
  await page.locator('#cards button').first().evaluate(b=>b.click())
  const selected = {}
  for (const [i,[id,style,ratio]] of faces.entries()) {
    if (i) {
      await press('ArrowRight')
      await page.locator('#lcd[data-quick="'+i+'"]').waitFor()
      await press('Enter')
    }
    await show(id, ratio, '/'+style+'/display.png')
    await press('Enter')
    await stage('photoFlow')
    if (id === 12) {
      await press('ArrowLeft','ArrowLeft','Enter','ArrowRight','Enter')
      await stage('show')
      assert.equal((await saved()).photoBooks[12].album,'preinstalled')
      assert.equal((await saved()).photoBooks[12].photo,null)
      await press('Enter','Enter','Enter')
    }
    const count = id === 12 ? 18 : 16
    await page.waitForFunction(n => document.querySelector('#lcd').observed?.images.length === n, count)
    const file = '/'+extras[i]+'.png'
    await press(...Array(count-1-i).fill('ArrowRight'),'Enter','Enter')
    await page.waitForFunction(src => {
      const images = document.querySelector('#lcd').observed?.images
      return images?.length === 1 && images[0].endsWith(src)
    }, file)
    await press('Escape','Enter','ArrowRight','Enter')
    await show(id,ratio,file)
    const book = (await saved()).photoBooks[id]
    assert.equal(book.photo,count-1-i)
    assert.equal(book.album,id===12?'preinstalled':'private')
    selected[id] = book
    console.log('Applied',id,style,count)
  }
  await page.reload({waitUntil:'networkidle'})
  assert.deepEqual((await saved()).photoBooks,selected)
  for (let i=faces.length-1; i>=0; i--) {
    if (i !== faces.length-1) {
      await press('ArrowLeft')
      await page.locator('#lcd[data-quick="'+i+'"]').waitFor()
    }
    await show(faces[i][0],faces[i][2],'/'+extras[i]+'.png')
  }
  assert.deepEqual(errors,[])
  console.log('Six photo faces, shared slideshow, preview, save, reload and reverse switching passed')
} finally {
  await browser.close()
}
