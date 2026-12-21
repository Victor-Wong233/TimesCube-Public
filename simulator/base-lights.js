import * as T from 'three'
import { rgbZones } from './model.js'
import { rgbFrame } from './menu/rgb.js'

// The four underside lenses and the side light guides share no material with the LCD light wells.
export function installBaseLights(world, assembly) {
  const colors = rgbZones.map(() => new T.Color())
  const gain = { value: 0 }
  const channels = {
    RGBFront: 0,
    RGBRear: 1,
    RGBLeft: 2,
    RGBRight: 3,
    RGBEdgeLeft: 2,
    RGBEdgeRight: 3,
  }
  assembly.traverse((mesh) => {
    if (!mesh.isMesh) return
    const name = mesh.material.name
    const index = channels[name]
    if (index === undefined) return
    const edge = name.startsWith('RGBEdge')
    // Work in display space here. Tone mapping a strong emissive surface bleaches the RGB hue.
    mesh.material = new T.ShaderMaterial({
      uniforms: {
        front: { value: colors[0] },
        rear: { value: colors[1] },
        zone: { value: colors[index] },
        gain,
        edge: { value: edge },
      },
      vertexShader: `
        varying vec3 pos;
        varying float facing;
        void main(){
          vec4 p = modelMatrix * vec4(position, 1.);
          pos = p.xyz;
          facing = abs(dot(normalize(normalMatrix * normal), normalize((viewMatrix * p).xyz)));
          gl_Position = projectionMatrix * viewMatrix * p;
        }`,
      fragmentShader: `
        uniform vec3 front, rear, zone;
        uniform float gain;
        uniform bool edge;
        varying vec3 pos;
        varying float facing;
        void main(){
          vec3 rgb = zone;
          if(edge){
            float f = smoothstep(-.041, .031, pos.z);
            vec3 reflected = mix(rear,front, .78 + .22 * f);
            rgb = mix(zone,reflected,f);
            rgb = mix(rgb,zone,.68 * smoothstep(.046,.059,pos.z) * smoothstep(.037,.053,abs(pos.x)));
          }
          float peak = max(max(rgb.r,rgb.g),rgb.b);
          float radius = edge ? abs(pos.y-.0081)/.0036 : abs(max(abs(pos.x),abs(pos.z))-.043)/.0041;
          float core = 1. - smoothstep(.08,1.,radius);
          float gloss = (.93 + .07 * facing) * (.94 + .27 * core);
          vec3 lens = vec3(.075,.08,.095) * (1. - gain);
          gl_FragColor = vec4(lens + gain * gloss * (rgb + (.025 + (edge ? .29 : .185) * pow(core, 3.)) * peak),1.);
        }`,
    })
  })

  // RGB-only bloom. The light guides are sampled in Blender world coordinates;
  // small overlapping camera-facing quads avoid a full-screen bloom pass on mobile.
  const uniforms = { gain, hues: { value: colors } }
  const spread = guideBloom(uniforms)
  const spill = desktopGlow(uniforms)
  world.add(spread, spill)
  return {
    update(s, frame = rgbFrame(s, performance.now())) {
      gain.value = s.on && s.baseLight ? Math.sqrt(s.baseBrightness / 100) : 0
      frame.forEach((color, i) => colors[i].set(color).convertLinearToSRGB())
    },
    draw(camera) {
      spread.visible = gain.value > 0
      spill.visible = gain.value > 0 && camera.position.y > 0
      spill.material.uniforms.strength.value = T.MathUtils.smoothstep(camera.position.y, 0, 0.065)
    },
  }
}

// Screen blending keeps saturated edges even where multiple lights overlap.
const blend = {
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcColorFactor,
  blendSrcAlpha: T.OneFactor,
  blendDstAlpha: T.OneMinusSrcAlphaFactor,
  toneMapped: false,
}

