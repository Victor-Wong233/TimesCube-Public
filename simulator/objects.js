import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const v = (x, y, z) => new T.Vector3(x, y, z)
const shell = (color, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.12, ...extra })
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geometry, material)
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
const cube = (p, w, h, d, r, m, x, y, z) => mesh(p, new RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z)
function drum(p, top, bottom, h, m, x, y, z) {
  return mesh(p, new T.CylinderGeometry(top, bottom, h, 48), m, x, y, z)
}
function ball(p, x, y, z, a, b, c, material) {
  const part = mesh(p, new T.SphereGeometry(1, 36, 20), material, x, y, z)
  part.scale.set(a, b, c)
  return part
}
function pipe(p, points, r, mat) {
  const curve = new T.CatmullRomCurve3(points.map((a) => v(...a)))
  return mesh(p, new T.TubeGeometry(curve, 24, r, 8, false), mat)
}

export function figurine() {
  const group = new T.Group()
  const porcelain = shell(0xfff9ef, { roughness: 0.26 }),
    orange = shell(0xff6309),
    graphite = shell(0x202430),
    silver = shell(0xa7b2bc, { metalness: 0.53 })
  const blue = new T.MeshBasicMaterial({ color: 0x81f6ff })
  const glass = shell(0x030b12, { roughness: 0.15, metalness: 0.45 })
  const head = new T.Group()
  head.position.set(0, 389, 0)
  head.rotation.z = 0.045
  group.add(head)
  // Independent helmet bezel, inset visor, side hinges and LED eyes.
  cube(head, 334, 233, 233, 98, porcelain, 0, 0, 0)
  cube(head, 289, 182, 133, 66, silver, 0, -5, 67)
  cube(head, 275, 169, 120, 60, graphite, 0, -5, 80)
  cube(head, 258, 154, 113, 56, glass, 0, -5, 89)
  cube(head, 82, 22, 98, 10, orange, 0, 109, 10)
  cube(head, 41, 8, 56, 4, graphite, 0, 118, 12)
  for (const side of [-1, 1]) {
    drum(head, 62, 62, 39, graphite, side * 171, 0, 0).rotation.z = Math.PI / 2
    drum(head, 60, 60, 27, orange, side * 188, 0, 0).rotation.z = Math.PI / 2
    drum(head, 52, 52, 22, porcelain, side * 204, 0, 0).rotation.z = Math.PI / 2
    drum(head, 35, 35, 3, silver, side * 216, 0, 0).rotation.z = Math.PI / 2
    cube(head, 23, 47, 11, 6, blue, side * 57, 4, 146)
    for (let i = 0; i < 3; i++)
      cube(head, 4, 13, 4, 2, orange, side * (70 + i * 9), -29, 145).rotation.z = -0.23
    cube(group, 66, 89, 76, 29, graphite, side * 52, 79, 0)
    cube(group, 77, 50, 88, 17, orange, side * 52, 70, 0)
    cube(group, 91, 61, 138, 28, porcelain, side * 54, 37, 19)
    cube(group, 95, 16, 141, 7, graphite, side * 54, 10, 19)
    ball(group, side * 99, 221, 0, 40, 39, 42, graphite)
    const arm = new T.Group()
    arm.position.set(side * 105, 226, 0)
    arm.rotation.z = side * 0.23
    group.add(arm)
    cube(arm, 64, 115, 83, 31, porcelain, 0, -53, 0)
    drum(arm, 35, 35, 24, orange, 0, -88, 0)
    ball(arm, 0, -123, 10, 29, 35, 34, graphite)
    ball(arm, -side * 20, -120, 32, 16, 20, 16, porcelain)
  }
  pipe(
    head,
    [
      [-18, -25, 146],
      [0, -32, 147],
      [18, -25, 146],
    ],
    3.5,
    blue,
  )
  drum(group, 66, 70, 54, graphite, 0, 273, 0)
  cube(group, 188, 174, 147, 57, porcelain, 0, 184, 0)
  cube(group, 184, 35, 145, 16, orange, 0, 146, 0)
  cube(group, 52, 35, 13, 6, silver, 0, 146, 74)
  cube(group, 34, 18, 9, 4, graphite, 0, 146, 81)
  cube(group, 59, 24, 7, 3, graphite, 0, 211, 76)
  for (const i of [-1, 0, 1]) cube(group, 9, 9, 4, 2, blue, i * 14, 211, 80)
  return group
}

