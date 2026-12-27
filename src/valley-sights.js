import * as T from 'three/webgpu'
import { douro } from './courses/douro.js'
import { add, hue, Kit, lerp, up } from './kit.js'
import { rnd } from './utils.js'
import { strip } from './valley-kit.js'
import { bed, beside, brink, edge, floorOf, foothold } from './valley-land.js'
import { corkOak } from './valley-plants.js'
import { aged } from './valley-trail.js'

const { route, point, jumps, gapAt } = douro

export const wine = 0x7b1a35,
  cream = 0xf4e8cf,
  gold = 0xdfa23a,
  azure = 0x1d4aa0,
  white = 0xf7f2e6,
  oak = 0x7a5a3a,
  iron = 0x34322f
const bright = [wine, cream, azure, gold]

// Building sites: metres to the right, up and ahead of a corner stone.
export const site = ([x, y, z], turn) => {
  const c = Math.cos(turn),
    s = Math.sin(turn)
  return (i, h, j) => [x + i * c + j * s, y + h, z + i * s - j * c]
}

// A pair of posts with a banner, and a chequered line of lime on the ground.
// Sections announce themselves by name.
export function gate(b, s, name, fine) {
  const { w, y, a } = route(s)
  const high = 3.05
  const [v0, v1] = strip(name)
  for (const k of [-1, 1]) {
    const foot = edge(s, k, 0.17)
    foot[1] = Math.min(y, bed(s))
    b.solid.tube(
      [up(foot, -0.3), up(foot, 1.5), up(foot, high + 0.75 - (foot[1] - y))],
      [0.1, 0.085, 0.07],
      hue(oak),
      fine ? 8 : 4,
    )
    for (const [h, c] of [
      [0.35, wine],
      [0.75, cream],
      [1.15, wine],
    ])
      b.solid.tube([up(foot, h), up(foot, h + 0.4)], 0.115, hue(c), fine ? 8 : 4)
    // A long pennant on each post tells the way from far off.
    const top = up(foot, high + 0.66 - (foot[1] - y))
    const tip = add(top, [
      Math.sin(a) * 0.3 + Math.cos(a) * k * 1.05,
      -0.32,
      -Math.cos(a) * 0.3 + Math.sin(a) * k * 1.05,
    ])
    b.cloth.face(up(top, -0.62), up(tip, -0.05), up(tip, 0.05), top, hue(gold), 0, 0, 1, 1)
  }
  const left = point(s, -w - 0.17),
    right = point(s, w + 0.17)
  b.solid.tube([up(left, high + 0.6), up(right, high + 0.6)], 0.05, hue(oak), 5)
  const steps = fine ? 6 : 1
  for (let i = 0; i < steps; i++) {
    const at = (u, h) => {
      const p = lerp(left, right, 0.03 + 0.94 * u)
      const belly = 0.09 * Math.sin(Math.PI * u) * Math.sin(Math.PI * (1 - h) * 0.9)
      return [p[0] + Math.sin(a) * belly, p[1] + high + 0.56 * h, p[2] - Math.cos(a) * belly]
    }
    const u = i / steps,
      v = (i + 1) / steps
    b.print.face(at(u, 0), at(v, 0), at(v, 1), at(u, 1), hue(0xffffff), u, v0, v, v1)
  }
  if (!fine) return
  const cols = Math.max(8, Math.round(w * 9))
  const cell = (i, m) => point(s + 0.26 * m, w * ((2 * i) / cols - 1), 0.022)
  for (let i = 0; i < cols; i++)
    for (let m = 0; m < 2; m++)
      b.solid.face(
        cell(i, m),
        cell(i + 1, m),
        cell(i + 1, m + 1),
        cell(i, m + 1),
        hue((i + m) % 2 ? cream : wine),
      )
}

// Paper flags on strings, as for a village feast.
export function bunting(b, from, to, dip = 0.8, seed = 1) {
  const n = Math.max(6, Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / 0.42))
  const rope = (f) => up(lerp(from, to, f), -dip * Math.sin(f * Math.PI))
  b.solid.tube(
    Array.from({ length: 13 }, (_, i) => rope(i / 12)),
    0.008,
    hue(iron),
    3,
  )
  for (let i = 0; i < n; i++) {
    const p = rope((i + 0.12) / n),
      q = rope((i + 0.88) / n)
    const mid = up(lerp(p, q, 0.5), -0.34)
    mid[2] += 0.07 * Math.sin(i * 1.7 + seed)
    b.cloth.face(p, q, mid, mid, hue(bright[(i + seed) % 4]))
  }
}

