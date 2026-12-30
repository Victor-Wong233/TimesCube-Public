// TimesVibe 5c0dd5cf · component bindings, return focus, persistence and empty state.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4821) + '/?preview=home'
assert.ok((await fetch(url)).ok)
const browser = await chromium.launch({ headless:true })
try {
  const page = await browser.newPage({ viewport:{width:1280, height:900} })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(7000)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('timescube:v1')))
  const press = async (...keys) => { for (const key of keys) await page.keyboard.press(key) }
  const stage = name => page.locator('#lcd[data-page="'+name+'"]').waitFor()
  await page.goto(url,{ waitUntil:'networkidle' })
  await stage('show')
  assert.equal((await saved()).face,18)
  const e='Enter', r='ArrowRight', b='Escape'
  await press(e,e,r,e,r,e)
  await stage('photoFlow')
  assert.equal((await saved()).photoBooks['coast-top'].photo,1)
  await press(r,e,e,e,r,r,e,r,e)
  await stage('photoFlow')
  assert.equal((await saved()).photoBooks['coast-left'].photo,2)
  await press(r,e,r,r,r,e,r,e)
  await stage('photoFlow')
  const selection = (await saved()).photoBooks
  assert.equal(selection['coast-right'].photo,3)
  await press(b)
  await stage('show')
  await page.reload({ waitUntil:'networkidle' })
  await stage('show')
  assert.deepEqual((await saved()).photoBooks,selection)
  await press(e,r,e,e,e,b,b,b)
  await stage('show')
  // Exercise an empty private album on an isolated LCD with the real UI modules.
  const labels = await page.evaluate(async()=>{
    const {openPhoto,photoInput,paintPhoto} = await import('/menu/photo-flow.js')
    const s={privateCounts:{'coast-top':0}}
    const c=document.createElement('canvas').getContext('2d')
    c.canvas.width=600
    c.canvas.height=1024
    const labels=[]
    c.fillText=text=>labels.push(text)
    openPhoto(s,18)
    photoInput(s,'enter')
    photoInput(s,'enter')
    paintPhoto(c,s,{privatePhotos:{'coast-top':[]}})
    return labels
  })
  assert.ok(labels.includes('还没有照片'),JSON.stringify(labels))
  assert.ok(labels.some(label=>label.includes('上传照片')))
  await page.evaluate(()=>{
    const key='timescube:v1', old=JSON.parse(localStorage.getItem(key))
    delete old.simulatorCoastDefaultApplied
    localStorage.setItem(key,JSON.stringify({...old,mode:'faces',face:3}))
  })
  await page.reload({waitUntil:'networkidle'})
  assert.equal((await saved()).face,18)
  assert.ok((await saved()).recent.split(',').includes('3'))
  await press(r,e)
  assert.equal((await saved()).face,0)
  await page.reload({waitUntil:'networkidle'})
  assert.equal((await saved()).face,0)
  assert.deepEqual(errors,[])
  console.log('Coast: three independent selections, back navigation, reload and empty upload guide OK')
} finally { await browser.close() }
