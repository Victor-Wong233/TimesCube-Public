import * as T from 'three'
import { figurine, plant, island } from './objects.js'
import { shark } from './shark.js'
import { presets } from './model.js'

function floorLight(c, color, power) {
  c.save()
  c.translate(300, 925)
  c.scale(1, 0.19)
  const g = c.createRadialGradient(0, 0, 2, 0, 0, 291)
  g.addColorStop(0, '#091218b8')
  g.addColorStop(0.66, '#132731b8')
  g.addColorStop(
    0.84,
    color +
      Math.round(power * 196)
        .toString(16)
        .padStart(2, '0'),
  )
  g.addColorStop(1, '#05070900')
  c.fillStyle = g
  c.fillRect(-300, -300, 600, 600)
  c.globalAlpha = power
  for (const r of [233, 252, 275]) {
    c.lineWidth = r === 252 ? 6 : 2
    c.strokeStyle = color
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.stroke()
  }
  c.restore()
}
function water(c, t, green) {
  const rgb = green ? '95,239,158' : '80,205,255'
  const grad = c.createLinearGradient(0, 0, 0, 1024)
  grad.addColorStop(0, 'rgba(' + rgb + ',.30)')
  grad.addColorStop(0.4, green ? '#0a664c49' : '#00669769')
  grad.addColorStop(1, '#04173a0e')
  c.fillStyle = grad
  c.fillRect(0, 0, 600, 1024)
  for (let i = 0; i < 11; i++) {
    const x = i * 95 - 50 + Math.sin(t * 0.41 + i) * 22
    const ray = c.createLinearGradient(x, 0, x - 130, 620)
    ray.addColorStop(0, 'rgba(' + rgb + ',.10)')
    ray.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.fillStyle = ray
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x + 38 + 29 * Math.sin(i), 0)
    c.lineTo(x - 125, 620)
    c.lineTo(x - 300, 620)
    c.fill()
  }
  for (let i = 0; i < 78; i++) {
    const x = ((i * 359) % 600) + Math.sin(t * 0.51 + i) * 13,
      y = 1024 - ((i * 367 + t * (10 + (i % 31))) % 1024)
    c.beginPath()
    c.arc(x, y, 1 + (i % 4), 0, Math.PI * 2)
    c.strokeStyle = 'rgba(' + rgb + ',.43)'
    c.fillStyle = 'rgba(' + rgb + ',.52)'
    if (i % 3 === 0 && !green) c.stroke()
    else c.fill()
  }
}

export function createChamber() {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(600, 1024, false)
  const world = new T.Scene()
  const camera = new T.OrthographicCamera(-300, 300, 512, -512, 1, 3000)
  camera.position.z = 1200
  const sky = new T.HemisphereLight(0xd8eeff, 0x8a7b8d, 1.25)
  const key = new T.DirectionalLight(0xfff4e8, 2.1)
  key.position.set(-4, 6, 5)
  const rim = new T.DirectionalLight(0x8edfff, 3.4)
  rim.position.set(3, 5, -3)
  const bounce = new T.DirectionalLight(0x87dbff, 1)
  bounce.position.set(1, -4, 2)
  world.add(sky, key, rim, bounce)
  const fish = shark(),
    garden = island(),
    props = [null, figurine(), plant()]
  let t = 0
  function render(obj, ctx) {
    world.add(obj)
    renderer.render(world, camera)
    ctx.drawImage(renderer.domElement, 0, 0)
    world.remove(obj)
  }
  function physical(canvas, s, angle) {
    const c = canvas.getContext('2d')
    c.clearRect(0, 0, 600, 1024)
    if (!s.quick) drawProp(c, s, angle)
  }
  function drawProp(c, s, angle = 0) {
    const obj = props[s.prop]
    const color = presets[s.color]
    const top = s.on && s.screenAwake ? s.screenBrightness / 100 : 0,
      bottom = top
    if (!angle) floorLight(c, color, bottom)
    if (!obj) return
    obj.scale.setScalar((s.size / 100) * 1.08)
    obj.position.set(0, -410, 0)
    obj.rotation.set(0.065, ((s.heading + angle) * Math.PI) / 180, 0)
    const fill = Math.min(1, top + bottom)
    sky.intensity = 0.13 + fill * 1.07
    key.intensity = 0.21 + fill * 1.09 + top * 1.7
    rim.color.set(color)
    rim.intensity = top * 5.2
    bounce.color.set(color)
    bounce.intensity = bottom * 2.7
    render(obj, c)
  }
  function digital(c, s) {
    if (!s.scene || s.scene >= 3) return
    const combo = !!s.prop
    // Keep the physical prop fixed. Place simulated floating content in the remaining space.
    const start = s.clock ? 292 : 30
    const room = combo ? Math.max(82, 910 - 5.55 * s.size - start) : 0
    const center = 512 - start - room / 2
    sky.intensity = 1.3
    key.intensity = 2.5
    rim.color.set(0x75efff)
    rim.intensity = 3.9
    bounce.color.set(0x3cbaff)
    bounce.intensity = 1.5
    if (s.scene === 1) {
      water(c, t, false)
      fish.swim(t)
      fish.model.position.y += combo ? center : s.clock ? -65 : 0
      if (combo) fish.model.scale.multiplyScalar(Math.min(0.94, room / 242))
      render(fish.model, c)
    } else {
      water(c, t, true)
      garden.rotation.y = t * 0.23
      garden.rotation.x = 0.13
      const k = combo ? Math.min(0.86, room / 588) : 1.1
      garden.scale.setScalar(k)
      garden.position.y = (combo ? center - 85 * k : s.clock ? -177 : -90) + Math.sin(t) * 10
      render(garden, c)
    }
  }
  return {
    physical,
    drawProp,
    digital,
    advance: (delta) => {
      t += delta
    },
  }
}
