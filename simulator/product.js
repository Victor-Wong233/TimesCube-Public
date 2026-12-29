import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { figurine, plant } from './objects.js'
import { lightPress } from './menu/light-key.js'
import { clamp, presets, widthFor, dialMotion, rotary } from './model.js'
import { installOptics } from './optics.js'
import { installBaseLights } from './base-lights.js'

const deg = Math.PI / 180
const front = [0, 0]
const poses = {
  home: front,
  front,
  side: [90, 0],
  rear: [180, 0],
  left: [-90, 0],
  top: [0, 89.9],
  bottom: [0, -89.9],
}
// The camera orbits real features in Blender's glTF coordinates, in metres.
// Framing scales with the shorter viewport dimension, keeping both narrow and wide displays usable.
const details = {
  handle: { pose: [21, 18], focus: [0, 0.243, 0.026], width: 0.154, height: 0.096 },
  dial: { pose: [25, 12], focus: [0, 0.0299, 0.066], width: 0.121, height: 0.089 },
  panel: { pose: [70, 12], focus: [0.062, 0.057, 0.003], width: 0.143, height: 0.127 },
  vent: { pose: [196, 4], focus: [0, 0.05, -0.062], width: 0.147, height: 0.11 },
  foot: { pose: [18, -69], focus: [0.015, 0, 0.024], width: 0.149, height: 0.127 },
}
const $ = (id) => document.getElementById(id)

function spread() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  const brush = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (const [k, alpha] of [
    [0, 1],
    [0.3, 0.8],
    [0.68, 0.25],
    [1, 0],
  ])
    brush.addColorStop(k, 'rgba(255,255,255,' + alpha + ')')
  ctx.fillStyle = brush
  ctx.fillRect(0, 0, 256, 256)
  return new T.CanvasTexture(canvas)
}

