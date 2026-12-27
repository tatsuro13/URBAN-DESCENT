import * as T from 'three/webgpu'
import {
  attribute,
  cameraPosition,
  cos,
  cross,
  dot,
  float,
  fract,
  length,
  max,
  mix,
  mrt,
  normalize,
  positionWorld,
  pow,
  select,
  sin,
  smoothstep,
  texture,
  uniform,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { kyoto } from './courses/kyoto.js'
import { profile, rnd } from './utils.js'
import { air } from './kyoto-air.js'
import { bent, beside, gullies } from './kyoto-land.js'
import { sprays } from './kyoto-paint.js'
import { stands } from './kyoto-plan.js'

const { route } = kyoto

// Everything that hangs or moves in the air: shafts of sunlight between the trunks,
// falling leaves, mist and steam, birds before the sunset.

const instanced = (corners, attributes, count) => {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  for (const [name, [list, size]] of Object.entries(attributes)) g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(list), size))
  g.instanceCount = count
  return g
}
const put = (stage, g, material, order) => {
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = order
  stage.add(mesh)
  return mesh
}

// ------------------------------------------------------------------- shafts

// From where to where along the lane, how many and how bright.
const groves = [
  [18, 150, 20, 0.6],
  [214, 440, 26, 0.6],
  [444, 490, 8, 1],
  [492, 640, 17, 0.6],
  [644, 730, 12, 0.9],
  [732, 862, 15, 0.6],
  [866, 1012, 46, 1],
  [1012, 1110, 32, 1],
  [1166, 1280, 34, 1],
]
function shafts(stage) {
  const root = [],
    look = []
  for (const [from, to, count, strength] of groves)
    for (let i = 0; i < count; i++) {
      const r = (n) => rnd(from, i, 980 + n)
      const s = from + ((to - from) * (i + r(1))) / count
      // The sun stands to the right, so most of them end left of the lane.
      const n = -9 + 15 * r(2)
      const [x, y, z] = beside(s, Math.sign(n) || 1, Math.abs(n))
      root.push(x, y - 0.4, z, 0.35 + 1.1 * r(3) ** 1.6)
      look.push(15 + 9 * r(4), strength * (0.45 + 0.55 * r(5)), r(6) * 6.3)
    }
  const count = look.length / 3
  const g = instanced([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], { root: [root, 4], look: [look, 3] }, count)
  const material = new T.MeshBasicNodeMaterial({ name: 'shafts', forceSinglePass: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })
  const corner = attribute('position', 'vec3'),
    foot = attribute('root', 'vec4'),
    kind = attribute('look', 'vec3')
  // Each one is a ribbon along the sunlight that always shows its broad side. The
  // crowns let the light through from higher up than the sun really stands.
  const along = normalize(air.sun.add(vec3(0, 0.34, 0)))
  const middle = foot.xyz.add(along.mul(corner.y.mul(kind.x)))
  const side = normalize(cross(along, cameraPosition.sub(middle)))
  material.positionNode = middle.add(side.mul(corner.x).mul(foot.w).mul(corner.y.mul(0.7).add(0.75)))
  const u = varying(corner.x),
    v = varying(corner.y),
    strength = varying(kind.y),
    phase = varying(kind.z)
  const away = length(positionWorld.sub(cameraPosition))
  const soft = u.mul(u).oneMinus()
  const light = soft
    .mul(soft)
    .mul(smoothstep(0, 0.16, v))
    .mul(smoothstep(1, 0.45, v))
    .mul(smoothstep(2, 10, away))
    .mul(smoothstep(74, 26, away))
    .mul(strength)
    .mul(sin(air.clock.mul(0.5).add(phase)).mul(0.22).add(0.78))
  material.colorNode = vec4(air.gold.mul(vec3(1, 1.12, 1.25)).mul(air.shine).mul(light).mul(0.2), 1)
  material.mrtNode = mrt({ mask: vec4(0) })
  const mesh = put(stage, g, material, 10)
  return (distance, warm, plain) => {
    // The last ones still cross the corner of the eye a moment later.
    mesh.visible = warm || distance < groves.at(-1)[1] + 25
    g.instanceCount = plain && !warm ? 0 : count
  }
}

// ------------------------------------------------------------- falling leaves

