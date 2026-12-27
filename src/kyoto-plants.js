import * as T from 'three/webgpu'
import {
  attribute,
  cameraPosition,
  cos,
  dot,
  float,
  fwidth,
  length,
  max,
  mix,
  normalize,
  positionWorld,
  pow,
  select,
  sin,
  smoothstep,
  texture,
  transformNormalToView,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { kyoto } from './courses/kyoto.js'
import { hue, up } from './kit.js'
import { rnd } from './utils.js'
import { air } from './kyoto-air.js'
import { flown, nearest } from './kyoto-land.js'
import { kinds, sprays } from './kyoto-paint.js'
import { inside } from './surface.js'

const unit = ([x, y, z]) => {
  const l = Math.hypot(x, y, z) || 1
  return [x / l, y / l, z / l]
}
// The space that the rider and his bike need above the lane stays free of leaves, and so
// does the view of a name that hangs above it, from fourteen metres on.
const { route, gapAt, gates, finishLine } = kyoto
const signs = new Set(gates.flatMap((g) => Array.from({ length: 30 }, (_, i) => g * 2 - 28 + i)))
const probes = [0, -0.46, 0.46, -0.92, 0.92].flatMap((i) => [0, -0.46, 0.46, -0.92, 0.92].map((j) => [i, j]))
function blocks([x, , z], reach, at) {
  const { s, n } = nearest(x, z)
  if (s < 0.5 || s > finishLine + 30 || Math.abs(n) > route(s).w + 0.4 + reach) return false
  const jump = gapAt(s)
  return probes.some(([i, j]) => {
    const p = at(i, j)
    const q = nearest(p[0], p[2])
    const named = signs.has(Math.round(q.s * 2))
    if (Math.abs(q.n) > route(q.s).w + (named ? 0.36 : -0.04)) return false
    // Over a jump the way lies between the lip and the landing, and above it.
    const floor = jump ? Math.min(route(jump.lip - 0.01).y, route(jump.lip + jump.gap).y + 0.45 * (jump.lip + jump.gap - q.s)) - 1.2 : route(q.s).y
    return p[1] > floor + 0.14 && p[1] < Math.max(floor + (jump ? 5.4 : named ? 3.6 : 2.8), flown(q.s) + 2.2)
  })
}
// A card of leaves with its face towards `out`, turned about it by `spin`.
export function spray(b, [x, y, z], w, h, out, spin, [u0, v0, u1, v1], tint, low = tint) {
  const n = unit(out)
  let r = Math.abs(n[1]) > 0.96 ? [1, 0, 0] : unit([n[2], 0, -n[0]])
  let t = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]]
  const c = Math.cos(spin),
    s = Math.sin(spin)
  ;[r, t] = [r.map((v, i) => v * c + t[i] * s), t.map((v, i) => v * c - r[i] * s)]
  const at = (i, j) => [
    x + (r[0] * i * w + t[0] * j * h) / 2,
    y + (r[1] * i * w + t[1] * j * h) / 2,
    z + (r[2] * i * w + t[2] * j * h) / 2,
  ]
  if (blocks([x, y, z], (w + h) / 2, at)) return
  b.boughs.face(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), tint, u0, v0, u1, v1, low)
}
// An upright picture of a whole tree, seen from the front and from the side.
export function card(b, [x, y, z], high, turn, kind, tint, low = tint) {
  const [u0, v0, u1, v1, aspect] = kinds[kind]
  const w = (high * aspect) / 2
  const c = Math.cos(turn) * w,
    s = Math.sin(turn) * w
  b.trees.face([x - c, y, z - s], [x + c, y, z + s], [x + c, y + high, z + s], [x - c, y + high, z - s], tint, u0, v0, u1, v1, low)
}