// Spectators, two to four on a card.
export function crowd(b, s, k, n = 1) {
  const r = (i) => rnd(s, k, 300 + i)
  const width = 1.9 + r(1) * 1.1
  const p = beside(s, k, n + r(2) * 0.6),
    q = beside(s + width, k, n + 0.1 + r(3) * 0.6)
  const u = r(4) * 0.5,
    v = u + width * 0.159
  const h = 1.84 + r(5) * 0.2
  const c = hue(r(6) < 0.5 ? 0xf0e4d6 : 0xdedce2, 0.95)
  const [a, d] = r(7) < 0.5 ? [v, u] : [u, v]
  b.people.face(p, q, up(q, h), up(p, h), c, a, 0, d, 1)
}

// ------------------------------------------------------------------ 1 Capela

// Low whitewashed wall with a blue foot and granite on top.
export function whiteWall(b, s, t, k, fine, high = 0.84) {
  const p = edge(s, k),
    q = edge(t, k),
    a = edge(s, k, 0.36),
    d = edge(t, k, 0.36)
  for (const e of [p, a]) e[1] = bed(s)
  for (const e of [q, d]) e[1] = bed(t)
  b.lime.face(up(p, 0.24), up(q, 0.24), up(q, high), up(p, high), hue(white))
  b.solid.face(
    up(p, -0.3),
    up(q, -0.3),
    up(q, 0.25),
    up(p, 0.25),
    hue(azure, 0.9),
    0,
    0,
    1,
    1,
    hue(azure, 0.55),
  )
  b.lime.face(up(a, -1.6), up(d, -1.6), up(d, high), up(a, high), hue(white), 0, 0, 1, 1, hue(white, 0.6))
  const cap = (e, o, n) => up(lerp(e, o, n), high)
  if (fine)
    b.rock.slab([cap(p, a, -0.14), cap(q, d, -0.14), cap(q, d, 1.14), cap(p, a, 1.14)], 0.09, hue(0xf1e9da))
  else b.rock.face(up(p, high), up(q, high), up(d, high), up(a, high), hue(0xf1e9da))
}