function guideBloom(uniforms) {
  const points = [],
    normals = [],
    bands = []
  function sample(x, y, z, nx, ny, nz, zone) {
    points.push(x, y, z)
    normals.push(nx, ny, nz)
    bands.push(zone)
  }
  for (const sign of [-1, 1]) {
    // Underbody diffusers, 48 mm long. The 03B side rails follow a 27 mm radius.
    for (let i = -7; i <= 7; i++) {
      sample(i * 0.003, 0.0001, sign * 0.043, 0, -1, 0, sign > 0 ? 0 : 1)
      sample(sign * 0.043, 0.0001, i * 0.003, 0, -1, 0, sign > 0 ? 3 : 2)
    }
    for (let i = -20; i <= 20; i++) {
      const z = i * 0.003,
        a = Math.max(0, Math.abs(z) - 0.0325) / 0.027
      const nx = sign * Math.cos(a),
        nz = Math.sign(z) * Math.sin(a)
      sample(
        sign * 0.0325 + 0.0285 * nx,
        0.0081,
        T.MathUtils.clamp(z, -0.0325, 0.0325) + 0.0285 * nz,
        nx,
        -0.48,
        nz,
        sign > 0 ? 3 : 2,
      )
    }
  }
  const geo = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(0.046, 0.046)
  geo.setIndex(quad.index)
  geo.setAttribute('position', quad.attributes.position)
  geo.setAttribute('anchor', new T.InstancedBufferAttribute(new Float32Array(points), 3))
  geo.setAttribute('outward', new T.InstancedBufferAttribute(new Float32Array(normals), 3))
  geo.setAttribute('zone', new T.InstancedBufferAttribute(new Float32Array(bands), 1))
  geo.instanceCount = bands.length
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      ...blend,
      uniforms,
      vertexShader: `
      attribute vec3 anchor, outward;
      attribute float zone;
      uniform vec3 hues[4];
      uniform float gain;
      varying vec3 energy;
      varying vec2 offset;
      void main(){
        vec3 ray = normalize(cameraPosition-anchor);
        float view = dot(normalize(outward),ray);
        vec3 rgb = hues[int(zone)];
        float exposed = smoothstep(0.,.62,view);
        if(anchor.y > .004){
          float f=smoothstep(-.041,.031,anchor.z);
          rgb=mix(rgb, mix(hues[1],hues[0],.78+.22*f), f);
          rgb=mix(rgb,hues[int(zone)],.68*smoothstep(.046,.059,anchor.z));
          exposed=smoothstep(.01,.48,view)*max(.35,view);
        }
        energy = pow(rgb,vec3(1.65)) * exposed * gain;
        offset=position.xy*1000.;
        vec4 p=viewMatrix*vec4(anchor,1.);
        p.xyz += vec3(position.xy,.008);
        gl_Position = projectionMatrix*p;
      }`,
      fragmentShader: `
      varying vec2 offset;
      varying vec3 energy;
      void main(){
        float r2=dot(offset,offset);
        vec3 col=energy*(.21*exp(-r2/40.)+.054*exp(-r2/156.));
        gl_FragColor = vec4(col,max(max(col.r,col.g),col.b));
      }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  return mesh
}

function desktopGlow(uniforms) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(0.306, 0.306),
    new T.ShaderMaterial({
      ...blend,
      uniforms: { ...uniforms, strength: { value: 1 } },
      vertexShader: `
      varying vec2 desk;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        desk=p.xz*1000.;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader: `
      varying vec2 desk;
      uniform float strength, gain;
      uniform vec3 hues[4];
      void main(){
        vec2 a=abs(desk);
        vec2 q=max(a-32.,vec2(0.));
        float d=max(0.,length(q)-24.);
        vec3 side=desk.x>0.?hues[3]:hues[2];
        vec3 face=desk.y>0.?hues[0]:hues[1];
        vec3 tint=mix(side,face,smoothstep(-30.,30.,a.y-a.x));
        float light=.72*exp(-d*d/160.)+.42*exp(-d*d/1140.)+.13*exp(-d*d/3100.);
        vec3 col=pow(tint,vec3(1.8))*strength*gain*light;
        gl_FragColor=vec4(col, max(max(col.r,col.g),col.b));
      }`,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.00012
  mesh.renderOrder = 1
  return mesh
}
