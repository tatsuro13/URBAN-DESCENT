import * as T from 'three/webgpu'
import {
  attribute,
  cameraPosition,
  cos,
  dot,
  max,
  normalize,
  positionWorld,
  pow,
  sin,
  transformNormalToView,
  varying,
  vec3,
  vec4,
} from 'three/tsl'
import { hue, up } from './kit.js'
import { rnd } from './utils.js'
import { air } from './valley-air.js'
import { beside, drawn, reach } from './valley-land.js'
import { douro } from './courses/douro.js'

const { point } = douro

// One tuft of each kind. Blades are flat strips; x and z lean outwards, y is
// the height above the root and the third number grows from root to tip.
const forms = {
  straw() {
    const g = []
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4 + rnd(i, 1) * 0.7,
        root = 0.13 * Math.sqrt(rnd(i, 5)),
        lean = 0.06 + 0.42 * rnd(i, 2) ** 1.5,
        tall = 0.45 + 0.55 * rnd(i, 3),
        wide = 0.0065 + 0.005 * rnd(i, 4)
      const dir = [Math.cos(a), Math.sin(a)],
        side = [-dir[1] * wide, dir[0] * wide]
      const at = (t, k) => {
        const out = root + lean * t * t
        return [dir[0] * out + side[0] * k, tall * (t - 0.32 * t * t * lean), dir[1] * out + side[1] * k, t]
      }
      g.push(
        at(0, -1),
        at(0, 1),
        at(0.55, 0.9),
        at(0, -1),
        at(0.55, 0.9),
        at(0.55, -0.9),
        at(0.55, -0.9),
        at(0.55, 0.9),
        at(1, 0),
      )
      // Every third stem carries a seed head.
      if (i % 3) continue
      const tip = (t, k) => {
        const p = at(t, 0)
        return [p[0] + side[0] * k * 2.4, p[1] + (t - 1) * 0.02, p[2] + side[1] * k * 2.4, 1]
      }
      g.push(tip(0.8, 0), tip(0.9, 1), tip(1.03, 0), tip(0.8, 0), tip(1.03, 0), tip(0.9, -1))
    }
    return g
  },
  fern() {
    const g = []
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + rnd(i, 11) * 0.5,
        long = 0.75 + 0.35 * rnd(i, 12),
        rise = 0.62 + 0.3 * rnd(i, 13)
      const dir = [Math.cos(a), Math.sin(a)]
      const mid = (t) => [dir[0] * long * t, rise * long * (1.35 * t - 0.85 * t * t), dir[1] * long * t]
      for (let j = 1; j < 8; j++) {
        const t = j / 8,
          size = 0.23 * long * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.85))
        const c = mid(t),
          d = mid(t + 0.1)
        for (const k of [-1, 1]) {
          const tip = [
            c[0] - dir[1] * size * k + dir[0] * size * 0.45,
            c[1] - size * 0.22,
            c[2] + dir[0] * size * k + dir[1] * size * 0.45,
          ]
          g.push([...c, t], [...d, t], [...tip, 1])
        }
      }
    }
    return g
  },
  heath() {
    const g = []
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        lean = Math.sqrt((i + 0.5) / 46) * 1.05,
        tall = (0.6 + 0.4 * rnd(i, 21)) * Math.cos(lean * 0.8)
      const dir = [Math.cos(a), Math.sin(a)]
      const out = Math.sin(lean) * 0.62
      const at = (t, k) => [
        dir[0] * (out * t * t + 0.05) - dir[1] * k,
        tall * t,
        dir[1] * (out * t * t + 0.05) + dir[0] * k,
        0.15 + 0.85 * t,
      ]
      g.push(at(0.1, -0.008), at(0.1, 0.008), at(1, 0))
      // Tiny leaves stand along the upper half of every twig.
      for (let j = 0; j < 4; j++) {
        const t = 0.5 + 0.14 * j,
          k = j % 2 ? 1 : -1
        g.push(at(t, 0), at(t + 0.09, k * 0.055), at(t + 0.13, k * 0.012))
      }
    }
    return g
  },
}
const shapes = Object.fromEntries(
  Object.entries(forms).map(([name, make]) => [name, new Float32Array(make().flat())]),
)