const grey = (k) => [k, k, k]
const moods = {
  crimson: ['crimson', 'crimson', 'orange'],
  orange: ['orange', 'orange', 'crimson'],
  gold: ['gold', 'gold', 'orange'],
  green: ['green', 'green', 'gold'],
}
const cardKind = { crimson: 'maple', orange: 'maple', gold: 'gold', green: 'green' }
// A maple: a crooked trunk that forks low and flat layers of leaves on long arms.
// `crown` alone is enough where only the tops are seen.
export function maple(b, foot, { seed, size = 6, lean = [0, 0], kind = 'crimson', tint = 1, trunk = true, dense = 1, bare = 0.32, spread = 1 }, fine) {
  const r = (n) => rnd(seed, n, 911)
  const turn = r(0) * 6.28
  const [x, y, z] = foot
  if (!fine) {
    const c = grey(tint * (0.85 + 0.2 * r(1)))
    for (const a of [turn, turn + 1.57]) card(b, [x + lean[0] * 0.5, y - 0.2, z + lean[1] * 0.5], size * 1.32, a, cardKind[kind], c, grey(tint * 0.6))
    // Layers of leaves close it from above.
    for (let i = 0; i < 3; i++) {
      const a = turn + i * 2.1
      const [k, m] = [0.22 * size, size * (0.62 + 0.17 * i)]
      spray(b, [x + lean[0] + Math.cos(a) * k, y + m, z + lean[1] + Math.sin(a) * k], size * 0.85, size * 0.85, [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4], a, pick(kind, i + seed), c)
    }
    return
  }
  const fork = size * bare
  const at = (t) => [
    x + lean[0] * 0.45 * t * t + size * 0.04 * Math.sin(t * 3.1 + r(1) * 6) * t,
    y - 0.2 + (fork + 0.2) * t,
    z + lean[1] * 0.45 * t * t + size * 0.04 * Math.sin(t * 2.7 + r(2) * 6) * t,
  ]
  const thick = size * 0.026 * (0.85 + 0.4 * r(3))
  const wood = [0.7 * tint, 0.74 * tint, 0.78 * tint],
    dim = grey(0.4 * tint)
  const top = at(1)
  if (trunk) b.bark.tube([0, 0.16, 0.4, 0.7, 1].map(at), [1.9, 1.3, 1.08, 0.98, 0.92].map((k) => k * thick), [dim, wood, wood, wood, wood], 8, 1, 0.5)
  // The crown is built in tiers, as maples grow: broad shelves of leaves below, small
  // ones on top, and each of them tilts outwards.
  const mid = [x + lean[0], y + fork, z + lean[1]]
  const wide = size * 0.42 * spread,
    tall = (size * 0.72) / spread
  const tiers = [
    [0.3, 1, 5, 0.52],
    [0.52, 0.94, 5, 0.5],
    [0.74, 0.66, 4, 0.46],
    [0.93, 0.26, 2, 0.4],
  ]
  // Close to the lane more and smaller sprays make it finer.
  const close = dense > 1 ? 0.7 : 1
  let n = 0
  for (const [level, out, twigs, leaf] of tiers) {
    const count = dense > 1 ? Math.round(twigs * 1.8) : twigs
    // No crown is round: every shelf reaches further to one side.
    const [shift, side] = [size * (0.05 + 0.1 * r(level * 100)), r(level * 100 + 1) * 6.283]
    const [ox, oz] = [Math.cos(side) * shift, Math.sin(side) * shift]
    for (let i = 0; i < count; i++, n++) {
      if (dense < 0.5 && n % 2) continue
      const a = turn + level * 5 + ((i + 0.7 * (r(n + 4) - 0.5)) / count) * 6.283
      const far = wide * out * (0.62 + 0.62 * r(n + 24))
      const p = [mid[0] + ox + Math.cos(a) * far, mid[1] + tall * (level + 0.17 * (r(n + 44) - 0.5)), mid[2] + oz + Math.sin(a) * far]
      const w = size * leaf * close * (0.86 + 0.3 * r(n + 64))
      const shade = tint * (0.72 + 0.36 * level + 0.16 * r(n + 84))
      const flat = 0.45 + 0.6 * level
      spray(b, up(p, size * 0.02), w * 1.18, w, [Math.cos(a) * 0.8, flat, Math.sin(a) * 0.8], (r(n + 104) - 0.5) * 1.1, pick(kind, n + seed), grey(shade), grey(shade * 0.8))
      if (level > 0.6) continue
      // Leaves hang over the rim, and a limb carries every shelf. Nobody sees them from
      // above, so the valley does without.
      if (dense > 0.5) spray(b, [p[0] + Math.cos(a) * w * 0.2, p[1] - w * 0.24, p[2] + Math.sin(a) * w * 0.2], w, w * 0.8, [Math.cos(a), 0.12, Math.sin(a)], (r(n + 124) - 0.5) * 0.6, pick(kind, n + 1), grey(shade * 0.92), grey(shade * 0.62))
      if (!trunk || i % (dense > 1 ? 3 : 2) !== (level < 0.4 ? 0 : 1)) continue
      const bow = size * 0.05 * (r(n + 144) - 0.5)
      const limb = [0, 0.2, 0.42, 0.66, 0.86, 1].map((t) => {
        const rise = t * (2 - t),
          go = t * (0.55 + 0.45 * t)
        return [
          top[0] + (p[0] - top[0]) * go - Math.sin(a) * bow * Math.sin(t * 6),
          top[1] - 0.06 + (p[1] - top[1] + size * 0.02) * rise,
          top[2] + (p[2] - top[2]) * go + Math.cos(a) * bow * Math.sin(t * 6),
        ]
      })
      b.bark.tube(limb, [0.72, 0.52, 0.4, 0.28, 0.17, 0.05].map((k) => k * thick), wood, 6, 1, 0.5)
    }
  }
  // The heart of the crown, seen from below.
  spray(b, up(mid, tall * 0.5), size * 0.7, size * 0.7, [0.1, 1, 0.1], turn, pick(kind, seed), grey(tint * 0.68))
}
const pick = (kind, i) => {
  const list = sprays[moods[kind][Math.abs(i) % 3]]
  return list[Math.abs(i * 7 + (i >> 1)) % list.length]
}
// A clipped azalea: a dark heart under a close coat of small leaves.
const clipped = { green: ['green', 'green', 'green'], red: ['crimson', 'orange', 'crimson'] }
export function shrub(b, [x, y, z], r, seed, fine, kind = 'green', tint = 1) {
  const q = (n) => rnd(seed, n, 923)
  const flat = 0.74 + 0.2 * q(1)
  b.solid.ball(x, y + r * 0.12, z, r * 0.9, r * flat * 0.96, r * 0.9, kind === 'red' ? 0x7a2412 : 0x34461c)
  const n = fine ? 19 : 6
  for (let i = 0; i < n; i++) {
    const high = 0.99 - 0.9 * ((i + 0.3) / n) ** 0.9,
      out = Math.sqrt(1 - high * high),
      a = i * 2.4 + q(2) * 6
    const [c, s] = [Math.cos(a) * out, Math.sin(a) * out]
    const k = tint * (0.42 + 0.44 * high + 0.18 * q(i + 9))
    const list = sprays[clipped[kind][i % 3]]
    const wide = r * (fine ? 1.12 : 1.7)
    spray(b, [x + c * r * 0.96, y + r * (0.16 + flat * high), z + s * r * 0.96], wide, wide * 0.9, [c, high * 1.2 + 0.1, s], q(i + 30) * 6, list[i % list.length], [k * 0.86, k * 0.92, k * 0.8], [k * 0.6, k * 0.66, k * 0.55])
  }
}
// A garden pine, trained for generations: a trunk that leans in curves, and clipped cushions
// of needles at the ends of its limbs. `lean` says how far it reaches out, to the right and
// away from the rider.
export function pine(b, [x, y, z], size, seed, lean, fine) {
  const r = (n) => rnd(seed, n, 924)
  const at = (t) => {
    const go = 0.62 * t * t + 0.14 * Math.sin(t * 6.6)
    return [x + lean[0] * go, y - 0.25 + (size * 0.86 + 0.25) * t, z + lean[1] * go]
  }
  const wood = [0.5, 0.42, 0.36]
  const thick = size * 0.042
  b.bark.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), [1.7, 1.15, 0.95, 0.74, 0.52, 0.24].map((k) => k * thick), wood, fine ? 8 : 4, 1, size / 3)
  const count = 8
  for (let i = 0; i < count; i++) {
    const t = 0.36 + (0.64 * i) / (count - 1)
    const a = i * 2.5 + 0.7 * r(i + 10)
    const reach = i === count - 1 ? 0 : size * (0.5 - 0.34 * t) * (0.8 + 0.4 * r(i + 20))
    const top = at(t)
    const p = [top[0] + Math.cos(a) * reach, top[1] + size * 0.03, top[2] + Math.sin(a) * reach]
    if (fine && reach) b.bark.tube([at(t - 0.05), [(top[0] + p[0]) / 2, p[1] - size * 0.055, (top[2] + p[2]) / 2], up(p, -0.03)], [0.42, 0.3, 0.16].map((k) => k * thick), wood, 5, 1, 0.5)
    const wide = size * (0.2 - 0.07 * t) * (0.85 + 0.35 * r(i + 30))
    b.solid.ball(p[0], p[1] + wide * 0.12, p[2], wide * 0.95, wide * 0.36, wide * 0.95, 0x1f2c16)
    const n = fine ? 11 : 4
    for (let j = 0; j < n; j++) {
      const high = 0.98 - 0.86 * ((j + 0.3) / n),
        out = Math.sqrt(1 - high * high),
        q = j * 2.4 + i
      const k = 0.5 + 0.5 * high + 0.16 * r(i * 11 + j + 40)
      const w = wide * (fine ? 0.95 : 1.4)
      spray(b, [p[0] + Math.cos(q) * out * wide, p[1] + wide * (0.1 + 0.42 * high), p[2] + Math.sin(q) * out * wide], w, w * 0.8, [Math.cos(q) * out, high * 1.5 + 0.2, Math.sin(q) * out], q, sprays.cedar[j % 2], [k * 0.78, k * 0.94, k * 0.7], [k * 0.5, k * 0.62, k * 0.46])
    }
  }
}
// An old cedar: a straight red trunk with a flared foot, the crown high above.
export function cedar(b, foot, { seed, thick = 0.42, high = 24, tint = 1, lean = 0 }, fine) {
  const r = (n) => rnd(seed, n, 921)
  const [x, y, z] = foot
  if (!fine) {
    const turn = r(0) * 3
    for (const a of [turn, turn + 1.57]) card(b, [x, y - 0.3, z], high, a, 'cedar', grey(tint * 1.1), grey(tint * 0.8))
    return
  }
  const bow = (r(1) - 0.5) * 0.7 + lean
  const at = (h) => [x + bow * (h / high) ** 2 * 3, y + h, z + (r(2) - 0.5) * 0.4 * (h / high)]
  const c = (k) => hue(0xe8d2c2, tint * k)
  b.bark.tube(
    [-0.4, 0.5, 2.2, 7, 13, high * 0.94].map(at),
    [1.75, 1.18, 1, 0.86, 0.68, 0.12].map((k) => k * thick),
    [c(0.42), c(0.75), c(1), c(1.02), c(0.86), c(0.6)],
    10,
    Math.max(1, Math.round(thick * 5)),
    high / 3.4,
  )
  for (let i = 0; i < 4; i++) {
    // Roots run out from the foot.
    const a = i * 1.57 + r(i + 3)
    const out = thick * (2.3 + r(i + 7))
    b.bark.tube(
      [
        [x + Math.cos(a) * thick * 0.7, y + 0.42, z + Math.sin(a) * thick * 0.7],
        [x + Math.cos(a) * thick * 1.35, y + 0.13, z + Math.sin(a) * thick * 1.35],
        [x + Math.cos(a) * out, y - 0.12, z + Math.sin(a) * out],
      ],
      [thick * 0.5, thick * 0.3, thick * 0.12],
      c(0.6),
      5,
      1,
      0.4,
    )
  }
  const from = high * (0.36 + 0.1 * r(11))
  // The upper part of the painted tree on three planes gives the outline, sprays of
  // needles fill it.
  const [u0, v0, u1, v1, aspect] = kinds.cedar
  const cut = 0.3,
    half = (high * 1.04 * aspect) / 2
  for (const a of [r(20) * 3, r(20) * 3 + 1.05, r(20) * 3 + 2.1]) {
    const [cx, sx] = [Math.cos(a) * half, Math.sin(a) * half]
    const [p, q] = [at(high * cut), at(high)]
    b.trees.face([p[0] - cx, p[1], p[2] - sx], [p[0] + cx, p[1], p[2] + sx], [q[0] + cx, p[1] + high * 0.74, q[2] + sx], [q[0] - cx, p[1] + high * 0.74, q[2] - sx], grey(tint * 1.05), u0, v0 + (v1 - v0) * cut, u1, v1, grey(tint * 0.7))
  }
  for (let i = 0; i < 8; i++) {
    const t = i / 9
    const a = i * 2.4 + r(12) * 6
    const h = from + (high * 0.94 - from) * t
    const w = (1 - t * 0.78) * high * 0.17 + 0.6
    const p = at(h)
    const shade = tint * (0.8 + 0.4 * t)
    spray(b, [p[0] + Math.cos(a) * w * 0.32, p[1], p[2] + Math.sin(a) * w * 0.32], w * 1.5, w * 1.35, [Math.cos(a), 0.16, Math.sin(a)], (r(i + 13) - 0.5) * 0.5, sprays.cedar[i & 1], grey(shade * 1.25), grey(shade * 0.7))
  }
}

