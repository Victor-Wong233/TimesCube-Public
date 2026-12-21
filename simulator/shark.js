import * as T from 'three'
import { mesh } from './objects.js'

// Cross sections from the nose to the caudal peduncle, in model coordinates.
export function shark() {
  const g = new T.Group()
  const spine = new T.CatmullRomCurve3(
    [
      [-222, 1, 0],
      [-205, 15, 0],
      [-176, 27, 1],
      [-130, 40, 2],
      [-63, 47, 3],
      [-10, 44, 3],
      [57, 31, 4],
      [121, 17, 6],
      [161, 10, 7],
      [176, 9, 10],
    ].map((p) => new T.Vector3(...p)),
  )
  const points = [],
    colors = [],
    indices = []
  const dorsal = new T.Color('#335674'),
    ventral = new T.Color('#e1f0fa')
  for (let i = 0; i <= 80; i++) {
    const { x, y: r, z: rise } = spine.getPointAt(i / 80)
    for (let n = 0; n < 40; n++) {
      const a = (n * Math.PI) / 20,
        h = Math.sin(a)
      const edge = -0.18 + 0.06 * Math.cos(x * 0.11) + 0.02 * Math.sin(4 * x)
      const tint = dorsal.clone().lerp(ventral, T.MathUtils.smoothstep(edge - h, -0.1, 0.1))
      tint.multiplyScalar(0.9 + 0.09 * Math.cos(x * 0.08 + a * 2) + 0.12 * (1 - Math.abs(h)))
      colors.push(...tint.toArray())
      points.push(x, r * h + rise, r * 0.82 * Math.cos(a))
      if (i > 0) {
        const k = i * 40 + n,
          b = i * 40 + ((n + 1) % 40)
        indices.push(k - 40, k, b, b, b - 40, k - 40)
      }
    }
  }
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  body.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  body.setIndex(indices)
  body.computeVertexNormals()
  mesh(g, body, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.33, side: T.DoubleSide }))
  const finMat = new T.MeshStandardMaterial({ color: 0x456783, side: T.DoubleSide, roughness: 0.44 })
  const black = new T.MeshStandardMaterial({ color: 0x03111d })
  function fin(coords, thickness) {
    const outline = coords.map((p) => new T.Vector3(...p))
    const center = outline.reduce((a, b) => a.add(b), new T.Vector3()).multiplyScalar(1 / coords.length)
    const triangles = []
    for (const side of [-1, 1]) {
      const c = center.clone().addScaledVector(new T.Vector3(...thickness), side)
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i],
          b = outline[(i + 1) % outline.length]
        for (const p of side === 1 ? [a, b, c] : [b, a, c]) triangles.push(...p.toArray())
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(triangles, 3))
    geo.computeVertexNormals()
    mesh(g, geo, finMat)
  }
  fin(
    [
      [-74, 41, 0],
      [-48, 62, 0],
      [-19, 102, 0],
      [-9, 109, 0],
      [-5, 75, 0],
      [5, 52, 0],
      [17, 40, 0],
    ],
    [0, 0, 6],
  )
  fin(
    [
      [96, 22, 0],
      [119, 40, 0],
      [120, 27, 0],
      [130, 19, 0],
    ],
    [0, 0, 3],
  )
  fin(
    [
      [154, 9, 0],
      [174, 32, 0],
      [222, 90, 0],
      [243, 104, 0],
      [215, 54, 0],
      [209, 28, 0],
      [187, 2, 0],
    ],
    [0, 0, 5],
  )
  fin(
    [
      [159, 6, 0],
      [184, 15, 0],
      [199, -29, 0],
      [215, -57, 0],
      [199, -53, 0],
      [176, -30, 0],
    ],
    [0, 0, 4],
  )
  for (const sign of [-1, 1]) {
    fin(
      [
        [-108, -7, sign * 23],
        [-80, -27, sign * 72],
        [-14, -58, sign * 119],
        [-28, -36, sign * 66],
        [-36, -15, sign * 20],
      ],
      [0, 5, 0],
    )
    fin(
      [
        [61, -11, sign * 14],
        [98, -28, sign * 43],
        [92, -10, sign * 10],
      ],
      [0, 3, 0],
    )
    mesh(g, new T.SphereGeometry(5, 18, 12), black, -173, 6, sign * 22)
    mesh(
      g,
      new T.SphereGeometry(1.5, 10, 8),
      new T.MeshBasicMaterial({ color: 0xbafcff }),
      -175,
      8,
      sign * 26,
    )
    function stroke(p, r) {
      const curve = new T.CatmullRomCurve3(p.map(([x, y, z]) => new T.Vector3(x, y, z * sign)))
      mesh(g, new T.TubeGeometry(curve, 14, r, 6, false), black)
    }
    stroke(
      [
        [-208, -10, 6],
        [-190, -14, 14],
        [-175, -13, 20],
        [-153, -8, 28],
      ],
      1.35,
    )
    for (let i = 0; i < 5; i++) {
      const x = -132 + i * 6,
        z = 32 + i * 0.93
      stroke(
        [
          [x, 16, z - 1],
          [x - 3, -1, z],
          [x - 1, -13, z - 2],
        ],
        1.05,
      )
    }
  }
  // A travelling lateral wave increases toward the tail. Each fin follows its attachment point.
  const parts = g.children.map((m) => ({ m, base: m.geometry.attributes.position.array.slice() }))
  return {
    model: g,
    swim(time) {
      for (const { m, base } of parts) {
        const pos = m.geometry.attributes.position
        for (let i = 0; i < pos.count; i++) {
          const x = base[3 * i] + m.position.x,
            u = (x + 222) / 465
          pos.setZ(i, base[3 * i + 2] + (3 + 61 * u ** 3) * Math.sin(time * 4.8 - u * 5.4))
        }
        pos.needsUpdate = true
      }
      body.computeVertexNormals()
      const theta = time * 0.49
      g.rotation.y = theta + 0.12 * Math.sin(time * 2)
      g.rotation.z = 0.11 * Math.cos(time * 0.85)
      g.rotation.x = -0.18 + 0.08 * Math.sin(time * 0.75)
      g.position.set(-56 * Math.sin(theta), 14 * Math.sin(time), -82 * Math.cos(theta))
      g.scale.setScalar(0.95 - 0.13 * Math.cos(theta))
    },
  }
}