let made
export function tuftMaterial() {
  if (made) return made
  const material = (made = new T.MeshLambertNodeMaterial({ side: T.DoubleSide }))
  const root = attribute('root', 'vec4'),
    look = attribute('look', 'vec4'),
    blade = attribute('blade', 'vec4')
  const turn = look.w
  const x = blade.x.mul(cos(turn)).sub(blade.z.mul(sin(turn))),
    z = blade.x.mul(sin(turn)).add(blade.z.mul(cos(turn)))
  const gust = sin(air.clock.mul(2.3).add(root.x.mul(0.5)).add(root.z.mul(0.41)))
    .mul(0.6)
    .add(sin(air.clock.mul(5.1).add(root.x.mul(1.7))).mul(0.25))
  const bend = blade.w.mul(blade.w).mul(gust).mul(0.07)
  material.positionNode = root.xyz.add(vec3(x.add(bend), blade.y, z.add(bend.mul(0.7))).mul(root.w))
  material.normalNode = transformNormalToView(vec3(0, 1, 0))
  // At the rim of a blade it is read a little outside, where it would run on without end.
  const tip = varying(blade.w).clamp(0, 1.5),
    tint = varying(look.xyz)
  const ray = normalize(positionWorld.sub(cameraPosition))
  const through = pow(max(dot(ray, air.sun), 0), 3).mul(air.shine)
  material.colorNode = vec4(tint.mul(tip.mul(0.95).add(0.3)), 1)
  // Low sun shines through the upper half of every blade.
  material.emissiveNode = tint.mul(tip.mul(tip)).mul(through).mul(0.55)
  return material
}

// Plants of one kind for a block.
export class Tufts {
  constructor(kind) {
    this.kind = kind
    this.root = []
    this.look = []
  }
  add([x, y, z], size, tint, turn) {
    this.root.push(x, y, z, size)
    this.look.push(tint[0], tint[1], tint[2], turn)
  }
  mesh(material, parent) {
    const count = this.look.length / 4
    if (!count) return
    const g = new T.InstancedBufferGeometry()
    const blade = shapes[this.kind].slice()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array((blade.length / 4) * 3), 3))
    g.setAttribute('blade', new T.BufferAttribute(blade, 4))
    g.setAttribute('root', new T.InstancedBufferAttribute(new Float32Array(this.root), 4))
    g.setAttribute('look', new T.InstancedBufferAttribute(new Float32Array(this.look), 4))
    g.instanceCount = count
    const box = new T.Box3()
    const p = new T.Vector3()
    for (let i = 0; i < count; i += 3) box.expandByPoint(p.fromArray(this.root, i * 4))
    g.boundingSphere = box.expandByScalar(1.5).getBoundingSphere(new T.Sphere())
    const mesh = new T.Mesh(g, material)
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
}

// Where the boughs lie on their sheet, see valley-kit.js: the top of a crown,
// then four rounded clumps.
const top = [0, 0.5, 0.6667, 1]
export const clumps = [
  [0.6667, 0.5, 1, 1],
  [0, 0, 0.3333, 0.5],
  [0.3333, 0, 0.6667, 0.5],
  [0.6667, 0, 1, 0.5],
]
// An upright picture of leaves. `tilt` leans it back, `turn` is its heading.
function leaves(b, [x, y, z], w, h, turn, tilt, [u0, v0, u1, v1], tint) {
  const c = Math.cos(turn) * w * 0.5,
    s = Math.sin(turn) * w * 0.5
  const lx = -Math.sin(turn) * Math.sin(tilt) * h * 0.5,
    lz = Math.cos(turn) * Math.sin(tilt) * h * 0.5,
    ly = Math.cos(tilt) * h * 0.5
  b.boughs.face(
    [x - c - lx, y - ly, z - s - lz],
    [x + c - lx, y - ly, z + s - lz],
    [x + c + lx, y + ly, z + s + lz],
    [x - c + lx, y + ly, z - s + lz],
    tint,
    u0,
    v0,
    u1,
    v1,
  )
}