// How many of them there are along the way, and where they come from bamboo.
const plenty = profile([
  [0, 0.35],
  [60, 0.45],
  [290, 0.6],
  [850, 0.7],
  [880, 1],
  [1270, 1],
  [1292, 0.35],
  [1390, 0.7],
  [1460, 0.85],
  [1562, 1],
  [1735, 0.8],
  [1770, 0.2],
  [2050, 0.12],
  [2250, 0.06],
  [2480, 0],
  [3010, 0],
  [3030, 0.4],
])
function leaves(stage, map) {
  const count = 260
  const seed = [],
    pic = []
  for (let i = 0; i < count; i++) {
    seed.push(rnd(i, 1, 990), rnd(i, 2, 990), rnd(i, 3, 990), rnd(i, 4, 990))
    pic.push(...sprays.leaf[(rnd(i, 5, 990) * 4) | 0])
  }
  const g = instanced([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], { seed: [seed, 4], pic: [pic, 4] }, count)
  const material = new T.MeshBasicNodeMaterial({ name: 'flutter', side: T.DoubleSide, alphaTest: 0.45 })
  const centre = uniform(new T.Vector3()),
    slender = uniform(0)
  const corner = attribute('position', 'vec3'),
    dice = attribute('seed', 'vec4'),
    at = attribute('pic', 'vec4')
  const box = vec3(24, 10, 34)
  const t = air.clock
  // They sail down in curves, wrapped into a box that travels with the rider.
  const drift = vec3(
    sin(t.mul(dice.x.mul(0.6).add(0.7)).add(dice.x.mul(40))).mul(0.6).add(t.mul(0.5)),
    t.mul(dice.w.mul(0.45).add(0.55)).negate(),
    cos(t.mul(dice.y.mul(0.5).add(0.6)).add(dice.y.mul(40))).mul(0.6).add(t.mul(0.28)),
  )
  const p = fract(dice.xyz.mul(box).add(drift).sub(centre).div(box)).sub(0.5).mul(box).add(centre)
  const a = t.mul(dice.x.mul(2.2).add(0.8)).add(dice.y.mul(6.28)),
    b = t.mul(dice.z.mul(1.9).add(0.9)).add(dice.x.mul(6.28))
  const bamboo = select(dice.w.lessThan(slender), float(1), float(0))
  const rim = length(p.sub(centre).div(box).mul(2))
  const size = dice.y
    .mul(0.028)
    .add(0.05)
    .mul(smoothstep(1, 0.8, rim))
    .mul(smoothstep(0.5, 1.6, length(p.sub(cameraPosition))))
  const x = corner.x.mul(size).mul(mix(1, 0.26, bamboo)),
    y = corner.y.mul(size).mul(mix(1, 1.35, bamboo))
  material.positionNode = p.add(vec3(cos(a).mul(x).sub(sin(a).mul(sin(b)).mul(y)), cos(b).mul(y), sin(a).mul(x).add(cos(a).mul(sin(b)).mul(y))))
  const q = varying(corner.xy),
    kind = varying(bamboo),
    tone = varying(dice.z)
  const image = texture(map, varying(mix(at.xy, at.zw, corner.xy.mul(0.5).add(0.5))))
  const blade = smoothstep(0, 0.12, q.y.mul(q.y).oneMinus().sub(q.x.abs()))
  const ray = normalize(positionWorld.sub(cameraPosition))
  const through = pow(max(dot(ray, air.sun), 0), 3).mul(air.shine)
  const light = air.tint.mul(tone.mul(0.4).add(0.72)).add(air.gold.mul(through.mul(1.4).add(air.shine.mul(0.12))))
  const colour = mix(image.rgb, mix(vec3(0.5, 0.42, 0.1), vec3(0.4, 0.5, 0.14), tone), kind)
  material.colorNode = vec4(colour.mul(light), mix(image.a, blade, kind))
  const mesh = put(stage, g, material, 1)
  const ahead = new T.Vector3()
  return (camera, distance, warm, plain) => {
    const share = plenty(distance)
    mesh.visible = warm || share > 0.01
    g.instanceCount = Math.max(1, Math.round(count * share * (plain ? 0.35 : 1)))
    if (warm) return
    camera.getWorldDirection(ahead)
    ahead.y = 0
    centre.value.copy(camera.position).addScaledVector(ahead.normalize(), 13.5)
    centre.value.y -= 0.6
    slender.value = distance > 850 && distance < 1284 ? 0.92 : 0
  }
}

// --------------------------------------------------------------- mist, steam

