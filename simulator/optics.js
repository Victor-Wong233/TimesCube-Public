import * as T from 'three'
import { presets } from './model.js'

// Display-space preview. These relative light levels are art direction, not measured panel data.
export function installOptics(assembly, props, lcd) {
  const screen = assembly.getObjectByName('Screen')
  const raster = new T.CanvasTexture(lcd)
  // Canvas bytes and the composited framebuffer are both sRGB encoded.
  raster.flipY = false
  raster.minFilter = T.LinearFilter
  raster.generateMipmaps = false
  const light = { value: new T.Vector2() }
  const tint = { value: new T.Color() }
  const white = new T.Color(0xffffff)
  const glsl = `
    uniform vec2 levels;
    uniform vec3 tint;
    varying vec3 point;
    float heightInBay() { return clamp((point.y - .053) / .157, 0., 1.); }
    float bayIrradiance(float h) {
      vec2 distanceToLight = vec2(1. - h, h);
      return dot(levels, .14 + .95 / (1. + 10. * distanceToLight * distanceToLight));
    }
  `
  const vertexShader = `
    varying vec3 point;
    varying vec3 facing;
    varying vec2 vUv;
    void main(){
      vec4 p = modelMatrix * vec4(position,1.);
      point = p.xyz;
      facing = mat3(modelMatrix) * normal;
      vUv = uv;
      gl_Position = projectionMatrix * viewMatrix * p;
    }
  `
  const displayCase = { value: 0 }
  const clockMask = { value: 0 }
  const uniforms = { levels: light, tint, displayCase, clockMask }
  // Light falls on the actual walls. They stay at their own depth as the viewer orbits.
  // The edge returns, seams, display rails, shelf and curved glass are retained from the GLB.
  assembly.traverse((o) => {
    if (!o.isMesh || !['Light trap', 'Chamber'].includes(o.material.name)) return
    const rear = o.material.name === 'Light trap'
    o.material = new T.ShaderMaterial({
      uniforms: { ...uniforms, reflectance: { value: rear ? 1.42 : 0.68 } },
      vertexShader,
      fragmentShader:
        glsl +
        `
        uniform float reflectance;
        uniform float displayCase;
        uniform float clockMask;
        varying vec3 facing;
        void main(){
          vec3 n = abs(normalize(facing));
          float h = heightInBay();
          float across = mix(point.z + .002, point.x, n.z);
          float corners = 1. - .53 * smoothstep(.022, .055, abs(across));
          float wash = bayIrradiance(h) * corners * reflectance;
          float bounce = .5 + .5 * n.z + .23 * n.y;
          vec2 nearStrip = exp(-vec2(1.-h,h)*19.);
          float edge = dot(levels,nearStrip) * corners;
          vec3 bounced = vec3(.012,.015,.019) + tint * (wash * bounce + edge * 1.65);
          // In clear showcase mode the dark liner catches grazing light around the edges.
          float reveal = smoothstep(.029,.052,abs(across));
          vec3 lining = vec3(.003,.005,.007) + tint * (wash * (.055 + .26 * reveal) + .77*edge);
          float litZone = smoothstep(.39, .66, h) * clockMask;
          vec3 shell = mix(lining, bounced, litZone);
          gl_FragColor = vec4(mix(bounced, shell, displayCase), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  })
  // Shade the physical diffusers from Blender. No duplicate discs in front of the rings.
  for (const upper of [true, false]) {
    const source = assembly.getObjectByName(upper ? 'Trim_DiffuserTop' : 'Trim_DiffuserBottom')
    if (!source) continue
    source.material = new T.ShaderMaterial({
      uniforms: { ...uniforms, which: { value: upper ? new T.Vector2(1, 0) : new T.Vector2(0, 1) } },
      vertexShader,
      fragmentShader: glsl + `
        uniform vec2 which;
        void main() {
          float r = length(point.xz) / .03787;
          float flux = dot(which, levels) * (.28 + .43 * smoothstep(.58, 1., r));
          gl_FragColor = vec4(vec3(.012) + tint * (flux + .06 * bayIrradiance(heightInBay())),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  }
  // The display case shields the object from the exterior studio lights.
  for (const prop of props)
    prop?.traverse((o) => {
      if (!o.isMesh) return
      o.material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms)
        shader.vertexShader =
          'varying vec3 point;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\npoint=(modelMatrix*vec4(transformed,1.)).xyz;',
          )
        shader.fragmentShader =
          glsl +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            'outgoingLight *= .036 + bayIrradiance(heightInBay()) * mix(vec3(1.),tint,.42);\n#include <opaque_fragment>',
          )
      }
    })

  // A small amount of light from the top and bottom diffusers scatters before the LCD.
  // It is also filtered by the LCD. No white rectangle is composited on top of the image.
  const diffusion = new T.Mesh(
    screen.geometry,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader:
        glsl +
        `
      void main(){
        float h = heightInBay();
        vec2 edges = exp(-vec2(1.-h,h)*13.);
        float spill = .085 * bayIrradiance(h) + .28 * dot(levels,edges);
        gl_FragColor = vec4(sqrt(tint)*spill, 1.);
      }`,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  screen.add(diffusion)
  diffusion.raycast = () => {}
  diffusion.renderOrder = 2
  // Multiply the light that is already visible along each ray by the RGB transmittance.
  // Keep destination alpha so the LCD cannot erase the silhouette of the enclosure.
  screen.material = new T.ShaderMaterial({
    uniforms: { image: { value: raster }, clockMask },
    vertexShader,
    fragmentShader: `
      uniform sampler2D image;
      uniform float clockMask;
      varying vec2 vUv;
      void main(){
        vec4 pixel = texture2D(image, vUv);
        // A graduated neutral mask around the clear digits keeps the prop visible below.
        // Only existing light is transmitted. Neither an unlit clock nor a white face emits light.
        float shade = 1. - clockMask * .84 * (1. - smoothstep(.26, .53, vUv.y));
        vec3 transmission = mix(vec3(.70,.74,.78)*shade, .023 + .954 * pixel.rgb, pixel.a);
        gl_FragColor = vec4(transmission, 1.);
      }`,
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.DstColorFactor,
    blendDst: T.ZeroFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
  })
  screen.renderOrder = 3
  return {
    raster,
    setLights(s) {
      displayCase.value = +(s.mode === 'chamber' && s.page === 'show' && !s.quick && s.scene === 0)
      clockMask.value = s.clock ? displayCase.value : 0
      const level = s.on && s.screenAwake ? s.screenBrightness / 100 : 0
      light.value.set(level, level)
      tint.value.set(presets[s.color]).lerp(white, 0.26)
    },
  }
}