function gableHouse(at, { wide, deep, eaves, ridge }) {
  const w = wide / 2
  return {
    front: [at(-w, 0, 0), at(w, 0, 0), at(w, eaves, 0), at(-w, eaves, 0), at(0, ridge, 0)],
    back: [at(w, 0, deep), at(-w, 0, deep), at(-w, eaves, deep), at(w, eaves, deep), at(0, ridge, deep)],
    w,
  }
}
export function chapel(b, origin, turn, fine) {
  const at = site(origin, turn)
  const wide = 5.2,
    deep = 8.2,
    eaves = 3.5,
    ridge = 5.25,
    w = wide / 2
  const { front, back } = gableHouse(at, { wide, deep, eaves, ridge })
  const lime = hue(white),
    foot = hue(white, 0.8)
  for (const [p, q, r, o, top] of [front, back]) {
    b.lime.face(p, q, r, o, lime, 0, 0, 1, 1, foot)
    b.lime.face(o, r, top, top, lime)
  }
  for (const k of [-1, 1]) {
    b.lime.face(
      at(k * w, 0, 0),
      at(k * w, 0, deep),
      at(k * w, eaves, deep),
      at(k * w, eaves, 0),
      lime,
      0,
      0,
      1,
      1,
      foot,
    )
    // Tiles run around the building to the height of the sills.
    b.tile.face(
      at(k * (w + 0.02), 0, -0.02),
      at(k * (w + 0.02), 0, deep),
      at(k * (w + 0.02), 1.12, deep),
      at(k * (w + 0.02), 1.12, -0.02),
      hue(0xffffff),
      0,
      0,
      deep / 0.56,
      2,
    )
    b.solid.face(
      at(k * (w + 0.035), 1.12, -0.035),
      at(k * (w + 0.035), 1.12, deep),
      at(k * (w + 0.035), 1.22, deep),
      at(k * (w + 0.035), 1.22, -0.035),
      hue(azure),
    )
    // The roof, with clay tiles over a boxed eave.
    const over = 0.32
    b.roof.face(
      at(k * (w + over), eaves - 0.2, -0.28),
      at(k * (w + over), eaves - 0.2, deep + 0.25),
      at(0, ridge + 0.1, deep + 0.25),
      at(0, ridge + 0.1, -0.28),
      hue(0xffffff),
      0,
      0,
      5,
      2,
    )
    b.solid.face(
      at(k * (w + over), eaves - 0.3, -0.28),
      at(k * (w + over), eaves - 0.3, deep + 0.25),
      at(k * (w + over), eaves - 0.18, deep + 0.25),
      at(k * (w + over), eaves - 0.18, -0.28),
      hue(0x8d4a30),
    )
    b.lime.face(
      at(k * w, eaves - 0.02, 0),
      at(k * w, eaves - 0.02, deep),
      at(k * (w + over), eaves - 0.28, deep),
      at(k * (w + over), eaves - 0.28, 0),
      hue(white, 0.7),
    )
    // Granite corners.
    b.rock.block(at(k * (w - 0.13), 0, 0.12), [0.36, eaves, 0.36], turn, hue(0xe9e0d0))
    for (const j of [2.4, 5.6]) {
      b.rock.face(
        at(k * (w + 0.03), 1.55, j - 0.45),
        at(k * (w + 0.03), 1.55, j + 0.45),
        at(k * (w + 0.03), 2.75, j + 0.45),
        at(k * (w + 0.03), 2.75, j - 0.45),
        hue(0xe9e0d0),
      )
      b.solid.face(
        at(k * (w + 0.05), 1.7, j - 0.3),
        at(k * (w + 0.05), 1.7, j + 0.3),
        at(k * (w + 0.05), 2.6, j + 0.3),
        at(k * (w + 0.05), 2.6, j - 0.3),
        hue(0x1f2c44),
      )
    }
    b.tile.face(
      at(k * 0.78, 0, -0.02),
      at(k * w, 0, -0.02),
      at(k * w, 1.12, -0.02),
      at(k * 0.78, 1.12, -0.02),
      hue(0xffffff),
      0,
      0,
      (w - 0.78) / 0.56,
      2,
    )
    b.solid.face(
      at(k * 0.78, 1.12, -0.035),
      at(k * w, 1.12, -0.035),
      at(k * w, 1.22, -0.035),
      at(k * 0.78, 1.22, -0.035),
      hue(azure),
    )
    b.solid.face(
      at(0, ridge - 0.12, -0.03),
      at(k * (w + 0.1), eaves - 0.17, -0.03),
      at(k * (w + 0.1), eaves - 0.02, -0.03),
      at(0, ridge + 0.05, -0.03),
      hue(azure),
    )
  }
  // Blue door in a granite frame, a round window and the bell above the gable.
  b.rock.face(
    at(-0.78, 0, -0.03),
    at(0.78, 0, -0.03),
    at(0.78, 2.62, -0.03),
    at(-0.78, 2.62, -0.03),
    hue(0xe9e0d0),
  )
  b.solid.face(
    at(-0.56, 0, -0.06),
    at(0.56, 0, -0.06),
    at(0.56, 2.38, -0.06),
    at(-0.56, 2.38, -0.06),
    hue(0x23519b),
    0,
    0,
    1,
    1,
    hue(0x23519b, 0.6),
  )
  b.solid.face(
    at(-0.02, 0, -0.07),
    at(0.02, 0, -0.07),
    at(0.02, 2.38, -0.07),
    at(-0.02, 2.38, -0.07),
    hue(0x14305e),
  )
  const ring = Array.from({ length: 13 }, (_, i) => [
    Math.cos((i / 12) * 6.2832),
    Math.sin((i / 12) * 6.2832),
  ])
  for (let i = 1; i < ring.length; i++)
    for (const [r, h, c] of [
      [0.46, -0.03, hue(0xe9e0d0)],
      [0.32, -0.05, hue(0x22304a)],
    ])
      (h === -0.03 ? b.rock : b.solid).face(
        at(0, 3.45, h),
        at(ring[i - 1][0] * r, 3.45 + ring[i - 1][1] * r, h),
        at(ring[i][0] * r, 3.45 + ring[i][1] * r, h),
        at(0, 3.45, h),
        c,
      )
  for (const k of [-1, 1])
    b.lime.block(at(k * 0.58, ridge - 0.35, 0.24), [0.36, 1.85, 0.5], turn, lime, 1.6, foot)
  b.lime.block(at(0, ridge + 1.42, 0.24), [1.52, 0.34, 0.5], turn, lime)
  b.lime.block(at(0, ridge - 0.35, 0.24), [0.9, 0.62, 0.5], turn, lime)
  b.lime.block(at(0, ridge + 1.76, 0.24), [0.8, 0.3, 0.44], turn, lime)
  b.solid.tube(
    [
      at(0, ridge + 1.36, 0.24),
      at(0, ridge + 1.16, 0.24),
      at(0, ridge + 0.86, 0.24),
      at(0, ridge + 0.78, 0.24),
    ],
    [0.07, 0.17, 0.24, 0.3],
    hue(0x6b4f22),
    10,
  )
  b.solid.block(at(0, ridge + 2.05, 0.24), [0.09, 0.95, 0.09], turn, hue(iron))
  b.solid.block(at(0, ridge + 2.55, 0.24), [0.52, 0.09, 0.09], turn, hue(iron))
  // Two granite steps before the door.
  if (fine)
    for (const [d, h] of [
      [1.05, 0.14],
      [0.6, 0.28],
    ])
      b.rock.block(at(0, 0, -d * 0.5), [2.6 + d * 0.5, h, d], turn, hue(0xe9e0d0))
}
// The stone cross that every chapel yard has.
export function stoneCross(b, origin, turn) {
  const at = site(origin, turn)
  const c = hue(0xeee6d8)
  for (const [w, h, y] of [
    [2.3, 0.26, -0.1],
    [1.65, 0.26, 0.16],
    [1.02, 0.4, 0.42],
  ])
    b.rock.block(at(0, y, 0), [w, h, w], turn, c)
  b.rock.block(at(0, 0.8, 0), [0.3, 2.5, 0.3], turn, c)
  b.rock.block(at(0, 2.62, 0), [1.25, 0.26, 0.26], turn, c)
}