// One culm of bamboo with rings, bent by its own weight towards `bend`.
export function culmOf(b, foot, { seed, thick = 0.055, high = 14, bend = [0, 0], tint = 1 }, fine) {
  const r = (n) => rnd(seed, n, 931)
  const [x, y, z] = foot
  const at = (t) => [x + bend[0] * t ** 2.4, y - 0.15 + high * t * (1 - 0.06 * t), z + bend[1] * t ** 2.4]
  const age = r(1)
  const c = age < 0.62 ? hue(0x9cbc52, tint * (0.85 + 0.3 * r(2))) : age < 0.86 ? hue(0xb9b25e, tint * 0.95) : hue(0x7f9f74, tint * 0.9)
  const low = c.map((v) => v * 0.55)
  if (fine) b.cane.tube([0, 0.12, 0.34, 0.56, 0.78, 0.96].map(at), [1, 1, 0.94, 0.78, 0.52, 0.18].map((k) => k * thick), [low, c, c, c, c, c], 6, 1, high / 0.78, r(3))
  else b.cane.tube([0, 0.3, 0.62, 0.92].map(at), [1, 0.95, 0.74, 0.24].map((k) => k * thick), c, 3, 1, high / 0.78, r(3))
  const n = fine ? 5 : 2
  for (let i = 0; i < n; i++) {
    const t = 0.52 + (0.46 * (i + 0.4)) / n
    const p = at(t)
    const a = r(i + 4) * 6.28
    const w = fine ? 2.4 : 3.8
    const k = tint * (0.72 + 0.5 * r(i + 12))
    spray(b, [p[0] + Math.cos(a) * 0.7, p[1] - 0.2, p[2] + Math.sin(a) * 0.7], w, w * 0.95, [Math.cos(a), 0.42, Math.sin(a)], (r(i + 20) - 0.5) * 0.9, sprays.bamboo[i & 1], [k * 0.94, k * 0.87, k * 0.92], [k * 0.7, k * 0.65, k * 0.7])
  }
}

