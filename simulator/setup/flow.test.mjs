import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createState, input, startSetup, tapDisplay, tick} from '../model.js'
import {languages, translate} from '../locale/catalog.js'
import {choices, entries, settings, rows, targetAt, freeSpace} from '../menu/geometry.js'
import {provision, setupView} from './flow.js'

const enter = s => input(s, 'enter')
const back = s => input(s, 'back')
const turn = (s, n) => input(s, 'turn', n)
function open(s, route) {
  s.page = 'group'
  s.cursor = 4
  s.choice = entries(s).findIndex(([, key]) => key === route)
  assert.ok(s.choice >= 0)
  return enter(s)
}

test('First use offers Wi-Fi and skip only, without reusing old account flags', () => {
  const s = createState({wifi:'Studio',bound:true,google:true,microsoft:true,calendarSource:'google', temperature:90})
  for (const key of ['wifi','bound','google','microsoft','calendarSource','temperature']) assert.ok(!(key in s))
  startSetup(s)
  back(s)
  assert.equal(s.setup.step,'language')
  turn(s, 1)
  assert.equal(enter(s), 'zh-Hant')
  assert.deepEqual(setupView(s).actions.map(r=>r.kind),['addNetwork','binding','skip'])
  tapDisplay(s,300,333)
  assert.equal(s.setup.step,'list')
  enter(s)
  tick(s,Date.now()+60000)
  assert.deepEqual(s.setup.results.map(r=>r[0]), ['Divoom','Home-5G','Cafe-Free','Office-Enterprise'])
  turn(s,4)
  enter(s)
  assert.equal(s.feedback,'网络安全模式不兼容')
  back(s)
  back(s)
  assert.equal(s.setup.step,'language')
  tapDisplay(s,300,236)
  tapDisplay(s,300,465)
  assert.ok(s.welcomed && s.page==='show')
  open(s, 'wifi')
  assert.equal(setupView(s).actions.length, 2)
  enter(s)
  back(s)
  tapDisplay(s,57,61)
  assert.equal(entries(s)[s.choice][1], 'wifi')
})

test('15 settings rows share scroll and touch geometry and all labels have 19 languages', () => {
  const s = createState()
  s.page = 'group'
  s.cursor = 4
  assert.deepEqual(settings.map(([,items])=>items.length),[3,2,6,4])
  assert.deepEqual(entries(s).map(r=>r[1]),['screenBrightness','slideshow','night','wifi','appWifi','dateTime','windUnit','tempUnit','language','pcStudio','pixelGrid','about','bindingCode','resetSettings','clearStorage'])
  for (const [i,[name,route]] of entries(s).entries()) {
    s.choice = i
    const r = rows(s).find(row=>row.active)
    assert.ok(r.y>=110 && r.y+r.h<=944, name)
    assert.equal(targetAt(s,300,r.y+33),i)
    for (const code of Object.keys(languages)) {
      if (!['zh-Hans','zh-Hant','ja'].includes(code)) assert.doesNotMatch(translate(name,code),/\p{Script=Han}/u)
    }
    tapDisplay(s,300,r.y+33)
    if (route==='pixelGrid') { assert.equal(s.pixelGrid, false); continue }
    assert.equal(s.page,['wifi','appWifi'].includes(route)?'setup':route)
    back(s)
    assert.deepEqual([s.page,s.choice],['group',i])
  }
})

test('Preferences, unit editing, brightness and About share live device state', () => {
  const s = createState()
  open(s,'windUnit')
  assert.deepEqual(choices(s),['m/s','km/h','mph','kt'])
  turn(s,2)
  back(s)
  assert.equal(s.windUnit,0)
  open(s,'windUnit')
  turn(s,-1)
  enter(s)
  open(s,'tempUnit')
  turn(s,1)
  enter(s)
  open(s,'screenBrightness')
  turn(s,1)
  back(s)
  assert.equal(s.pixelGrid, true)
  open(s,'pixelGrid')
  open(s,'about')
  assert.deepEqual(choices(s),['可用空间','自动更新'])
  assert.equal(freeSpace(s),'500 MB')
  s.importBytes=12345678
  assert.equal(freeSpace(s),'487.65 MB')
  s.importBytes=550000000
  assert.equal(freeSpace(s),'0 MB')
  tapDisplay(s,505,224)
  const r=createState(s)
  assert.deepEqual([r.screenBrightness,r.windUnit,r.tempUnit,r.pixelGrid,r.autoUpdate],[60,3,1,false,false])
  assert.equal(freeSpace(r),'500 MB')
})