// ----------------------------------------------------------------- 2 Moinhos

// Sails turn about this axis: `turn` is the heading the wheel faces away from.
// Most stand on the outside of a bend, where the rider heads straight for them.
// `low` is how far their yard lies below the lane.
const wheelRadius = 5.5
export const mills = [
  { s: 294, k: -1, n: 9.5, turn: 0.3, pace: 0.42, low: 0.6 },
  { s: 400, k: 1, n: 9.5, turn: 0.28, pace: 0.36, low: 0.8 },
  { s: 476, k: 1, n: 10.5, turn: -0.42, pace: 0.4, low: 0.7 },
  { s: 556, k: 1, n: 6.2, turn: -0.31, pace: 0.55, low: 0.2 },
  { s: 640, k: -1, n: 12, turn: 0.3, bare: true, low: 1.2 },
]
function millBase({ s, k, n, low }) {
  const p = beside(s, k, n)
  // Under the jump the lane counts from the landing.
  const jump = gapAt(s)
  p[1] = Math.max(p[1], (jump ? route(jump.lip + jump.gap).y : route(s).y) - low)
  return p
}
export function windmill(b, mill, fine) {
  const { turn, bare } = mill
  const base = millBase(mill)
  const at = site(base, turn)
  const high = bare ? 3.6 : 4.7,
    sides = fine ? 26 : 12
  // The tower stands behind its wheel.
  const centre = 3.45
  const ringAt = (r, h) =>
    Array.from({ length: sides + 1 }, (_, i) =>
      at(Math.sin((i / sides) * 6.2832) * r, h, centre + Math.cos((i / sides) * 6.2832) * r),
    )
  const wrap = (kit, r0, h0, r1, h1, c0, c1, u = 6, v = 2) => {
    const low = ringAt(r0, h0),
      top = ringAt(r1, h1)
    kit.sheet([low, top], (i, j) => [i ? c1 : c0, (j / sides) * u, i * v])
  }
  // A round yard held by a dry-stone wall.
  wrap(b.schist, 4.5, -9, 4, 0.06, hue(0xffffff, 0.45), hue(0xffffff, 0.95), 10, 3.5)
  wrap(b.cobble, 4, 0.06, 0.1, 0.07, hue(0xe8dccb), hue(0xe8dccb), 5, 1.4)
  wrap(b.solid, 2.78, -1.2, 2.72, 0.5, hue(azure, 0.5), hue(azure, 0.95))
  wrap(b.lime, 2.72, 0.5, 2.42, high, hue(white, 0.86), hue(white))
  if (bare) {
    // A ruin: the roof has gone and the rim has crumbled.
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283
      b.schist.block(
        at(Math.sin(a) * 2.35, high - 0.25, centre + Math.cos(a) * 2.35),
        [0.85, 0.2 + 0.75 * rnd(i, 5), 0.55],
        turn + a,
        hue(0xffffff, 0.8),
        2.6,
      )
    }
    return
  }
  wrap(b.timber, 2.78, high - 0.06, 0.12, high + 1.95, hue(0x6b6157), hue(0x8f8374), 9, 1.4)
  b.solid.tube([at(0, high + 1.8, centre), at(0, high + 2.5, centre)], [0.09, 0.03], hue(iron), 6)
  // Door and a small window, both towards the lane.
  const wall = (a, h, r) => at(Math.sin(a) * r, h, centre - Math.cos(a) * r)
  for (const [a, w, h0, h1, c] of [
    [0.02, 0.24, 0, 2.05, 0x23519b],
    [-0.62, 0.13, 2.5, 3.2, 0x27303c],
    [0.72, 0.13, 2.5, 3.2, 0x27303c],
  ]) {
    b.rock.face(
      wall(a - w * 1.45, h0, 2.76),
      wall(a + w * 1.45, h0, 2.76),
      wall(a + w * 1.45, h1 + 0.2, 2.66),
      wall(a - w * 1.45, h1 + 0.2, 2.66),
      hue(0xe9e0d0),
    )
    b.solid.face(
      wall(a - w, h0 + 0.02, 2.8),
      wall(a + w, h0 + 0.02, 2.8),
      wall(a + w, h1, 2.7),
      wall(a - w, h1, 2.7),
      hue(c),
    )
  }
  // The windshaft carries the wheel out in front.
  b.solid.tube([at(0, high + 0.55, 2.2), at(0, high + 0.62, -0.35)], 0.17, hue(oak, 0.8), 8)
}
// One wheel: eight spars, a rope around their tips and four billowing sails.
export function sails(material, stage) {
  const form = wheel()
  return mills
    .filter((m) => !m.bare)
    .map((mill) => {
      const mesh = new T.Mesh(form, material)
      const base = millBase(mill)
      const p = site(base, mill.turn)(0, 5.33, 0)
      mesh.position.fromArray(p)
      mesh.rotation.set(0, -mill.turn, 0, 'YXZ')
      mesh.castShadow = true
      mesh.receiveShadow = true
      stage.add(mesh)
      return { mesh, mill }
    })
}
function wheel() {
  // Built around the origin in the plane x-y and seen from +z.
  const parts = new Kit()
  const r = wheelRadius
  const spoke = (i, d, z = 0) => [Math.cos((i / 8) * 6.2832) * d, Math.sin((i / 8) * 6.2832) * d, z]
  for (let i = 0; i < 8; i++) {
    parts.tube([spoke(i, 0.05), spoke(i, r)], [0.075, 0.035], hue(0x5a4028), 5)
    parts.tube([spoke(i, r), spoke(i + 1, r)], 0.012, hue(0x3a332c), 3)
    parts.tube([[0, 0, 1.35], spoke(i, r)], 0.009, hue(0x3a332c), 3)
    parts.tube([[0, 0, 1.35], spoke(i, r * 0.5)], 0.007, hue(0x3a332c), 3)
    // Clay whistles hum on the ropes.
    const mid = add(spoke(i, r * 0.5), spoke(i + 1, r * 0.5))
    parts.rock(mid[0], mid[1], 0, [0.09, 0.12, 0.09], i, i, hue(0xb5683a), false)
  }
  parts.tube(
    [
      [0, 0, -0.2],
      [0, 0, 1.4],
    ],
    [0.2, 0.05],
    hue(0x4a3522),
    8,
  )
  for (let i = 0; i < 8; i += 2) {
    const n = 7
    const rows = Array.from({ length: n + 1 }, (_, a) =>
      Array.from({ length: n + 1 }, (_, c) => {
        // From the hub to the tip along one spar, across to the rope of the next.
        const t = 0.1 + 0.86 * (a / n),
          u = (c / n) * 0.82
        const p = lerp(spoke(i, r * t), spoke(i + 1, r * t * 0.97), u)
        const belly = Math.sin(Math.PI * Math.min(1, u * 1.15)) * Math.sin(Math.PI * t * 0.94) * 0.62
        p[2] = 0.05 - belly
        return p
      }),
    )
    parts.sheet(rows, (a, c) => [
      hue(0xf2e4c6, 0.86 + 0.1 * Math.sin(c * 2.2) + (a === n || c === 0 ? -0.25 : 0)),
      0,
      0,
    ])
  }
  return parts.geometry()
}