// A cork oak. The lower trunk was stripped a few summers ago and is deep red.
export function corkOak(
  b,
  foot,
  { seed, thick = 0.34, tall = 2.9, lean = [0, 0], size = 6, turn = 0, tint = 1, bare = 0.74 },
  fine,
) {
  const r = (n) => rnd(seed, n, 91)
  if (!fine) {
    for (const a of [turn, turn + 1.5]) {
      const w = size * 1.12,
        h = w * 1.5
      const [x, y, z] = foot
      b.leaves.face(
        [x - Math.cos(a) * w * 0.5, y - 0.2, z - Math.sin(a) * w * 0.5],
        [x + Math.cos(a) * w * 0.5, y - 0.2, z + Math.sin(a) * w * 0.5],
        [x + Math.cos(a) * w * 0.5, y + h, z + Math.sin(a) * w * 0.5],
        [x - Math.cos(a) * w * 0.5, y + h, z - Math.sin(a) * w * 0.5],
        hue(0xffffff, tint),
        0,
        0,
        1,
        1,
      )
    }
    return
  }
  const bow = (r(1) - 0.5) * 0.5
  const at = (t) => [
    foot[0] + lean[0] * t * t + bow * Math.sin(t * 3.1) * 0.6,
    foot[1] - 0.25 + (tall + 0.25) * t,
    foot[2] + lean[1] * t * t + bow * Math.sin(t * 2.6 + 1) * 0.5,
  ]
  const path = [0, 0.14, 0.32, 0.52, bare].map(at)
  const white = hue(0xffffff, tint * 1.05),
    dim = hue(0xffffff, tint * 0.62)
  b.bark.tube(
    path,
    [1.45, 1.08, 0.96, 0.95, 0.9].map((k) => k * thick),
    [dim, white, white, white, white],
    9,
    1,
    0.45,
    0.02,
  )
  const upper = [bare - 0.015, 0.88, 1].map(at)
  b.bark.tube(
    upper,
    [1.06, 1.02, 0.98].map((k) => k * thick),
    white,
    9,
    1,
    0.3,
    0.52,
  )
  const fork = at(1)
  for (let i = 0; i < 4; i++) {
    const a = turn + i * 1.57 + r(i + 3) * 0.8
    const long = (1.3 + 1.2 * r(i + 6)) * (size / 6)
    const out = [Math.cos(a), Math.sin(a)]
    const limb = [0, 0.4, 1].map((t) => [
      fork[0] + out[0] * long * t,
      fork[1] - 0.12 + long * (0.6 * t + 0.42 * t * t),
      fork[2] + out[1] * long * t,
    ])
    b.bark.tube(limb, [0.62 * thick, 0.36 * thick, 0.12 * thick], white, 5, 1, 0.4, 0.55)
    const w = size * (0.5 + 0.18 * r(i + 9))
    leaves(
      b,
      up(limb[2], 0.5),
      w * 1.15,
      w * 1.15,
      a + Math.PI / 2 + (r(i + 12) - 0.5),
      0.3,
      clumps[(i + (seed & 3)) & 3],
      hue(0xffffff, tint * (0.8 + 0.3 * r(i + 15))),
    )
  }
  for (let i = 0; i < 3; i++) {
    const w = size * (0.95 + 0.2 * r(i + 20))
    leaves(
      b,
      [fork[0] + (r(i + 23) - 0.5), fork[1] + size * 0.42, fork[2] + (r(i + 26) - 0.5)],
      w,
      w * 0.52,
      turn + i * 1.05 + 0.3,
      (r(i + 29) - 0.5) * 0.5,
      top,
      hue(0xffffff, tint * (0.85 + 0.3 * r(i + 32))),
    )
  }
  // Leaves seen from below close the crown.
  const [x, y, z] = up(fork, size * 0.36)
  const w = size * 0.55
  b.boughs.face(
    [x - w, y, z - w],
    [x + w, y + 0.4, z - w],
    [x + w, y, z + w],
    [x - w, y + 0.4, z + w],
    hue(0xffffff, tint * 0.6),
    ...clumps[seed & 3],
  )
}

// A row of vines across the line of travel, from one side to the other.
export function vinesAcross(b, s, from, to, ground, tint = 1) {
  const shift = rnd(Math.round(s * 10), 6)
  for (let x = from; x < to - 0.1; x += 3.72) {
    const p = point(s, x),
      q = point(s, Math.min(to, x + 3.72))
    p[1] = ground(s, x) - 0.03
    q[1] = ground(s, Math.min(to, x + 3.72)) - 0.03
    const v = shift + (Math.min(to, x + 3.72) - x) / 3.72
    b.vines.face(
      p,
      q,
      up(q, 1.24),
      up(p, 1.24),
      hue(0xffffff, tint),
      shift,
      0,
      v,
      1,
      hue(0xffffff, tint * 0.6),
    )
  }
}
// A row of vines on its wire. Each picture shows 3.7 m of the row.
export function vineRow(b, s, t, k, n, { lift = 0, tall = 1.24, tint = 1 }, fine) {
  if (drawn(n, reach(s, k)) < n * 0.62) return
  const shift = rnd(Math.round(n * 10), k, 5)
  const u = s / 3.72 + shift,
    v = t / 3.72 + shift
  const p = beside(s, k, n, lift - 0.03),
    q = beside(t, k, n, lift - 0.03)
  const c = hue(0xffffff, tint)
  b.vines.face(p, q, up(q, tall), up(p, tall), c, u, 0, v, 1, hue(0xffffff, tint * 0.6))
  if (!fine) return
  const a = beside(s, k, n + 0.22, lift - 0.03),
    d = beside(t, k, n + 0.22, lift - 0.03)
  b.vines.face(
    a,
    d,
    up(d, tall * 0.96),
    up(a, tall * 0.96),
    hue(0xffffff, tint * 0.82),
    u + 0.37,
    0,
    v + 0.37,
    1,
    hue(0xffffff, tint * 0.45),
  )
  // Shoots reach across the top, so the row has some depth from above.
  const e = beside(s, k, n - 0.14, lift + tall * 0.52),
    f = beside(t, k, n - 0.14, lift + tall * 0.52),
    g = beside(s, k, n + 0.4, lift + tall * 0.86),
    h = beside(t, k, n + 0.4, lift + tall * 0.86)
  b.vines.face(e, f, h, g, hue(0xffffff, tint * 1.05), u + 0.6, 0.5, v + 0.6, 0.97)
}