function wisps(stage, grain) {
  const root = [],
    look = [],
    tint = [],
    where = []
  const add = (s, [x, y, z], size, [rise, broad, speed, phase], colour, alpha) => {
    root.push(x, y, z, size)
    look.push(rise, broad, speed, phase)
    tint.push(...colour, alpha)
    where.push(s)
  }
  // Mist lies between the bamboo and over the brooks.
  for (let i = 0; i < 46; i++) {
    const r = (n) => rnd(i, n, 991)
    const s = 872 + (406 * (i + r(1))) / 46
    const k = i % 2 ? 1 : -1
    if (s > 1112 && s < 1168) continue
    const p = beside(s, k, 2.6 + 8 * r(2))
    p[1] += 0.55 + 0.5 * r(3)
    add(s, p, 1.5 + 1.1 * r(4), [0, 3.2, 0.012 + 0.01 * r(5), r(6)], [0.95, 0.9, 0.58], 0.2 + 0.1 * r(7))
  }
  // Spray at the foot of the waterfall and mist in the ravines.
  const foot = bent(gullies[1], -19)
  for (let i = 0; i < 9; i++) {
    const r = (n) => rnd(i, n, 992)
    const p = beside(foot + 5 * (r(1) - 0.5), -1, 13.5 + 2 * r(2))
    add(foot, p, 1.9 + 1.4 * r(3), [2.4 + 2 * r(4), 1.4, 0.16 + 0.08 * r(5), r(6)], [0.95, 0.9, 0.88], 0.17)
  }
  for (const [mid, x0, x1] of [
    [463, -14, 12],
    [688, -10, 16],
    [1140, -16, 18],
    [1196, -12, 14],
  ])
    for (let i = 0; i < 6; i++) {
      const r = (n) => rnd(i, mid + n, 993)
      const x = x0 + ((x1 - x0) * (i + r(1))) / 6
      const w = route(mid).w
      const p = beside(mid + 3 * (r(2) - 0.5), x < 0 ? -1 : 1, Math.max(0, Math.abs(x) - w))
      p[1] += 0.7
      add(mid, p, 1.1 + 0.7 * r(3), [0.3, 2.6, 0.03, r(4)], [0.92, 0.84, 0.78], 0.16)
    }
  // Kettles, grills and noodle pots: steam in the light of the lanterns.
  const pots = [
    [1856, -1, 2.6],
    [1879, -1, 2.8],
    ...stands.filter((_, i) => i % 3 === 0).map(({ s, k, n }) => [s + 0.5, k, n + 0.3]),
    ...[2496, 2513, 2531, 2549, 2567].map((s, i) => [s, i % 2 ? 1 : -1, -0.1]),
    [2734, -1, 2.4],
    [2812, 1, 2.2],
    [2872, -1, 2.5],
  ]
  for (const [i, [s, k, n]] of pots.entries())
    for (let j = 0; j < 3; j++) {
      const [x, , z] = beside(s, k, Math.max(0, n))
      const y = route(s).y + 1.05
      add(s, [x, y, z], 0.34 + 0.1 * rnd(i, j, 994), [1.7, 0.8, 0.24 + 0.06 * rnd(i, j, 995), j / 3 + 0.1 * rnd(i, 3, 994)], [1, 0.86, 0.68], 0.34)
    }
  const order = where.map((_, i) => i).sort((a, b) => where[a] - where[b])
  const sorted = (list, n) => order.flatMap((i) => list.slice(i * n, i * n + n))
  const count = where.length
  const g = instanced([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], { root: [sorted(root, 4), 4], look: [sorted(look, 4), 4], tint: [sorted(tint, 4), 4] }, count)
  const material = new T.MeshBasicNodeMaterial({ name: 'wisps', forceSinglePass: true, transparent: true, depthWrite: false, side: T.DoubleSide })
  const corner = attribute('position', 'vec3'),
    base = attribute('root', 'vec4'),
    kind = attribute('look', 'vec4'),
    own = attribute('tint', 'vec4')
  const life = fract(air.clock.mul(kind.z).add(kind.w))
  const still = kind.x.lessThan(0.5)
  const grow = select(still, float(1), life.mul(1.3).add(0.5))
  const middle = base.xyz.add(vec3(life.mul(kind.x).mul(0.22), life.mul(kind.x), life.mul(kind.x).mul(0.1)))
  const facing = normalize(cameraPosition.sub(middle))
  const side = normalize(vec3(facing.z, 0, facing.x.negate()))
  const rise = cross(facing, side)
  material.positionNode = middle.add(side.mul(corner.x.mul(base.w).mul(kind.y).mul(grow))).add(rise.mul(corner.y.mul(base.w).mul(grow)))
  const q = varying(corner.xy),
    shown = varying(select(still, sin(air.clock.mul(kind.z.mul(20)).add(kind.w.mul(6.28))).mul(0.25).add(0.75), sin(life.mul(3.1416)))),
    colour = varying(own),
    phase = varying(kind.w)
  const away = varying(length(cameraPosition.sub(middle)))
  const puff = texture(grain, q.mul(vec2(0.17, 0.12)).add(vec2(phase, phase.mul(3.7).sub(air.clock.mul(0.035)))))
  const soft = max(length(q).oneMinus(), 0)
  const cover = soft
    .mul(soft)
    .mul(soft.mul(-1).add(2))
    .mul(smoothstep(0.25, 0.75, puff.r.mul(0.7).add(puff.g.mul(0.3))).mul(1.3).add(0.15))
    .mul(shown)
    .mul(colour.w)
    .mul(smoothstep(1.2, 5, away))
    .mul(smoothstep(105, 60, away))
  const light = air.tint.mul(0.72).add(air.gold.mul(air.shine).mul(0.34)).add(vec3(1, 0.56, 0.25).mul(air.lamps).mul(0.42))
  material.colorNode = vec4(colour.rgb.mul(light), cover.min(0.85))
  material.mrtNode = mrt({ mask: vec4(0, 0, 0, cover) })
  const mesh = put(stage, g, material, 11)
  const places = where.sort((a, b) => a - b)
  return (distance, warm, plain) => {
    mesh.visible = warm || (!plain && places.some((s) => s > distance - 5 && s < distance + 110))
  }
}