function leaf(p, angle, y, h, reach, w, tint) {
  const vertices = [],
    colors = [],
    indices = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    for (let j = -2; j <= 2; j++) {
      const u = j / 2,
        span = w * Math.sin(Math.PI * t) ** 0.68
      vertices.push(
        span * u,
        y + h * t + reach * 0.28 * Math.sin(Math.PI * t) - span * 0.35 * Math.abs(u),
        reach * t ** 1.45,
      )
      const col = new T.Color(tint).multiplyScalar(0.45 + 0.62 * t + (j === 0 ? 0.14 : 0))
      colors.push(...col.toArray())
      const n = i * 5 + j + 2
      if (i && j < 2) indices.push(n - 5, n - 4, n, n - 4, n + 1, n)
    }
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geom.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  mesh(p, geom, shell(0xffffff, { side: T.DoubleSide, vertexColors: true })).rotation.y = angle
}
export function plant() {
  const group = new T.Group()
  const ceramic = shell(0xfff1d9, { roughness: 0.65 })
  drum(group, 113, 79, 151, ceramic, 0, 82, 0)
  drum(group, 116, 116, 19, ceramic, 0, 153, 0)
  drum(group, 109, 109, 6, shell(0x302a24), 0, 163, 0)
  drum(group, 82, 82, 15, shell(0xb98855), 0, 9, 0)
  const shades = [0x58b376, 0x81ca72, 0x289069, 0x92c360]
  for (let i = 0; i < 30; i++) {
    const t = i / 30
    leaf(
      group,
      2.4 * i,
      157,
      64 + 278 * t + 32 * Math.sin(4 * i),
      212 - 175 * t,
      40 + 13 * Math.cos(i),
      shades[i % 4],
    )
  }
  return group
}

export function island() {
  const g = new T.Group()
  const rock = shell(0x36455f, { flatShading: true })
  const moss = shell(0x45ad70, { flatShading: true })
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 23) * 152
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r * 0.83
    const m = mesh(g, new T.IcosahedronGeometry(1, 0), rock, x, -5, z)
    m.scale.set(57, 186 - r * 0.86 + 25 * Math.sin(i), 52)
    m.rotation.y = a
    const patch = mesh(g, new T.IcosahedronGeometry(1, 1), moss, x, 58 - r * 0.17, z)
    patch.scale.set(56, 45 - r * 0.13, 49)
  }
  const bark = shell(0x563322)
  pipe(
    g,
    [
      [0, 59, 0],
      [39, 115, -8],
      [-15, 189, 3],
      [-8, 252, 0],
    ],
    19,
    bark,
  )
  const leaves = [0x056351, 0x18925d, 0x5bd478, 0xb7df60]
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      x = 103 * Math.cos(a) * (1 - i * 0.062),
      z = 67 * Math.sin(a),
      y = 155 + i * 18
    pipe(
      g,
      [
        [17, 103 + i * 13, 0],
        [x * 0.67, y - 41, z * 0.45],
        [x, y, z],
      ],
      6,
      bark,
    )
    for (let k = 0; k < 5; k++) {
      const part = mesh(
        g,
        new T.IcosahedronGeometry(1, 1),
        shell(leaves[(i + k) % 4], { flatShading: true }),
        x + Math.cos(k * 2.4) * 32,
        y + Math.sin(k * 4) * 16,
        z + Math.sin(k * 2.4) * 31,
      )
      part.scale.set(43, 29, 35)
    }
  }
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4
    const t = mesh(g, new T.ConeGeometry(6, 52, 5), moss, 150 * Math.cos(a), 65, 122 * Math.sin(a))
    t.rotation.z = Math.sin(a)
    if (i % 3 === 0)
      pipe(
        g,
        [
          [154 * Math.cos(a), 35, 125 * Math.sin(a)],
          [166 * Math.cos(a), -14, 146 * Math.sin(a)],
          [152 * Math.cos(a), -60 - 48 * Math.cos(i), 133 * Math.sin(a)],
        ],
        3,
        moss,
      )
  }
  return g
}
