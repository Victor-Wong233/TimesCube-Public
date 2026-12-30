// Check painted coordinates independently of the layout implementation.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'

const origin = 'http://127.0.0.1:' + (process.env.TIMESCUBE_PORT || 4820)
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage()
    // Use the dev server modules on an isolated canvas without mounting the workbench.
    await page.route(origin + '/layout-probe', route => route.fulfill({contentType:'text/html',body:'<!doctype html><canvas width="600" height="1024"></canvas>'}))
    await page.goto(origin + '/layout-probe')
    const rows = await page.evaluate(async () => {
      const { createState } = await import('/model.js')
      const { openPhoto, paintPhoto } = await import('/menu/photo-flow.js')
      const { paintLibrary } = await import('/menu/library.js')
      const { paintMenu } = await import('/menu/paint.js')
      const { asset, glassRoot, icons } = await import('/menu/vibe.js')
      const circle = glassRoot + 'revision/header-circle.png'
      const arrow = icons + 'action/40/back-secondary.png'
      for(let i=0; i<200 && (!asset(circle) || !asset(arrow)); i++)
        await new Promise(resolve => setTimeout(resolve,20))
      const c = document.querySelector('canvas').getContext('2d')
      let current
      const draw = c.drawImage.bind(c), text = c.fillText.bind(c)
      c.drawImage = (img,x,y,w,h,...rest) => {
        if (img === asset(circle)) current.circle = [x + w * 56/112, y + h * 52/128]
        if (img === asset(arrow)) current.arrow = [x + w/2, y + h/2]
        draw(img,x,y,w,h,...rest)
      }
      c.fillText = (value,x,y,width) => {
        const point = c.getTransform().transformPoint({x,y})
        if (point.y > 960 && c.textAlign === 'center' && value)
          current.footer.push([point.x,Math.round(point.y*10)/10,width])
        text(value,x,y,width)
      }
      const result = []
      function check(name, paint) {
        current = { name, footer:[] }
        paint()
        result.push(current)
      }
      const s = createState()
      const art = {samples:[]}
      s.page='group'
      s.cursor=1
      check('albums', () => paintLibrary(c,s,art))
      for(const album of ['device','favs','all']) {
        s.album=album
        openPhoto(s,-1)
        check(album, () => paintPhoto(c,s,art))
      }
      for(const id of [12,13,14,15,16,17]) {
        openPhoto(s,id)
        check('face-'+id, () => paintPhoto(c,s,art))
        if(id===12){
          s.photoFlow.covers=false
          check('shared-photos', () => paintPhoto(c,s,art))
        }
      }
      for (const cursor of [2,3,4]) {
        s.page='group'
        s.cursor=cursor
        check('group-'+cursor, () => paintMenu(c,s))
      }
      s.page='bindingCode'
      check('binding', () => paintMenu(c,s))
      return result
    })
    for (const row of rows) {
      assert.deepEqual(row.arrow,[57,61],row.name+' back arrow')
      assert.deepEqual(row.circle,row.arrow,row.name+' material centre')
      assert.deepEqual(row.footer,[[300,979.2,540]],row.name+' single footer')
    }
    console.log(engine.name(), rows.length, 'pages · back arrow, material and footer alignment OK')
  } finally {
    await browser.close()
  }
}