// -------------------------------------------------------------------- birds

// Geese on their way home, in wedges before the evening sky: where a wedge passes,
// where it is heading, over how many metres, and which part of the ride sees it.
const wedges = [
  { at: [120, 8, -170], to: [-0.9, 0.02, -0.42], range: 420, birds: 17, phase: 0.5 },
  { at: [300, -262, -1590], to: [-0.95, 0.03, -0.3], range: 460, birds: 23, phase: 0.1 },
  { at: [360, -238, -1660], to: [-0.95, 0.03, -0.3], range: 460, birds: 13, phase: 0.62 },
]
function birds(stage) {
  const place = [],
    look = []
  for (const [w, { at, to, range, birds: count, phase }] of wedges.entries()) {
    const l = Math.hypot(to[0], to[2])
    const [dx, dz] = [to[0] / l, to[2] / l]
    for (let i = 0; i < count; i++) {
      const row = Math.ceil(i / 2) * (1 + 0.06 * rnd(w, i, 996)),
        k = i % 2 ? 1 : -1
      const [back, out] = [row * 2.5, k * row * (k > 0 ? 1.9 : 2.3)]
      place.push(at[0] - dx * back - dz * out, at[1] + 1.2 * rnd(i, w, 997) - row * 0.12, at[2] - dz * back + dx * out)
      look.push(Math.atan2(dx, -dz), range, phase, rnd(i, w, 998))
    }
  }
  const count = look.length / 4
  const g = new T.InstancedBufferGeometry()
  // Two wings, a body and a neck. The third number says how far out a point lies.
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0.16, 0, 0, -0.2, 0, 0.55, -0.04, 0.55, 0, 0.16, 0, 0, -0.2, 0, -0.55, -0.04, 0.55, 0.55, 0.1, 0.55, 0.55, -0.1, 0.55, 1.08, -0.2, 1, -0.55, 0.1, 0.55, -0.55, -0.1, 0.55, -1.08, -0.2, 1, -0.06, -0.42, 0, 0.06, -0.42, 0, 0, 0.62, 0], 3),
  )
  g.setAttribute('place', new T.InstancedBufferAttribute(new Float32Array(place), 3))
  g.setAttribute('look', new T.InstancedBufferAttribute(new Float32Array(look), 4))
  g.instanceCount = count
  const material = new T.MeshBasicNodeMaterial({ name: 'geese', side: T.DoubleSide })
  const p = attribute('position', 'vec3'),
    base = attribute('place', 'vec3'),
    kind = attribute('look', 'vec4')
  const go = fract(air.clock.mul(9.5).div(kind.y).add(kind.z)).sub(0.5).mul(kind.y)
  const [c, s] = [cos(kind.x), sin(kind.x)]
  const beat = sin(air.clock.mul(6.6).add(kind.w.mul(6.28)))
  const x = p.x.mul(beat.abs().mul(-0.12).add(1)),
    y = p.z.mul(beat).mul(0.42),
    z = p.y
  const sway = sin(air.clock.mul(0.7).add(kind.w.mul(20))).mul(0.4)
  material.positionNode = base
    .add(vec3(s.mul(go), go.mul(0.03).add(sway), c.mul(go).negate()))
    .add(vec3(c.mul(x).add(s.mul(z)), y, s.mul(x).sub(c.mul(z))))
  material.colorNode = vec4(air.tint.mul(vec3(0.12, 0.09, 0.1)), 1)
  const mesh = put(stage, g, material, 1)
  return (distance, warm) => {
    mesh.visible = warm || distance < 190 || (distance > 1284 && distance < 1735)
  }
}

export function adrift(stage, { map, grain }) {
  const rays = shafts(stage),
    fall = leaves(stage, map),
    haze = wisps(stage, grain),
    geese = birds(stage)
  return (camera, distance, warm, options) => {
    const plain = options?.quality === 'low' || !!options?.lean
    rays(distance, warm, plain)
    fall(camera, distance, warm, plain)
    haze(distance, warm, plain)
    geese(distance, warm)
  }
}