// Fallen maple leaves, flat on the ground.
export function litter(b, [x, y, z], seed, tint = 1) {
  const r = (n) => rnd(seed, n, 941)
  const size = 0.075 + 0.05 * r(1)
  spray(b, [x, y + 0.012, z], size * 2, size * 2, [0.2 * (r(2) - 0.5), 1, 0.2 * (r(3) - 0.5)], r(4) * 6.28, sprays.leaf[(r(5) * 4) | 0], grey(tint * (0.8 + 0.4 * r(6))))
}

// ------------------------------------------------------------ tufts of plants

// One plant of each kind. Blades are flat strips; x and z lean outwards, y is the
// height above the root and the third number grows from root to tip.
const forms = {
  fern() {
    const g = []
    for (let i = 0; i < 8; i++) {
      const a = i * 0.79 + rnd(i, 11) * 0.5,
        long = 0.75 + 0.35 * rnd(i, 12),
        rise = 0.6 + 0.3 * rnd(i, 13)
      const dir = [Math.cos(a), Math.sin(a)]
      const mid = (t) => [dir[0] * long * t, rise * long * (1.4 * t - 0.95 * t * t), dir[1] * long * t]
      for (let j = 1; j < 9; j++) {
        const t = j / 9,
          size = 0.24 * long * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.83))
        const c = mid(t),
          d = mid(t + 0.088)
        for (const k of [-1, 1]) {
          const tip = [c[0] - dir[1] * size * k + dir[0] * size * 0.5, c[1] - size * 0.24, c[2] + dir[0] * size * k + dir[1] * size * 0.5]
          g.push([...c, t], [...d, t], [...tip, 1])
        }
      }
    }
    return g
  },
  // Low bamboo: broad pointed leaves with pale rims on thin stems.
  sasa() {
    const g = []
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + rnd(i, 14),
        out = 0.1 + 0.32 * rnd(i, 15),
        high = 0.42 + 0.5 * rnd(i, 16)
      const x = Math.cos(a) * out,
        z = Math.sin(a) * out
      for (let j = 0; j < 4; j++) {
        const c = a + (j - 1.5) * 0.85,
          long = 0.3 + 0.12 * rnd(i, j, 17),
          wide = 0.036
        const d = [Math.cos(c), Math.sin(c)]
        const at = (t, k, drop) => [x + d[0] * long * t - d[1] * wide * k, high + 0.1 * t - drop, z + d[1] * long * t + d[0] * wide * k, 0.45 + 0.55 * t]
        g.push(at(0, 0, 0), at(0.4, 1, 0.01), at(0.4, -1, 0.01), at(0.4, 1, 0.01), at(1, 0, 0.13), at(0.4, -1, 0.01))
      }
      g.push([x * 0.6 - 0.006, 0, z * 0.6, 0], [x * 0.6 + 0.006, 0, z * 0.6, 0], [x, high, z, 0.5])
    }
    return g
  },
  // Pampas grass with silver plumes.
  susuki() {
    const g = []
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4 + rnd(i, 1) * 0.7,
        root = 0.12 * Math.sqrt(rnd(i, 5)),
        lean = 0.1 + 0.5 * rnd(i, 2) ** 1.4,
        tall = 0.6 + 0.5 * rnd(i, 3),
        wide = 0.007 + 0.005 * rnd(i, 4)
      const dir = [Math.cos(a), Math.sin(a)],
        side = [-dir[1] * wide, dir[0] * wide]
      const at = (t, k, tip = t * 0.55) => {
        const out = root + lean * t * t
        return [dir[0] * out + side[0] * k, tall * (t - 0.34 * t * t * lean), dir[1] * out + side[1] * k, tip]
      }
      g.push(at(0, -1), at(0, 1), at(0.55, 0.9), at(0, -1), at(0.55, 0.9), at(0.55, -0.9), at(0.55, -0.9), at(0.55, 0.9), at(1, 0))
      if (i % 4) continue
      g.push(at(0.92, 0, 1.2), at(1.12, 3.4, 1.5), at(1.4, 0.6, 1.5), at(0.92, 0, 1.2), at(1.4, 0.6, 1.5), at(1.12, -3.4, 1.5))
    }
    return g
  },
}
const shapes = Object.fromEntries(Object.entries(forms).map(([name, make]) => [name, new Float32Array(make().flat())]))

