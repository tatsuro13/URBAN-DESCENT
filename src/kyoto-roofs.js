import * as T from 'three/webgpu'
import {
  attribute,
  cameraPosition,
  dot,
  float,
  floor,
  fract,
  hash,
  length,
  max,
  mix,
  mrt,
  normalize,
  positionWorld,
  pow,
  pow4,
  reflect,
  select,
  smoothstep,
  texture,
  transformNormalToView,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { noise, rnd } from './utils.js'
import { air } from './kyoto-air.js'
import { brook, cover, ground, hills, nearest, shore, yard } from './kyoto-land.js'
import { atShrine } from './kyoto-plan.js'
import { pagodaAt } from './kyoto-temple.js'

// The sea of tiled roofs around the lane: thousands of small houses, one mesh per
// quarter of the town.

const tile = 420

// How far the houses at the lane reach back.
const strip = (s, k) => {
  if (s > 1846 && s < 1892 && k < 0) return 21
  if (s > 1846 && s < 1892) return 7
  if (s > 2580 && s < 2660) return 23
  if (s > 2655 && s < 2985) return k < 0 ? 37 : 19
  if (s < 1744) return 30
  return 13.5
}
export function plots() {
  const list = []
  let i = 0
  const cell = [8.6, 13.2]
  for (let v = -1585; v > -3260; v -= cell[1])
    for (let u = -330; u < 470; u += cell[0]) {
      i++
      // Two rows of houses stand back to back, then comes a lane.
      const row = Math.round(-v / cell[1])
      const bend = 0.16 * noise(u / 260, v / 260, 971)
      const x = u * Math.cos(bend) + (row % 2 ? 1.5 : -1.5) * Math.sin(bend)
      const z = v + (row % 2 ? 1.6 : -1.6) + 14 * noise(u / 190, v / 190, 972) + (u - 60) * -0.06
      const r = (n) => rnd(i, n, 973)
      if (r(1) < 0.05) continue
      const bank = z < -2360 || Math.abs(x) > 480 ? shore(x, z) : undefined
      if (bank && bank.d < 13) continue
      const open = hills(x, z, bank)
      const [, city] = cover(x, z, open, bank)
      if (city < 0.62) continue
      if (Math.hypot(x - pagodaAt[0], z - pagodaAt[1]) < 28 || atShrine(x, z, 6)) continue
      if (z < -2900 && r(2) < 0.25) continue
      const { s, n } = nearest(x, z)
      const k = n < 0 ? -1 : 1,
        off = Math.abs(n)
      if (z > -2990 && off < strip(s, k) + 5) continue
      if (s > 2222 && s < 2254 && off < (k < 0 ? 39 : 120)) continue
      if (s > brook.from - 12 && s < brook.to + 60 && n < 0 && n > -38) continue
      if (s > 2984 && off < 34 && z > -2896 - yard) continue
      const y = off < 52 ? ground(x, z) : open
      const w = cell[0] * (0.86 + 0.12 * r(3)),
        d = 8.6 + 3.6 * r(4)
      const far = off > 260
      list.push({ x, y: y - 0.3, z, turn: -bend + (r(5) - 0.5) * 0.05 + (r(6) > 0.82 ? Math.PI / 2 : 0), w, d, h: 3.6 + 2.7 * r(7) + (r(8) > 0.965 ? 3.4 : 0), pitch: 0.38 + 0.12 * r(9), tone: 0.72 + 0.5 * r(10), kind: r(11), seed: r(12), far })
    }
  return list
}

// A house one unit wide, deep and high: walls, two slopes, eaves, ridge. The fourth
// number tells wall (0), gable (1), roof (2) and ridge (3).
function shape() {
  const pos = [],
    normal = [],
    part = [],
    index = []
  const quad = (a, b, c, d, n, k) => {
    const i = pos.length / 3
    pos.push(...a, ...b, ...c, ...d)
    for (let j = 0; j < 4; j++) {
      normal.push(...n)
      part.push(k)
    }
    index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  const e = 0.5
  quad([-e, 0, e], [e, 0, e], [e, 1, e], [-e, 1, e], [0, 0, 1], 0)
  quad([e, 0, -e], [-e, 0, -e], [-e, 1, -e], [e, 1, -e], [0, 0, -1], 0)
  quad([e, 0, e], [e, 0, -e], [e, 1, -e], [e, 1, e], [1, 0, 0], 0)
  quad([-e, 0, -e], [-e, 0, e], [-e, 1, e], [-e, 1, -e], [-1, 0, 0], 0)
  // Above the walls y counts from 1 at the eave to 2 at the ridge.
  quad([e, 1, e], [e, 1, -e], [e, 2, 0], [e, 2, 0], [1, 0, 0], 1)
  quad([-e, 1, -e], [-e, 1, e], [-e, 2, 0], [-e, 2, 0], [-1, 0, 0], 1)
  for (const k of [1, -1]) {
    quad([-k * 0.54, 1, k * 0.58], [k * 0.54, 1, k * 0.58], [k * 0.54, 2, 0], [-k * 0.54, 2, 0], [0, 1, k], 2)
    quad([-k * 0.54, 0.96, k * 0.58], [k * 0.54, 0.96, k * 0.58], [k * 0.54, 1, k * 0.58], [-k * 0.54, 1, k * 0.58], [0, 0, k], 3)
  }
  quad([-0.55, 1.98, 0.018], [0.55, 1.98, 0.018], [0.55, 2.1, 0.012], [-0.55, 2.1, 0.012], [0, 0.6, 0.8], 3)
  quad([0.55, 1.98, -0.018], [-0.55, 1.98, -0.018], [-0.55, 2.1, -0.012], [0.55, 2.1, -0.012], [0, 0.6, -0.8], 3)
  return { pos, normal, part, index }
}

export function roofs(stage, tileMap, grain, list) {
  const base = shape()
  const material = new T.MeshLambertNodeMaterial({ name: 'roofs', side: T.DoubleSide })
  const root = attribute('root', 'vec4'),
    size = attribute('size', 'vec4'),
    look = attribute('look', 'vec4'),
    corner = attribute('position', 'vec3'),
    face = attribute('normal', 'vec3'),
    part = attribute('part', 'float')
  const c = root.w.cos(),
    s = root.w.sin()
  const rise = size.w.mul(size.y).mul(0.58)
  const high = select(corner.y.greaterThan(1), size.z.add(corner.y.sub(1).mul(rise)), corner.y.mul(size.z))
  const x = corner.x.mul(size.x),
    z = corner.z.mul(size.y)
  // The walls go down into the slope.
  const level = select(corner.y.lessThan(0.5), float(-2.6), high)
  material.positionNode = root.xyz.add(vec3(x.mul(c).sub(z.mul(s)), level, x.mul(s).add(z.mul(c))))
  // The slope of the roof decides how it catches the low sun.
  const n = select(part.greaterThan(1.5).and(part.lessThan(2.5)), vec3(0, 1, face.z.mul(size.w)), face)
  const turned = normalize(vec3(n.x.mul(c).sub(n.z.mul(s)), n.y, n.x.mul(s).add(n.z.mul(c))))
  material.normalNode = transformNormalToView(turned)
  const out = varying(turned)
  // Packed together, because the graphics card passes on sixteen values at most.
  const { x: tone, y: style, z: seed } = varying(look.xyz)
  const form = varying(vec4(size.xyz, rise))
  const { z: walls, w: peak } = form
  const { x: kind, y: facing, z: slope } = varying(vec3(part, face.z.abs(), corner.y.sub(1).mul(size.y).mul(0.64)))
  const local = varying(vec3(x, level, z))
  const roof = texture(tileMap, vec2(local.x.div(1.06), slope.div(0.94))).rgb
  const stain = texture(grain, positionWorld.xz.div(23)).r
  const tiles = roof.mul(tone).mul(stain.mul(0.5).add(0.76))
  const away = length(positionWorld.sub(cameraPosition))
  // Under the eaves runs the front with lattices below and low barred windows above, at the
  // ends stand the gables. Everything is measured from the corners of the house itself, in
  // whole bays, so that no window is cut and none sits askew.
  const front = facing.greaterThan(0.5)
  const across = select(front, local.x, local.z),
    wide = select(front, form.x, form.y)
  const place = across.div(wide).add(0.5).mul(floor(wide.div(2.1).add(0.5)))
  const bay = fract(place)
  const band = (v, lo, hi, soft) => smoothstep(lo - soft, lo + soft, v).mul(smoothstep(hi + soft, hi - soft, v))
  const below = walls.sub(local.y)
  // Boards and bars melt into one tone before they would be finer than a pixel.
  const boards = mix(float(0.87), fract(across.div(0.29)).sub(0.5).abs().mul(0.5).add(0.75), smoothstep(100, 40, away))
  const gaps = mix(float(0.52), smoothstep(0.12, 0.24, fract(across.div(0.24)).sub(0.5).abs()), smoothstep(36, 15, away))
  // The seed of a hash has to be positive.
  const dice = hash(floor(place).mul(7.3).add(seed.mul(977)).add(select(front, out.z.sign().add(1), float(3))).add(below.lessThan(1.6).select(131, 0)))
  const upstairs = band(below, 0.55, 1.3, 0.04).mul(walls.greaterThan(4.6).select(1, 0))
  const downstairs = band(local.y, 0.35, 2.05, 0.04)
  const hatch = band(across, -0.55, 0.55, 0.04).mul(band(below, 0.7, 1.35, 0.04)).mul(seed.greaterThan(0.55).select(1, 0))
  const open = select(front, band(bay, 0.09, 0.91, 0.02).mul(upstairs.max(downstairs)), hatch).mul(kind.lessThan(0.5).select(1, 0)).toVar()
  // Dark cedar boards, ochre clay or, on a storehouse, white lime.
  const wood = mix(vec3(0.07, 0.047, 0.032), vec3(0.062, 0.056, 0.05), fract(seed.mul(17))).mul(boards)
  const clay = mix(vec3(0.27, 0.18, 0.1), vec3(0.4, 0.37, 0.31), smoothstep(0.86, 0.88, style)).mul(stain.mul(0.5).add(0.66))
  // On the gable one post and one beam carry the ridge, and dark boards follow the roof.
  const verge = walls.add(peak.mul(across.abs().div(wide).mul(2).oneMinus())).sub(local.y)
  const frame = kind.greaterThan(0.5).select(smoothstep(0.34, 0.28, verge).max(smoothstep(0.11, 0.08, across.abs())).max(band(below, -0.16, 0.1, 0.02)), band(below, -0.1, 0.16, 0.02).max(smoothstep(0.1, 0.07, wide.mul(0.5).sub(across.abs()))))
  const plaster = style.greaterThan(0.36).select(smoothstep(2.52, 2.58, local.y), 0)
  const skin = mix(wood, clay, plaster.mul(frame.oneMinus()))
  // A small tiled roof runs along the front between the storeys.
  const pent = select(front, band(local.y, 2.28, 2.62, 0.02), float(0)).mul(walls.greaterThan(4.6).select(1, 0))
  const wall = mix(mix(skin, vec3(0.04, 0.03, 0.022).mul(gaps.oneMinus().add(0.5)), open), vec3(0.075, 0.085, 0.1), pent).mul(local.y.div(3).clamp(0, 1).mul(0.45).add(0.55))
  const colour = select(kind.greaterThan(2.5), tiles.mul(0.55), select(kind.greaterThan(1.5), tiles, wall))
  material.colorNode = vec4(colour, 1)
  const eye = normalize(positionWorld.sub(cameraPosition))
  const flat = pow4(max(dot(eye, out).negate(), 0).oneMinus())
  const glint = pow(max(dot(reflect(eye, out), air.sun), 0), 9).mul(air.shine)
  const wet = roof.g.mul(3).min(1).mul(kind.greaterThan(1.5).select(1, 0))
  // In every third house nobody is at home, in the others most rooms are lit.
  const home = fract(seed.mul(313)).greaterThan(0.34).select(dice.greaterThan(0.42).select(1, 0), 0)
  const lamp = open.mul(home).mul(pent.oneMinus()).mul(air.rooms).mul(gaps.mul(0.85).add(0.15)).mul(fract(dice.mul(57)).mul(0.6).add(0.45))
  material.emissiveNode = air.sheen
    .mul(flat)
    .mul(0.5)
    .add(air.gold.mul(glint).mul(0.16))
    .mul(wet)
    .add(vec3(1, 0.56, 0.23).mul(lamp).mul(1.15))
    // Lamps in the lanes light the walls from below.
    .add(colour.mul(vec3(1, 0.55, 0.24)).mul(air.night).mul(local.y.div(5).oneMinus().clamp(0, 1)).mul(0.55))
  material.mrtNode = mrt({ mask: vec4(lamp.mul(0.3).mul(smoothstep(400, 60, away)), 0, 0, 1) })

  const cells = new Map()
  for (const p of list) {
    const key = Math.floor(p.x / tile) + ',' + Math.floor(p.z / tile)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(p)
  }
  const meshes = []
  for (const group of cells.values()) {
    const roots = [],
      sizes = [],
      looks = []
    const box = new T.Box3(),
      v = new T.Vector3()
    for (const p of group) {
      roots.push(p.x, p.y, p.z, p.turn)
      sizes.push(p.w, p.d, p.h, p.pitch)
      looks.push(p.tone, p.kind, p.seed, 0)
      box.expandByPoint(v.set(p.x, p.y, p.z))
      box.expandByPoint(v.set(p.x, p.y + 11, p.z))
    }
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(base.pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(base.normal, 3))
    g.setAttribute('part', new T.Float32BufferAttribute(base.part, 1))
    g.setIndex(base.index)
    g.setAttribute('root', new T.InstancedBufferAttribute(new Float32Array(roots), 4))
    g.setAttribute('size', new T.InstancedBufferAttribute(new Float32Array(sizes), 4))
    g.setAttribute('look', new T.InstancedBufferAttribute(new Float32Array(looks), 4))
    g.instanceCount = group.length
    g.boundingSphere = box.expandByScalar(10).getBoundingSphere(new T.Sphere())
    const mesh = new T.Mesh(g, material)
    stage.add(mesh)
    meshes.push(mesh)
  }
  return meshes
}