// Posts with two hand ropes and a kick board. They line the ramp and the bridge.
export function rail(b, s, t, k, fine, { high = 1.02, every = 3, rope = 0xb99f72, post = 0x8d6a45 } = {}) {
  const p = edge(s, k, 0.05),
    q = edge(t, k, 0.05)
  if (s % every === 0) {
    if (fine) b.timber.tube([up(p, -0.35), up(p, high + 0.08)], 0.05, hue(0xcfc6bc, aged(s)), 7, 0.13, 0.55, s * 0.37)
    else b.solid.tube([up(p, -0.35), up(p, high + 0.08)], 0.05, hue(post, aged(s)), 3)
    if (fine) b.solid.tube([up(p, high - 0.06), up(p, high)], 0.062, hue(cream), 6)
  }
  // Two hand ropes sag from post to post.
  const at = (x, h) => {
    const u = (((x % every) + every) % every) / every
    return edge(x, k, 0.05, h - 0.26 * u * (1 - u))
  }
  for (const h of [high - 0.04, high * 0.56]) {
    if (fine)
      b.solid.tube(
        [0, 0.25, 0.5, 0.75, 0.999].map((u) => at(s + (t - s) * u, h)),
        0.0135,
        hue(rope),
        5,
      )
    else if (h > 0.7)
      b.solid.face(up(p, h - 0.03), up(q, h - 0.03), up(q, h + 0.03), up(p, h + 0.03), hue(rope))
  }
  // A kick board closes the gap to the deck.
  b.timber.face(up(p, -0.3), up(q, -0.3), up(q, 0.13), up(p, 0.13), hue(0xc9b79d, aged(s)), s / 2.6, 0, t / 2.6, 0.16)
}
// The plank bridge: timber towers, two main ropes and hangers over the saddle.
const span = [670, 742]
export function plankBridge(b, s, t, fine) {
  const [from, to] = span
  for (const k of [-1, 1]) {
    rail(b, s, t, k, fine)
    const main = (x) => {
      const u = (x - from) / (to - from)
      return edge(x, k, 0.32, 1.25 + 4.1 * (2 * u - 1) ** 2)
    }
    b.solid.tube([main(s), main(t)], 0.03, hue(0x6d5a40), fine ? 6 : 3)
    if (fine && s % 2 === 0) b.solid.tube([main(s), edge(s, k, 0.07, 0.02)], 0.012, hue(0x8b7552), 3)
    if (s === from || t >= to) {
      const x = s === from ? from : to
      const foot = edge(x, k, 0.34)
      b.solid.tube([up(foot, -4), up(foot, 5.6)], [0.19, 0.13], hue(0x6b4a2f), 8)
      if (k === 1) {
        const other = edge(x, -1, 0.34)
        for (const h of [4.3, 5.3]) b.solid.tube([up(foot, h), up(other, h)], 0.1, hue(0x6b4a2f), 6)
      }
    }
    // Trestles stand in the mist below.
    if (s % 12 === 0 && s > from && s < to) {
      const foot = edge(s, k, 0.9, -15)
      b.solid.tube([edge(s, k, 0.02, -0.2), foot], [0.11, 0.14], hue(0x5d4129), fine ? 6 : 3)
      if (k === 1)
        for (const h of [0.25, 0.6])
          b.solid.tube(
            [
              lerp(edge(s, 1, 0.02, -0.2), foot, h),
              lerp(edge(s, -1, 0.02, -0.2), edge(s, -1, 0.9, -15), h + 0.12),
            ],
            0.06,
            hue(0x5d4129),
            4,
          )
    }
  }
  // Bearers under the planks.
  if (fine) b.solid.tube([edge(s, -1, 0.3, -0.24), edge(s, 1, 0.3, -0.24)], 0.08, hue(0x5d4129), 5)
}