export function tuftMaterial(lampsOn) {
  const material = new T.MeshLambertNodeMaterial({ name: 'tufts', side: T.DoubleSide })
  const root = attribute('root', 'vec4'),
    look = attribute('look', 'vec4'),
    blade = attribute('blade', 'vec4')
  const turn = look.w
  const x = blade.x.mul(cos(turn)).sub(blade.z.mul(sin(turn))),
    z = blade.x.mul(sin(turn)).add(blade.z.mul(cos(turn)))
  const gust = sin(air.clock.mul(2.1).add(root.x.mul(0.5)).add(root.z.mul(0.41)))
    .mul(0.6)
    .add(sin(air.clock.mul(4.7).add(root.x.mul(1.7))).mul(0.25))
  const bend = blade.w.mul(blade.w).mul(gust).mul(0.05)
  // Too small to see from afar, so there the plants shrink away.
  const size = root.w.mul(smoothstep(88, 66, length(root.xyz.sub(cameraPosition))))
  material.positionNode = root.xyz.add(vec3(x.add(bend), blade.y, z.add(bend.mul(0.7))).mul(size))
  material.normalNode = transformNormalToView(vec3(0, 1, 0))
  const tip = inside(blade.w),
    tint = varying(look.xyz)
  const ray = normalize(positionWorld.sub(cameraPosition))
  const through = pow(max(dot(ray, air.sun), 0), 3).mul(air.shine)
  const own = tint.mul(tip.mul(0.95).add(0.3))
  material.colorNode = vec4(own, 1)
  material.emissiveNode = tint
    .mul(tip.mul(tip))
    .mul(air.gold)
    .mul(through)
    .mul(0.8)
    .add(own.mul(lampsOn(positionWorld, float(0.5))))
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

// ------------------------------------------------------------------- woods

// Whole trees for everything beyond the lane: pictures that turn towards the
// camera. Kept in tiles, so that whatever lies behind the rider costs nothing.
const tile = 660
export function woods(stage, map, spots) {
  const quad = [-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]
  const material = new T.MeshBasicNodeMaterial({ name: 'woods', side: T.DoubleSide, alphaTest: 0.42 })
  const corner = attribute('position', 'vec3'),
    root = attribute('root', 'vec4'),
    look = attribute('look', 'vec4'),
    kind = attribute('kind', 'vec4')
  const away = root.xyz.sub(cameraPosition)
  const flat = normalize(vec2(away.z.negate(), away.x))
  // The pictures lean back when they are seen from above, or they would be slivers.
  const over = smoothstep(0.15, 0.9, away.y.negate().div(length(away)))
  const ahead = normalize(vec2(away.x, away.z))
  const h = corner.y.mul(root.w)
  material.positionNode = root.xyz.add(
    vec3(
      flat.x.mul(corner.x).mul(kind.w).mul(root.w).add(ahead.x.mul(h).mul(over).mul(0.62)),
      h.mul(over.mul(-0.3).add(1)),
      flat.y.mul(corner.x).mul(kind.w).mul(root.w).add(ahead.y.mul(h).mul(over).mul(0.62)),
    ),
  )
  const mirrored = select(look.w.greaterThan(0), corner.x.add(0.5), corner.x.negate().add(0.5))
  const at = varying(vec2(mix(kind.x, kind.y, mirrored), corner.y.mul(0.496).add(kind.z)))
  const tint = varying(look.xyz)
  const rise = varying(corner.y)
  const image = texture(map, at)
  const ray = normalize(positionWorld.sub(cameraPosition))
  const through = pow(max(dot(ray, air.sun), 0), 3).mul(air.shine)
  // Their outlines are measured against the pixel, like those of the other cut-outs.
  const texel = at.mul(vec2(map.image.width, map.image.height))
  const cover = image.a.mul(max(length(fwidth(texel)).mul(0.5).log2(), 0).mul(0.22).add(1)).clamp(0, 1)
  const light = air.tint.mul(rise.mul(0.5).add(0.6)).add(air.gold.mul(air.shine).mul(through.mul(0.7).add(rise.mul(0.12))))
  material.colorNode = vec4(image.rgb.mul(tint).mul(light), cover)

  const cells = new Map()
  for (const spot of spots) {
    const key = Math.floor(spot.x / tile) + ',' + Math.floor(spot.z / tile)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(spot)
  }
  const meshes = []
  for (const list of cells.values()) {
    const roots = [],
      looks = [],
      shapesOf = []
    const box = new T.Box3()
    const p = new T.Vector3()
    for (const { x, y, z, high, kind: name, tint: c, flip } of list) {
      const [u0, v0, u1, , aspect] = kinds[name]
      roots.push(x, y, z, high)
      looks.push(...c, flip ? 1 : -1)
      shapesOf.push(u0 + 0.003, u1 - 0.003, v0 + 0.002, aspect)
      box.expandByPoint(p.set(x, y, z))
      box.expandByPoint(p.set(x, y + high, z))
    }
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(quad, 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.setAttribute('root', new T.InstancedBufferAttribute(new Float32Array(roots), 4))
    g.setAttribute('look', new T.InstancedBufferAttribute(new Float32Array(looks), 4))
    g.setAttribute('kind', new T.InstancedBufferAttribute(new Float32Array(shapesOf), 4))
    g.instanceCount = list.length
    g.boundingSphere = box.expandByScalar(9).getBoundingSphere(new T.Sphere())
    const mesh = new T.Mesh(g, material)
    stage.add(mesh)
    meshes.push(mesh)
  }
  return meshes
}