test('Reset and clear default to cancel. Reset keeps content, clear keeps settings and built-ins', () => {
  const s=createState({welcomed:true,nightOn:true,downloads:64,face:6,autoUpdate:false,favorites:65})
  s.importCount=3
  s.importBytes=5000000
  for (const route of ['resetSettings','clearStorage']) {
    open(s,route)
    assert.equal(s.choice,0)
    enter(s)
    open(s,route)
    turn(s,1)
    back(s)
    assert.deepEqual([s.importCount,s.downloads,s.nightOn,s.autoUpdate],[3,64,true,false])
  }
  open(s,'resetSettings')
  turn(s,1)
  enter(s)
  assert.deepEqual([s.setup.step,s.welcomed,s.importCount,s.downloads,s.nightOn,s.autoUpdate],['language',false,3,64,false,true])
  enter(s)
  turn(s,1)
  enter(s)
  s.nightOn=true
  s.face=6
  open(s,'clearStorage')
  tapDisplay(s,428,589)
  assert.deepEqual([s.page,s.importCount,s.downloads,s.face,s.favorites,s.nightOn],['group',0,0,0,1,true])
  assert.equal(freeSpace(s),'500 MB')
})

test('Wi-Fi scenarios use isolated fixtures, support long lists, no results, cancel and reconnect', () => {
  const s = createState()
  open(s,'wifi')
  s.scanCount = 0
  enter(s)
  enter(s)
  tick(s, Date.now()+1000)
  assert.deepEqual(s.setup.results,[])
  s.scanCount = 36
  enter(s)
  tick(s,Date.now()+1000)
  turn(s,36)
  assert.equal(setupView(s).actions[36].key,'Nearby-WiFi-32')
  assert.equal(setupView(s).actions[36].hidden,false)
  turn(s,-33)
  enter(s)
  assert.equal(s.setup.step,'detail')
  turn(s,1)
  enter(s)
  tick(s,Date.now()+2000)
  assert.equal(s.networkName,'Cafe-Free')
  enter(s)
  assert.deepEqual(setupView(s).actions.map(r=>r.kind),['current','search'])
  enter(s)
  tick(s,Date.now()+1500)
  assert.equal(setupView(s).actions.filter(r=>r.key==='Cafe-Free').length,1)
  turn(s,1)
  enter(s)
  assert.equal(s.setup.step,'detail')
  for(let i=0;i<8;i++) tapDisplay(s,50,295)
  tapDisplay(s,510,192)
  tick(s,Date.now()+2000)
  assert.equal(s.networkName,'Divoom')
  assert.equal(createState(s).networkName,'Divoom')
  assert.equal(createState(s).scanCount,4)
  const first = createState()
  startSetup(first)
  enter(first)
  provision(first,'Divoom')
  assert.equal(first.setup.step,'success')
  const start=first.setup.started
  turn(first,1)
  enter(first)
  back(first)
  tapDisplay(first,57,61)
  tick(first,start+2999)
  assert.equal(first.setup.step,'success')
  assert.deepEqual(setupView(first).actions,[])
  tick(first,start+3000)
  assert.ok(first.welcomed && first.page === 'show')
})

test('APP配网等待外部结果，返回不影响原网络',()=>{
  const s=createState({networkName:'Home-5G'})
  open(s,'appWifi')
  enter(s)
  assert.equal(s.setup.step,'appWifi')
  back(s)
  assert.equal(s.networkName,'Home-5G')
  open(s,'appWifi')
  provision(s,'Divoom')
  assert.equal(s.setup.step,'success')
  assert.equal(s.networkName,'Divoom')
})