// --------------------------------------------------------------- 3 Sobreiral

// Trunks, logs and mossy stones hem the path between the trees. Crowns stay
// clear of the clearings, where riders fly.
const open = [
  [922, 984],
  [1150, 1226],
]
const clearing = (s) => open.some(([a, b]) => s >= a && s < b)
export function woodland(b, s, k, fine, stones) {
  const r = (n) => rnd(s, k, 500 + n)
  // Every few metres a stripped trunk stands right at the edge.
  const beat = (s + (k > 0 ? 3 : 0)) % 6
  const wide = clearing(s)
  if (beat === 0 && !wide) {
    const thick = 0.25 + 0.12 * r(1)
    const { a } = route(s + 0.5)
    const p = beside(s + 0.5, k, thick * 1.02 + 0.06)
    p[1] = bed(s + 0.5)
    corkOak(
      b,
      p,
      {
        seed: s * 3 + k,
        thick,
        tall: 3 + r(2) * 0.9,
        lean: [Math.cos(a) * k * (0.2 + r(3) * 0.5), Math.sin(a) * k * (0.2 + r(3) * 0.5)],
        size: 5.4 + r(4) * 1.6,
        turn: a + r(5) * 3,
        tint: 0.95,
        bare: 0.72 + 0.12 * r(6),
      },
      fine,
    )
  } else if (beat === 2 || (beat === 4 && r(7) > 0.45)) {
    // A log left where it fell, along the edge.
    const long = 1.5 + r(8) * 0.6,
      thick = 0.15 + r(9) * 0.1
    const path = [0, 0.33, 0.66, 1].map((t) => {
      const p = beside(s + 0.1 + t * long, k, thick * 0.9)
      p[1] = bed(s + 0.1 + t * long) + thick * 0.8
      return p
    })
    b.bark.tube(path, thick, hue(0xffffff, 0.95), fine ? 9 : 5, 1, 0.45, 0.52)
    if (fine)
      for (const [e, n] of [
        [path[0], 1],
        [path[3], -1],
      ]) {
        const { a } = route(s)
        const d = [Math.sin(a) * n * -0.01, 0, Math.cos(a) * n * 0.01]
        b.solid.tube([add(e, d), add(e, d, 1.6)], [thick * 0.99, 0.01], hue(0xb98a55), 9)
      }
  } else stones(b, s, k, fine, { tall: 0.62, tint: 0xc9c6b4, moss: 0.8 })
  thicket(b, s, k, fine, wide ? 1 : 0)
}
// The trees behind those at the edge, from the given row outwards.
export function thicket(b, s, k, fine, first = 0) {
  const r = (n) => rnd(s, k, 500 + n)
  for (const [i, n] of [
    [0, 4.5],
    [1, 9],
    [2, 14],
    [3, 21],
    [4, 30],
    // Further out the ground belongs to the open country, which is too coarse to stand on.
    [5, brink - 4],
  ]) {
    if ((s * 3 + i * 5 + (k > 0 ? 4 : 0)) % 11 > 2 || i < first) continue
    // The edge of the forest reaches down the slope, seen from the bridge.
    if (i > 4 && s > 830) continue
    if (!fine && i > 2 && s % 2) continue
    const p = foothold(s + r(20 + i), k, n + 3 * r(30 + i), fine)
    corkOak(
      b,
      p,
      {
        seed: s * 5 + i * 17 + k,
        thick: 0.26 + 0.16 * r(40 + i),
        tall: 2.5 + r(50 + i),
        lean: [r(60 + i) - 0.5, r(70 + i) - 0.5],
        size: 5.5 + 2 * r(80 + i),
        turn: r(90 + i) * 3,
        tint: 0.95,
      },
      fine && i < 2,
    )
  }
}
// Roots cross the path like uneven steps.
export function roots(b, s) {
  for (let i = 0; i < 2; i++) {
    const at = s + i * 0.5 + 0.3 * rnd(s, i, 601)
    const { w } = route(at)
    const slant = (rnd(s, i, 602) - 0.5) * 1.1
    const thick = 0.032 + 0.036 * rnd(s, i, 603)
    const n = 7
    const path = Array.from({ length: n + 1 }, (_, j) => {
      const u = (j / n) * 2 - 1
      return point(
        at + slant * u * 0.5 + 0.09 * Math.sin(j * 2 + s),
        u * (w + 0.12),
        thick * 0.25 + 0.018 * Math.sin(j * 1.7 + i),
      )
    })
    b.bark.tube(
      path,
      path.map((_, j) => thick * (1.15 - 0.4 * Math.abs(j / n - 0.4))),
      hue(0xc9b8a0, 0.92),
      6,
      1,
      0.45,
      0.52,
    )
  }
}
// The old oak that came down across the path at the jump.
export function fallenOak(b, jump, fine) {
  const s = jump.lip + jump.gap * 0.5
  const low = floorOf(jump) - route(s).y
  const path = [-7.5, -4.6, -2, 0.6, 3.4, 6.2, 8.4].map((n, i) =>
    point(s + n * 0.14, n, low + 0.52 + (i === 6 ? 0.55 : 0) + (i === 0 ? 0.3 : 0)),
  )
  b.bark.tube(
    path,
    [0.78, 0.66, 0.6, 0.57, 0.52, 0.46, 0.4],
    hue(0xffffff, 0.95),
    fine ? 12 : 6,
    2,
    0.44,
    0.03,
  )
  for (const [n, h, t] of [
    [6.2, 2.6, 0.5],
    [7.6, 2.1, -0.9],
    [5.2, 1.7, 1.8],
  ]) {
    const p = point(s + n * 0.14, n, low + 0.6)
    b.bark.tube(
      [p, add(p, [t, h * 0.6, 0.4]), add(p, [t * 1.9, h, 0.9])],
      [0.24, 0.15, 0.06],
      hue(0xffffff, 0.9),
      6,
      1,
      0.4,
      0.55,
    )
  }
  // Its torn root plate stands up at the other end.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.28
    const p = path[0]
    b.bark.tube(
      [
        p,
        add(p, [-0.5, Math.sin(a) * 0.8, Math.cos(a) * 0.8]),
        add(p, [-0.7 - 0.3 * rnd(i, 9), Math.sin(a) * 1.5, Math.cos(a) * 1.5]),
      ],
      [0.25, 0.12, 0.03],
      hue(0xb9a084, 0.8),
      5,
      1,
      0.3,
      0.55,
    )
  }
}