export async function loadProduct(canvas, onControl, onFault, hitTest) {
  const { scene: assembly } = await new GLTFLoader().loadAsync('/models/TimesCube.glb')
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const world = new T.Scene()
  const camera = new T.PerspectiveCamera(24, 1, 0.02, 2.5)
  world.add(assembly)
  const room = new RoomEnvironment()
  const studio = new T.PMREMGenerator(renderer)
  const baked = studio.fromScene(room, 0.035)
  world.environment = baked.texture
  world.environmentIntensity = 0.59
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.93
  // Restrict specular fill on the dark trim.
  assembly.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material
    if (m.map) m.map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    if (['Recess', 'Graphite', 'Soft touch', 'Vent lining'].includes(m.name)) {
      m.envMapIntensity = m.name === 'Graphite' ? 0.3 : 0.12
      m.roughness = Math.max(m.roughness, 0.47)
      m.metalness = 0.28
    }
  })
  room.dispose()
  studio.dispose()

  const screen = assembly.getObjectByName('Screen')
  const glass = assembly.getObjectByName('Shield')
  // Rotate only the working surfaces around the measured shaft centres.
  const mainWheel = new T.Group(),
    sideWheel = new T.Group()
  mainWheel.position.set(0, 0.0299, 0.06879)
  sideWheel.position.set(0.064, 0.0299, 0.0091)
  assembly.add(mainWheel, sideWheel)
  const wheels = []
  assembly.traverse((o) => {
    if (o.isMesh && /^(Knob|Dimmer)_/.test(o.name) && !/_(Recess|Indicator|Gunmetalcarriage)$/.test(o.name))
      wheels.push(o)
  })
  for (const obj of wheels) (obj.name.startsWith('Knob_') ? mainWheel : sideWheel).attach(obj)
  const props = [null, figurine(), plant()]
  const { raster, setLights } = installOptics(assembly, props, $('lcd'))
  raster.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  // Grazing-angle reflections keep the active area clear but give the curved lip a silver highlight.
  glass.material = new T.ShaderMaterial({
    vertexShader: `varying vec3 n; varying vec3 view;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.0);
        view=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n; varying vec3 view;
      void main(){
        vec3 N=normalize(n),V=normalize(view),R=reflect(-V,N);
        float rim=pow(1.-max(dot(V,N),0.),3.);
        float vertical=exp(-pow(abs(R.x-.83)*21.,2.))+.72*exp(-pow(abs(R.x+.70)*29.,2.));
        float strip=smoothstep(.12,.77,R.y+.18*R.x);
        gl_FragColor=vec4(vec3(.37,.46,.57)+vec3(.44)*vertical, .035+.29*rim+.16*vertical+.13*strip);
      }`,
    transparent: true,
    depthWrite: false,
  })
  glass.renderOrder = 4
  const top = assembly.getObjectByName('Trim_LightTop').material
  const bottom = assembly.getObjectByName('Trim_LightBottom').material
  const tray = new T.Group()
  world.add(tray)
  const spotMap = spread()
  const baseLights = installBaseLights(world, assembly)
  function patch(parent, x, y, z, w, d, opacity) {
    const shadow = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        map: spotMap,
        color: 0x000000,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(x, y, z)
    parent.add(shadow)
    return shadow
  }
  const shade = patch(world, 0, -0.0004, 0, 0.214, 0.171, 0.93)
  const contact = patch(world, 0, 0.00015, 0, 0.188, 0.166, 0.96)
  const base = patch(world, 0, 0.05346, 0.002, 0.082, 0.056, 0.82)
  for (const x of [-0.0275, 0, 0.0275]) {
    const w = x ? 0.031 : 0.042
    const relief = patch(world, x, 0.0288, 0.06269, w, w, 0.87)
    relief.rotation.x = 0
  }
  const soft = new T.DirectionalLight(0xfff3e5, 1.24)
  soft.position.set(-2, 5, 3)
  const strip = new T.DirectionalLight(0xe8efff, 0.95)
  strip.position.set(2, 1.8, -2)
  const bounce = new T.DirectionalLight(0xe2eaff, 0.48)
  bounce.position.set(-0.45, -2.1, 1.1)
  world.add(soft, strip, bounce)
  const lamps = [0.202, 0.063].map((y) => {
    const light = new T.PointLight(0xffffff, 0.002, 0.125, 1.6)
    light.position.set(0, y, 0.017)
    world.add(light)
    return light
  })
  const controls = new T.Raycaster()
  const centre = new T.Vector3(0, 0.129, 0)
  const focus = centre.clone()
  let framing = null
  function viewDistance(frame) {
    if (!frame) return Math.max(0.727, 0.46 / camera.aspect)
    return Math.max(frame.height, frame.width / camera.aspect) / (2 * Math.tan(camera.fov * deg * 0.5))
  }
  let yaw = front[0],
    pitch = front[1],
    zoom = 1,
    fixedFront = false,
    lastTurn = -Infinity,
    panY = 0,
    active = false,
    requested = false,
    goal,
    ptr,
    spanning
  let width = 0,
    height = 0
  // WebKit can present a transparent WebGL layer after its drawing buffer is
  // resized, even while readPixels returns a complete frame. Allocate once
  // for both orientations. Projection and hit testing use the CSS viewport.
  const stableBuffer = navigator.vendor === 'Apple Computer, Inc.'
  const fingers = new Map()
  function resize() {
    if (!active || !canvas.clientWidth || !canvas.clientHeight) return
    const ratio = Math.min(
      Math.max(1.35, devicePixelRatio),
      2,
      1640 / Math.max(canvas.clientHeight, canvas.clientWidth),
    )
    const w = Math.round(canvas.clientWidth * ratio),
      h = Math.round(canvas.clientHeight * ratio)
    if (width === w && height === h) return
    if (!stableBuffer) renderer.setSize(w, h, false)
    else if (!width) {
      const edge = Math.max(960, w, h)
      renderer.setSize(edge, edge, false)
    }
    width = w
    height = h
    camera.aspect = width / height
    invalidate()
  }
  function invalidate() {
    if (active && !requested) {
      requested = true
      requestAnimationFrame(redraw)
    }
  }
  function redraw(time) {
    requested = false
    if (!active || !width) return
    let dist = viewDistance(fixedFront ? null : framing)
    if (goal) {
      const t = goal.instant ? 1 : clamp((time - goal.start) / 360, 0, 1)
      const f = 1 - (1 - t) ** 3
      yaw = T.MathUtils.lerp(goal.yaw, goal.endYaw, f)
      pitch = T.MathUtils.lerp(goal.pitch, goal.endPitch, f)
      focus.lerpVectors(goal.origin, goal.target, f)
      dist = T.MathUtils.lerp(goal.distance, dist, f)
      if (t === 1) goal = null
      else invalidate()
    }
    const a = fixedFront ? 0 : yaw * deg,
      e = fixedFront ? 0 : pitch * deg
    const target = fixedFront ? centre : focus
    camera.position
      .set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e))
      .multiplyScalar(dist)
      .add(target)
    camera.zoom = zoom
    if (fixedFront && panY)
      camera.setViewOffset(width, height, 0, (panY * height) / canvas.clientHeight, width, height)
    else if (camera.view?.enabled) camera.clearViewOffset()
    camera.updateProjectionMatrix()
    camera.lookAt(target)
    // Fade the ground shadow away when the user looks up at the underside.
    const fade = clamp(((fixedFront ? 0 : pitch) + 2) / 9, 0, 1)
    shade.material.opacity = 0.89 * fade
    contact.material.opacity = 0.93 * fade
    baseLights.draw(camera)
    renderer.render(world, camera)
    canvas.classList.toggle('inspection', Boolean(framing && !fixedFront))
    canvas.dataset.yaw = String(fixedFront ? 0 : +yaw.toFixed(2))
    canvas.dataset.pitch = String(fixedFront ? 0 : +pitch.toFixed(2))
    if (!goal) canvas.dataset.settled = canvas.dataset.view || 'home'
    canvas.dataset.ready = 'true'
  }
  function setZoom(v) {
    zoom = clamp(v, 0.6, 2.15)
    canvas.dataset.zoom = String(zoom)
    if (zoom <= 1) panY = 0
    $('magnification').textContent = Math.round(zoom * 100) + '%'
    $('plus3d').disabled = zoom >= 2.15
    $('minus3d').disabled = zoom <= 0.6
    invalidate()
  }
  function orient(key, immediate = false) {
    const next = details[key] || null
    const [a, e] = next?.pose ?? poses[key]
    const target = next ? new T.Vector3(...next.focus) : centre
    goal = {
      origin: focus.clone(),
      target,
      distance: viewDistance(framing),
      yaw,
      pitch,
      endYaw: a + 360 * Math.round((yaw - a) / 360),
      endPitch: e,
      start: performance.now(),
      instant: immediate || matchMedia('(prefers-reduced-motion: reduce)').matches,
    }
    if (next || framing || key === 'home') setZoom(1)
    framing = next
    canvas.dataset.view = key
    delete canvas.dataset.settled
    $('view3d').value = key === 'home' ? 'front' : key
    invalidate()
  }
  function pose(evt) {
    const r = canvas.getBoundingClientRect()
    controls.setFromCamera(
      { x: (2 * (evt.clientX - r.left)) / r.width - 1, y: 1 - (2 * (evt.clientY - r.top)) / r.height },
      camera,
    )
    const hit = controls.intersectObjects(assembly.children, true).find((h) => h.object !== glass)
    if (!hit) return null
    const key = hit.object.name.split('_')[0],
      v = hit.uv?.y,
      u = hit.uv?.x
    return { key, v, u, row: key === 'Screen' ? hitTest(u * 600, v * 1024) : undefined }
  }
  function spreadDistance() {
    const [p, q] = Array.from(fingers.values())
    return Math.max(1, Math.hypot(p.x - q.x, p.y - q.y))
  }
  const lampKey = lightPress((op) => onControl(op === 'lampHold' ? 'LampHold' : 'LampKey'))
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || fingers.size > 1) return
    canvas.classList.add('handled')
    canvas.setPointerCapture(e.pointerId)
    if (goal) {
      focus.copy(goal.target)
      goal = null
      invalidate()
    }
    const p = { x: e.clientX, y: e.clientY }
    fingers.set(e.pointerId, p)
    if (fingers.size === 2) {
      lampKey.cancel()
      ptr = null
      spanning = { distance: spreadDistance(), zoom }
      return
    }
    ptr = { ...p, id: e.pointerId, yaw, pitch, panY, hit: pose(e), moved: false, steps: 0 }
    if (ptr.hit?.key === 'LampKey') lampKey.start(e.pointerId)
    canvas.classList.add('held')
  }
  canvas.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (spanning && fingers.size === 2) {
      setZoom((spanning.zoom * spreadDistance()) / spanning.distance)
      return
    }
    if (ptr?.id !== e.pointerId) return
    const dx = e.clientX - ptr.x,
      dy = e.clientY - ptr.y
    if (!ptr.moved && Math.hypot(dx, dy) < 5) return
    lampKey.cancel()
    ptr.moved = true
    if (['Knob', 'Dimmer'].includes(ptr.hit?.key)) {
      const steps = dialMotion(ptr, dx, dy)
      if (steps) onControl(ptr.hit.key, steps)
      return
    }
    if (fixedFront) {
      const limit = Math.max(0, ((zoom - 1) * canvas.clientHeight) / 2)
      if (limit && Math.abs(dy) > Math.abs(dx)) {
        panY = clamp(ptr.panY - dy, -limit, limit)
        invalidate()
      }
      return
    }
    $('view3d').value = ''
    yaw = ptr.yaw - (dx * 180) / Math.min(500, canvas.clientWidth * 0.8)
    pitch = clamp(ptr.pitch + (dy * 155) / Math.min(590, canvas.clientHeight), -89.9, 89.9)
    invalidate()
  }
  function release(e) {
    if (!fingers.delete(e.pointerId)) return
    if (
      fixedFront &&
      e.type === 'pointerup' &&
      ptr?.id === e.pointerId &&
      ptr.moved &&
      ptr.hit?.key === 'Screen'
    ) {
      const dx = e.clientX - ptr.x
      const dy = e.clientY - ptr.y
      if (Math.abs(dx) > Math.max(32, Math.abs(dy))) onControl('Swipe', -Math.sign(dx))
      else if (zoom <= 1 && Math.abs(dy) > Math.max(32, Math.abs(dx))) onControl('Vertical', -Math.sign(dy))
    }
    if (e.type === 'pointerup' && ptr?.id === e.pointerId && !ptr.moved && ptr.hit) {
      const up = pose(e)
      if (up?.key === ptr.hit.key && up.row === ptr.hit.row) {
        if (up.key === 'LampKey') lampKey.end(e.pointerId)
        else onControl(up.key, 0, up.v, up.u)
      }
    }
    lampKey.cancel()
    ptr = null
    spanning = null
    if (!fingers.size) canvas.classList.remove('held')
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = release
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || !e.deltaY) return
      e.preventDefault()
      const knob = pose(e)?.key === 'Knob'
      if (!knob && !fixedFront) return setZoom(zoom * Math.exp(-e.deltaY * 0.001))
      if (performance.now() - lastTurn > 110) {
        lastTurn = performance.now()
        // The physical dial follows the virtual dial, including scroll direction.
        if (knob) onControl('Knob', -Math.sign(e.deltaY))
        else onControl('Swipe', Math.sign(e.deltaY))
      }
    },
    { passive: false },
  )
  canvas.addEventListener('webglcontextlost', onFault)
  $('home3d').onclick = () => (fixedFront ? setZoom(1) : orient('home'))
  $('view3d').onchange = (e) => {
    const key = e.target.value
    orient(key)
  }
  $('plus3d').onclick = () => setZoom(zoom + 0.15)
  $('minus3d').onclick = () => setZoom(zoom - 0.15)
  const magnification = $('magnification')
  magnification.onclick = () => setZoom(1)
  // Some touch browsers suppress the synthetic click immediately after a pinch.
  magnification.onpointerup = event => {
    if (event.pointerType === 'touch' && document.elementFromPoint(event.clientX, event.clientY) === magnification)
      setZoom(1)
  }
  new ResizeObserver(resize).observe(canvas)
  function update(s, enabled, lock) {
    if (lock !== fixedFront) {
      fixedFront = lock
      if (goal) focus.copy(goal.target)
      goal = null
      panY = 0
    }
    active = enabled
    if (!active) return
    resize()
    mainWheel.rotation.z = (-s.turns * 2 * Math.PI) / rotary.detents
    sideWheel.rotation.x = (-s.dimmerTurns * 2 * Math.PI) / rotary.detents
    screen.scale.x = widthFor(s.physical) / 600
    setLights(s)
    baseLights.update(s)
    // The quick picker already renders the prop inside its thumbnail.
    const prop = s.quick ? null : props[s.prop]
    if (tray.children[0] !== prop) {
      tray.clear()
      if (prop) tray.add(prop)
    }
    tray.position.set(0, 0.05335, 0.002)
    tray.rotation.y = s.heading * deg
    tray.scale.setScalar((0.000177 * s.size) / 100)
    base.visible = !!prop
    const color = presets[s.color]
    const lit = s.on && s.screenAwake
    lamps.forEach((light, i) => {
      const value = lit ? s.screenBrightness / 100 : 0
      const material = i ? bottom : top
      light.color.set(color)
      light.intensity = value * 0.038
      material.color.set(value ? color : '#343639')
      material.emissive.set(color)
      material.emissiveIntensity = 1.9 * value
    })
    raster.needsUpdate = true
    invalidate()
  }
  const initial = new URLSearchParams(location.search).get('view')
  if (Object.hasOwn(details, initial) || Object.hasOwn(poses, initial)) orient(initial, true)
  return {
    update,
    animateBase(s, frame) {
      if (!active) return
      baseLights.update(s, frame)
      invalidate()
    },
    home: () => orient('home'),
    capture: () => ({
      yaw: goal?.endYaw ?? yaw,
      pitch: goal?.endPitch ?? pitch,
      zoom,
      panY,
      framing,
      focus: (goal?.target ?? focus).clone(),
      view: canvas.dataset.view || 'home',
      selection: $('view3d').value,
    }),
    restore(view) {
      goal = null
      yaw = view.yaw
      pitch = view.pitch
      framing = view.framing
      focus.copy(view.focus)
      canvas.dataset.view = view.view
      $('view3d').value = view.selection
      setZoom(view.zoom)
      panY = view.panY
      invalidate()
    },
    paint() {
      if (active) {
        raster.needsUpdate = true
        invalidate()
      }
    },
  }
}