// ------------------------------------------------------------------- timber

// A kicker or a landing: side boards and chevrons that point the way.
export function boards(b, s, t, fine) {
  const kicker = jumps.find((j) => s >= j.lip - 6 && s < j.lip)
  for (const k of [-1, 1]) {
    const p = edge(s, k),
      q = edge(t, k)
    const low = bed(s) - 0.35,
      next = bed(t - 0.01) - 0.35
    b.timber.face(
      [p[0], low, p[2]],
      [q[0], next, q[2]],
      q,
      p,
      hue(0xd3c0a4),
      s / 2.6,
      0,
      t / 2.6,
      0.5,
      hue(0xd3c0a4, 0.45),
    )
    b.solid.face(
      edge(s, k, -0.1, 0.014),
      edge(s, k, -0.005, 0.014),
      edge(t, k, -0.005, 0.014),
      edge(t, k, -0.1, 0.014),
      hue(wine),
    )
  }
  // The deck at the start has none: it lies in the opening picture, and the page writes on it.
  if (!fine || !kicker || s % 2) return
  for (const k of [-1, 1])
    b.solid.face(
      point(s, k * 0.52, 0.018),
      point(s + 0.34, 0, 0.018),
      point(s + 0.52, 0, 0.018),
      point(s + 0.18, k * 0.52, 0.018),
      hue(cream),
    )
}
