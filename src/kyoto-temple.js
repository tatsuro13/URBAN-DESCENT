import { kyoto } from './courses/kyoto.js'
import { hue, up } from './kit.js'
import { rnd } from './utils.js'
import { bed, beside, edge, ground, hills } from './kyoto-land.js'
import { andon, bronze, crowd, frame, people, railing, tip, turned } from './kyoto-pieces.js'
import { card } from './kyoto-plants.js'
import { beam, ridge, skirt, slope, smoke } from './kyoto-roof.js'

const { route, point } = kyoto

// The temple: its gate, the gravel garden, the gallery and the great stage on its
// forest of posts, and the pagoda down in the town.

const old = 0x59412f
const plaster = 0xe8dfca

// A hipped gable roof: a skirt all around, and a gable on top of it.
export function greatRoof(b, { at, turn, eave, rise, gable = 0.52, sweep = 0.6, tint, mat = 'roof', thick = 0.34, scale = 1, wood }, fine) {
  const [ew, ed] = eave
  const top = [ew * 0.66, ed * gable]
  const low = rise * 0.42
  skirt(b, { at, turn, eave, top, rise: low, sweep, sag: 0.45, thick, tint, mat, scale, wood }, fine)
  const f = frame(up(at, low), turn)
  const high = rise - low
  const n = fine ? 4 : 1
  // The upper part: two concave slopes that end in broad gables.
  const w = top[0] + 0.5
  for (const k of [-1, 1]) {
    const row = (t) => {
      const l = k * top[1] * (1 - t)
      const h = high * (0.55 * t + 0.45 * t * t)
      return [f(-w, h, l), f(w, h, l)]
    }
    const rows = Array.from({ length: n + 1 }, (_, i) => row(i / n))
    const long = Math.hypot(top[1], high)
    b[mat].sheet(rows, (i, j) => [tint, ((j ? 1 : -1) * w) / (1.06 * scale), ((i / n) * long) / (0.94 * scale)], k > 0)
    for (const e of [-1, 1]) {
      // Barge boards and the plastered triangle behind them.
      for (let i = 0; i < n; i++) {
        const p = rows[i][e < 0 ? 0 : 1],
          q = rows[i + 1][e < 0 ? 0 : 1]
        b.timber.face(up(p, -0.42), up(q, -0.42), up(q, 0.02), up(p, 0.02), hue(old, 0.9), 0, 0, 0.5, 1)
      }
    }
  }
  for (const e of [-1, 1]) {
    const x = e * (w - 0.6)
    b.plaster.face(f(x, -0.05, -top[1] * 0.92), f(x, -0.05, top[1] * 0.92), f(x, high * 0.94, 0), f(x, high * 0.94, 0), hue(plaster, 0.72))
    if (fine) {
      beam(b.timber, f(x + e * 0.05, 0.1, -top[1] * 0.8), f(x + e * 0.05, 0.1, top[1] * 0.8), 0.16, 0.24, hue(old))
      beam(b.timber, f(x + e * 0.05, 0, 0), f(x + e * 0.05, high * 0.9, 0), 0.2, 0.16, hue(old))
    }
  }
  if (mat === 'roof') ridge(b, f(-w - 0.1, high - 0.04, 0), f(w + 0.1, high - 0.04, 0), 0.62 * scale, tint, fine)
  else beam(b.timber, f(-w - 0.1, high + 0.14, 0), f(w + 0.1, high + 0.14, 0), 0.5, 0.42, tint)
}

// The gate: two storeys, the lane runs through its middle bay.
export function* gatehouse(b, fine) {
  const s0 = 1284
  const { a, y, w } = route(s0)
  const f = frame(point(s0), a)
  const c = hue(old),
    d = hue(old, 0.6)
  const inner = Math.max(route(1281.4).w, w, route(1286.6).w) + 0.2
  const columns = [-inner - 3.3, -inner, inner, inner + 3.3]
  const depth = [-2.5, 0, 2.5]
  const low = (l) => route(s0 + l).y - y
  for (const x of columns)
    for (const l of depth) {
      const foot = low(l) - 0.25
      b.timber.tube([f(x, foot, l), f(x, 4.4, l)], [0.2, 0.185], [d, c], fine ? 12 : 6, 1, 2.4)
      if (fine) turned(b.stone, f(x, foot, l), a, [[0.4, 0], [0.38, 0.24], [0.26, 0.3]], 10, hue(0xd4ccbc), { flat: false })
      // Bracket arms.
      for (const [h, r] of [
        [4.42, 0.55],
        [4.72, 0.95],
      ]) {
        beam(b.timber, f(x - r, h, l), f(x + r, h, l), 0.18, 0.2, c)
        beam(b.timber, f(x, h, l - r), f(x, h, l + r), 0.18, 0.2, c)
      }
    }
  yield
  for (const l of depth) {
    beam(b.timber, f(columns[0] - 0.5, 4.1, l), f(columns[3] + 0.5, 4.1, l), 0.2, 0.32, c)
    beam(b.timber, f(columns[0], 3.3, l), f(columns[3], 3.3, l), 0.14, 0.24, c)
  }
  for (const x of columns) beam(b.timber, f(x, 4.1, depth[0] - 0.5), f(x, 4.1, depth[2] + 0.5), 0.2, 0.32, c)
  // Side bays: a plinth, bars in front, darkness and the shape of a guardian behind.
  for (const k of [-1, 1]) {
    const x0 = k * (inner + 0.22),
      x1 = k * (inner + 3.1)
    const mid = (x0 + x1) / 2
    for (const l of [-2.5, 2.5]) {
      b.plaster.face(f(x0, 2.9, l), f(x1, 2.9, l), f(x1, 3.2, l), f(x0, 3.2, l), hue(plaster))
      b.timber.block(f(mid, low(l) - 0.3, l), [2.9, 1.1, 0.16], a, c)
      const bars = fine ? 13 : 4
      for (let i = 0; i <= bars; i++) {
        const x = x0 + ((x1 - x0) * i) / bars
        beam(b.timber, f(x, 0.7, l), f(x, 2.95, l), 0.06, 0.08, c)
      }
    }
    b.timber.face(f(x0, -0.6, 2.4), f(x0, -0.6, -2.4), f(x0, 3.3, -2.4), f(x0, 3.3, 2.4), hue(0x4d3828), 0, 0, 5, 1.8)
    b.timber.face(f(x1, -1, -2.4), f(x1, -1, 2.4), f(x1, 4.2, 2.4), f(x1, 4.2, -2.4), hue(0x4d3828), 0, 0, 5, 2)
    b.timber.block(f(mid, -0.6, 0), [2.7, 1.3, 1.2], a, d)
    if (fine) {
      const red = hue(0x8c3322)
      b.solid.tube([f(mid, 0.7, 0), f(mid, 1.4, 0), f(mid + 0.1 * k, 2.1, -0.1), f(mid, 2.6, 0)], [0.42, 0.34, 0.42, 0.12], red, 8)
      b.solid.ball(...f(mid, 2.82, 0), 0.22, 0.26, 0.22, 0x8c3322)
    }
  }
  yield
  // Ceiling, balcony and the upper storey.
  const wide = columns[3] + 1.1,
    deep = 3.6
  b.timber.block(f(0, 4.95, 0), [2 * wide, 0.16, 2 * deep], a, hue(old, 0.85))
  for (const k of [-1, 1]) {
    for (const h of [0.35, 0.72, 0.98]) {
      beam(b.timber, f(-wide, 5.1 + h, k * deep), f(wide, 5.1 + h, k * deep), 0.08, 0.09, c)
      beam(b.timber, f(k * wide, 5.1 + h, -deep), f(k * wide, 5.1 + h, deep), 0.08, 0.09, c)
    }
    const posts = fine ? 9 : 4
    for (let i = 0; i <= posts; i++) beam(b.timber, f(-wide + (2 * wide * i) / posts, 5, k * deep), f(-wide + (2 * wide * i) / posts, 6.2, k * deep), 0.1, 0.1, c)
  }
  const [bw, bd] = [columns[3] + 0.1, 2.6]
  for (const [p, q] of [
    [f(-bw, 5.1, bd), f(bw, 5.1, bd)],
    [f(bw, 5.1, -bd), f(-bw, 5.1, -bd)],
    [f(bw, 5.1, bd), f(bw, 5.1, -bd)],
    [f(-bw, 5.1, -bd), f(-bw, 5.1, bd)],
  ]) {
    b.plaster.face(p, q, up(q, 2.6), up(p, 2.6), hue(plaster))
    const n = 6
    for (let i = 0; i <= n; i++) {
      const at = p.map((v, j) => v + ((q[j] - v) * i) / n)
      beam(b.timber, at, up(at, 2.6), 0.2, 0.2, c)
    }
    for (const h of [0.15, 1.75, 2.55]) beam(b.timber, up(p, h), up(q, h), 0.18, 0.2, c)
  }
  yield
  greatRoof(b, { at: f(0, 7.9, 0), turn: a, eave: [bw + 2.3, bd + 2.3], rise: 4.3, sweep: 0.75, tint: hue(smoke), wood: old }, fine)
  yield
  if (fine) for (const x of [-1.05, 1.05]) bronze(b, f(x, 3.08, -2.9), 0.9, fine, 0.9)
}

// Clay walls with a tiled coping, on a foot of stones.
export function clayWall(b, p, q, high, fine, tint = 0xd8bd8e, eave = 0.52) {
  const dx = q[0] - p[0],
    dz = q[2] - p[2]
  const l = Math.hypot(dx, dz)
  const n = [-dz / l, 0, dx / l]
  const off = (v, d, h) => [v[0] + n[0] * d, v[1] + h, v[2] + n[2] * d]
  const c = hue(tint)
  for (const k of [1, -1]) {
    const [m, o] = k > 0 ? [p, q] : [q, p]
    b.wall.face(off(m, 0.34 * k, -0.6), off(o, 0.34 * k, -0.6), off(o, 0.3 * k, 0.55), off(m, 0.3 * k, 0.55), hue(0xffffff, 0.92), 0, 0, l / 2.6, 0.44)
    b.plaster.face(off(m, 0.24 * k, 0.55), off(o, 0.24 * k, 0.55), off(o, 0.2 * k, high), off(m, 0.2 * k, high), c, 0, 0, 1, 1, c.map((v) => v * 0.8))
    // Pale lines run along the clay.
    if (fine) for (const h of [0.42, 0.62, 0.82]) b.solid.face(off(m, 0.243 * k - 0.0 * h, high * h), off(o, 0.243 * k, high * h), off(o, 0.243 * k, high * h + 0.035), off(m, 0.243 * k, high * h + 0.035), hue(0xf2e8d0))
    slope(b, off(m, eave * k, high - 0.02), off(o, eave * k, high - 0.02), off(o, 0, high + 0.34), off(m, 0, high + 0.34), { thick: 0.07, ends: fine }, fine)
  }
  ridge(b, off(p, 0, high + 0.3), off(q, 0, high + 0.3), 0.17, hue(smoke), fine)
}
// The walls of the garden run along both sides and end at the gate.
export function garden(b, s, t, k, fine) {
  const n = k < 0 ? 19 : 17.5
  clayWall(b, beside(s, k, n), beside(t, k, n), 2.35, fine)
}
// Groups of rocks in the raked gravel, on islands of moss.
export const islands = [
  [1300, -1, 7.5, 1.5, 5],
  [1318, 1, 8, 1.2, 3],
  [1340.5, -1, 10, 1.7, 7],
  [1352, 1, 6.5, 1.35, 5],
  [1369, -1, 6, 1.1, 3],
]
export function island(b, [s, k, n, size, count], fine) {
  const seed = Math.round(s)
  const p = beside(s, k, n)
  const mound = fine ? 5 : 2,
    around = fine ? 16 : 8
  b.earth.sheet(
    Array.from({ length: mound + 1 }, (_, i) => {
      const r = Math.max(tip, 1 - i / mound)
      return Array.from({ length: around + 1 }, (_, j) => {
        const a = (j / around) * 6.283
        const w = size * 1.9 * r * (1 + 0.22 * Math.sin(a * 2 + seed) + 0.1 * Math.sin(a * 3))
        return [p[0] + Math.cos(a) * w * 1.35, p[1] - 0.05 + 0.4 * (1 - r * r) * size * 0.7, p[2] + Math.sin(a) * w]
      })
    }),
    (i) => [hue(0xd8d4b0, 0.8 + 0.2 * (i / mound)), 0, 0],
    true,
  )
  for (let i = 0; i < count; i++) {
    const r = (m) => rnd(seed, i, 70 + m)
    const a = i * 2.4 + r(1)
    const d = i ? size * (0.5 + 0.75 * r(2)) : 0
    const h = size * (i ? 0.35 + 0.45 * r(3) : 1)
    b.stone.rock(p[0] + Math.cos(a) * d * 1.3, p[1] + h * 0.42, p[2] + Math.sin(a) * d, [h * (0.55 + 0.4 * r(4)), h, h * (0.5 + 0.4 * r(5))], r(6) * 6, seed + i, hue(0xb9b2a4, 0.75 + 0.35 * r(7)), fine)
  }
}

// The great bell hangs in a house of its own: four slanting posts under a heavy roof,
// and a beam on ropes that strikes it.
export function* belfry(b, s, k, n, fine) {
  const p = beside(s, k, n)
  const turn = route(s).a + 0.12
  const f = frame(p, turn)
  const c = hue(old, 1.05)
  const top = 4.1
  b.wall.block(f(0, -0.6, 0), [5.8, 1.15, 5.8], turn, hue(0xffffff, 0.95), 2.4, hue(0xffffff, 0.5))
  b.stone.block(f(0, 0.55, 0), [6.1, 0.14, 6.1], turn, hue(0xd6cebe))
  const at = (i, h, l) => f(i * (2.25 - 0.09 * h), h, l * (2.25 - 0.09 * h))
  for (const i of [-1, 1])
    for (const l of [-1, 1]) {
      b.timber.tube([at(i, 0.6, l), at(i, top, l)], [0.2, 0.17], [c.map((v) => v * 0.6), c], fine ? 10 : 5, 1, 2.2)
      if (fine) turned(b.stone, at(i, 0.62, l), turn, [[0.36, 0], [0.3, 0.16]], 8, hue(0xcac2b2))
    }
  for (const h of [1.5, 3.3, top]) {
    for (const e of [-1, 1]) {
      beam(b.timber, at(-1.12, h, e), at(1.12, h, e), 0.16, 0.24, c)
      beam(b.timber, at(e, h, -1.12), at(e, h, 1.12), 0.16, 0.24, c)
    }
    if (h < 2) continue
    beam(b.timber, at(-1, h + 0.1, 0), at(1, h + 0.1, 0), 0.22, 0.28, c)
  }
  yield
  greatRoof(b, { at: f(0, top + 0.35, 0), turn, eave: [3.9, 3.7], rise: 2.7, sweep: 0.5, tint: hue(smoke), wood: old, thick: 0.24 }, fine)
  yield
  // Bronze gone green, taller than a man, with rows of knobs around its shoulder.
  const bell = hue(0x4f6152),
    dim = hue(0x34423a)
  const o = { flat: false }
  const low = 1.35
  turned(b.solid, f(0, low, 0), turn, [[0.6, 0], [0.63, 0.02], [0.61, 0.14], [0.565, 0.5], [0.545, 0.95], [0.52, 1.25], [0.42, 1.43], [0.22, 1.54], [0, 1.57]], fine ? 22 : 8, [dim, bell, bell, bell, bell, bell, bell, dim, dim], o)
  b.solid.tube([f(-0.16, low + 1.5, 0), f(-0.1, low + 1.78, 0), f(0.1, low + 1.78, 0), f(0.16, low + 1.5, 0)], 0.05, dim, fine ? 7 : 4)
  b.solid.tube([f(0, low + 1.76, 0), f(0, 3.42, 0)], 0.03, [0.02, 0.018, 0.016], 4)
  if (fine) {
    for (const h of [0.2, 0.62, 0.92]) turned(b.solid, f(0, low + h, 0), turn, [[0.602 - h * 0.06, 0], [0.62 - h * 0.06, 0.03], [0.6 - h * 0.06, 0.06]], 22, bell.map((v) => v * 1.25), o)
    for (let j = 0; j < 40; j++) {
      const a = (j % 20) * 0.314 + (j > 19 ? 0.157 : 0)
      const h = low + 1.03 + (j > 19 ? 0.12 : 0)
      b.solid.ball(...f(Math.cos(a) * 0.54, h, Math.sin(a) * 0.54), 0.034, 0.034, 0.034, 0x5d705f)
    }
  }
  const log = 1.72
  b.timber.tube([f(0.85, log, 0), f(2.9, log, 0)], 0.115, hue(0x8a6a4a), fine ? 10 : 5, 1, 1.2)
  for (const i of [1.2, 2.2]) b.solid.tube([f(i, log + 0.1, 0), f(i * 0.92, 3.3, 0)], 0.018, hue(0xb59a62), 4)
}
// Water fills a tube of bamboo until it tips over and knocks on a stone.
export function deerScarer(b, s, k, n, fine) {
  const p = beside(s, k, n)
  const { a } = route(s)
  const f = frame(p, a)
  const cane = hue(0xcfc988),
    fresh = hue(0xa8b56a)
  // Moss, a hollowed stone full of water and a few rocks around it.
  b.earth.sheet(
    [1, 0.72, 0.36, tip].map((r, i) =>
      Array.from({ length: 15 }, (_, j) => {
        const q = (j / 14) * 6.283
        const w = 1.75 * r * (1 + 0.16 * Math.sin(q * 2 + 1))
        return f(Math.cos(q) * w, -0.04 + 0.09 * i, Math.sin(q) * w * 1.25)
      }),
    ),
    () => [hue(0xe2deb8), 0, 0],
    true,
  )
  const stone = hue(0xcfc9ba, 0.9)
  turned(b.stone, f(0, 0.1, -0.55), a, [[0.42, -0.2], [0.46, 0.18], [0.42, 0.34], [0.27, 0.36], [0.24, 0.24]], fine ? 12 : 6, stone, { flat: false })
  const pool = [0.27, tip].map((r) => Array.from({ length: 11 }, (_, j) => f(Math.cos((j / 10) * 6.283) * r, 0.42, -0.55 + Math.sin((j / 10) * 6.283) * r)))
  b.water.sheet(pool, () => [[0.1, 0, 0], 0, 0])
  for (const [i, l, size] of [
    [-0.95, 0.7, 0.42],
    [0.85, 0.95, 0.34],
    [1.05, -0.8, 0.5],
    [0.05, 0.95, 0.2],
  ])
    b.stone.rock(...f(i, size * 0.4, l), [size, size * 0.8, size * 1.1], i * 3, Math.round(s + i * 9), hue(0xb9b2a4, 0.9), fine)
  // The spout, and the tube on its axle between two posts.
  b.cane.tube([f(-0.85, 0.05, -0.55), f(-0.85, 1.28, -0.55)], 0.055, fresh, fine ? 8 : 4, 1, 1.7)
  b.cane.tube([f(-0.95, 1.12, -0.55), f(-0.12, 0.98, -0.5)], 0.036, cane, fine ? 7 : 4, 1, 1)
  for (const l of [-0.2, 0.2]) b.cane.tube([f(0.06, 0, 0.12 + l), f(0.06, 0.74, 0.12 + l)], 0.03, fresh, fine ? 6 : 3, 1, 0.9)
  b.cane.tube([f(0.06, 0.6, -0.12), f(0.06, 0.6, 0.36)], 0.018, cane, 5)
  b.cane.tube([f(0.02, 0.34, 0.85), f(0.06, 0.6, 0.12), f(0.1, 0.84, -0.5)], 0.062, cane, fine ? 9 : 5, 1, 1.8)
  if (fine) b.solid.tube([f(-0.12, 0.97, -0.5), f(-0.02, 0.7, -0.52), f(0.02, 0.44, -0.54)], 0.008, [0.75, 0.78, 0.8], 3)
}
// A drum as wide as a cartwheel on its stand, and somebody who beats it.
export function drum(b, s, k, fine) {
  const { a } = route(s)
  const q = point(s, k * (route(s).w + 2.7))
  const y = tierAt(s)
  const turn = a - k * 0.5
  const f = frame([q[0], y, q[2]], turn)
  const r = 0.74,
    long = 0.62
  const red = hue(0x7e2a18),
    wood = hue(0x3a271c)
  // The barrel lies across, its skin towards whoever comes riding.
  const ring = (l, w) => Array.from({ length: fine ? 21 : 9 }, (_, j) => f(Math.cos((j / (fine ? 20 : 8)) * 6.283) * w, 1.52 + Math.sin((j / (fine ? 20 : 8)) * 6.283) * w, l))
  b.lacquer.sheet([ring(-long, r * 0.88), ring(-long * 0.4, r), ring(long * 0.4, r), ring(long, r * 0.88)], (i, j) => [red, j / 4, i / 3], true)
  for (const l of [-1, 1]) {
    const hide = ring(l * long, r * 0.9)
    b.solid.sheet([hide, ring(l * long * 1.02, tip)], (i) => [hue(0xe4d2ac, i ? 1 : 0.78), 0, 0], l < 0)
    if (fine) for (let j = 0; j < 28; j++) b.solid.ball(...f(Math.cos(j * 0.2244) * r * 0.93, 1.52 + Math.sin(j * 0.2244) * r * 0.93, l * long * 0.93), 0.022, 0.022, 0.022, 0x1d1712)
  }
  for (const i of [-1, 1]) {
    beam(b.timber, f(i * 0.82, 0, -0.5), f(i * 0.3, 0.95, -0.3), 0.12, 0.14, wood)
    beam(b.timber, f(i * 0.82, 0, 0.5), f(i * 0.3, 0.95, 0.3), 0.12, 0.14, wood)
    beam(b.timber, f(i * 0.86, 0.1, -0.7), f(i * 0.86, 0.1, 0.7), 0.12, 0.16, wood)
  }
  beam(b.timber, f(-0.86, 0.3, 0), f(0.86, 0.3, 0), 0.12, 0.14, wood)
  people(b, f(0.75, 0.02, 1.2), turn + 0.5, 1, 1, { high: 1.74 })
}

// ----------------------------------------------------------------- gallery

const gallery = [1386, 1460]
const bay = 3.7
export function* gallerySlice(b, start, fine) {
  const from = Math.max(gallery[0], start),
    to = Math.min(gallery[1], start + 40)
  if (to <= from) return
  const c = hue(old, 1.05),
    d = hue(old, 0.62)
  const step = fine ? 0.5 : 4
  // Polished boards along the walk.
  for (let s = from; s < to - 0.01; s += step) {
    const t = Math.min(to, s + step)
    const n = fine ? 9 : 1
    for (let i = 0; i < n; i++) {
      const u0 = (i / n) * 2 - 1,
        u1 = ((i + 1) / n) * 2 - 1
      const tone = hue(0x9a7350, 0.8 + 0.3 * rnd(i, Math.floor(s / 4), 71)).map((v) => v * (Math.abs(u0 + u1) > 1.4 ? 0.75 : 1))
      const w0 = route(s).w + 0.3,
        w1 = route(t).w + 0.3
      b.timber.face(point(s, u0 * w0), point(s, u1 * w0), point(t, u1 * w1), point(t, u0 * w1), tone, i * 0.31, s / 1.9, i * 0.31 + 0.28, t / 1.9)
    }
  }
  if (fine) {
    for (let i = 1; i < 9; i++) {
      const u = (i / 9) * 2 - 1
      for (let s = from; s < to - 0.01; s += 2) {
        const t = Math.min(to, s + 2)
        b.solid.face(point(s, u * (route(s).w + 0.3) - 0.008, 0.003), point(s, u * (route(s).w + 0.3) + 0.008, 0.003), point(t, u * (route(t).w + 0.3) + 0.008, 0.003), point(t, u * (route(t).w + 0.3) - 0.008, 0.003), hue(0x130d0a))
      }
    }
  }
  yield
  for (let i = Math.ceil((from - gallery[0]) / bay - 0.001); ; i++) {
    const s = gallery[0] + i * bay
    if (s >= to || s > gallery[1] - 0.5) break
    const { a, w } = route(s)
    const e = Math.min(gallery[1], s + bay)
    for (const k of [-1, 1]) {
      const foot = beside(s, k, 0.3)[1] - route(s).y - 0.3
      const at = (h, n = 0.1) => edge(s, k, n, h)
      b.timber.tube([at(foot), at(3.05)], [0.125, 0.115], [d, c], fine ? 10 : 5, 1, 2)
      if (fine) {
        turned(b.stone, at(foot), a, [[0.27, 0], [0.24, 0.2]], 8, hue(0xcfc7b7))
        beam(b.timber, edge(s, k, 0.1, 2.62), edge(s, k, -0.42, 2.98), 0.09, 0.12, c)
      }
      beam(b.timber, edge(s, k, 0.1, 3), edge(e, k, 0.1, 3), 0.16, 0.22, c)
      railing(b, s, e, k, fine, { high: 0.82, tint: old, every: bay, thick: 0.86 })
      // Roof: eaves outside, open rafters inside.
      const p = [edge(s, k, 1.15, 2.98), edge(e, k, 1.15, 2.98), point(e, 0, 4.12), point(s, 0, 4.12)]
      if (k > 0) slope(b, p[0], p[1], p[2], p[3], { ends: fine, rafters: fine ? 0.46 : 0, under: 0x6a4d37 }, fine)
      else slope(b, p[1], p[0], p[3], p[2], { ends: fine, rafters: fine ? 0.46 : 0, under: 0x6a4d37 }, fine)
    }
    beam(b.timber, point(s, -w - 0.4, 3.02), point(s, w + 0.4, 3.02), 0.15, 0.24, c)
    beam(b.timber, point(s, 0, 3.1), point(s, 0, 4), 0.14, 0.14, c)
    ridge(b, point(s, 0, 4.1), point(e, 0, 4.1), 0.24, hue(smoke), false)
    beam(b.timber, point(s, 0, 3.98), point(e, 0, 3.98), 0.14, 0.18, d)
    // The last ones hang higher, clear of the name behind the gallery.
    bronze(b, point(s + bay / 2, 0, s > gallery[1] - 10 ? 3.14 : 2.72), 0.86, fine, 0.75)
    yield
  }
}

// ------------------------------------------------------------- the great stage

const deck = [1460, 1562]
const outer = 7.6
// Level platforms step down on both sides of the ramp: this is their height.
const tier = 6
const tierAt = (s) => {
  const i = Math.floor((s - deck[0]) / tier)
  const mid = Math.min(deck[1], deck[0] + (i + 0.35) * tier)
  return route(mid).y - (s > 1556 ? 0.1 : 0)
}
export function* stageSlice(b, start, fine) {
  const from = Math.max(deck[0], start),
    to = Math.min(deck[1], start + 40)
  if (to <= from) return
  const c = hue(old, 1.1),
    d = hue(old, 0.66)
  const lipY = route(deck[1] - 0.001).y
  // The ramp: broad boards across, worn pale in the middle.
  const step = fine ? 0.5 : 4
  const us = fine ? [-1, -0.6, -0.2, 0.2, 0.6, 1] : [-1, 1]
  const rows = []
  for (let s = from; s < to; s += step) rows.push(s)
  rows.push(to - 0.001)
  const board = (s) => 0.82 + 0.32 * rnd(Math.floor(s / 0.3), 5, 72)
  b.timber.sheet(
    rows.map((s) => us.map((u) => point(s, u * (route(s).w + 0.02)))),
    (i, j) => [hue(0xa27a55, board(rows[i]) * (1.06 - 0.3 * Math.abs(us[j]) ** 3)), rows[i] / 0.9, (us[j] * route(rows[i]).w) / 1.9],
  )
  if (fine)
    for (let s = Math.ceil(from / 0.3) * 0.3; s < to - 0.02; s += 0.3) {
      const { w } = route(s)
      b.solid.face(point(s, -w, 0.004), point(s, w, 0.004), point(s + 0.022, w, 0.004), point(s + 0.022, -w, 0.004), hue(0x150e0a))
    }
  yield
  for (let i = Math.floor((from - deck[0]) / tier + 0.001); ; i++) {
    const s = deck[0] + i * tier
    if (s >= to - 0.01) break
    if (s < from - 0.01) continue
    const e = Math.min(deck[1], s + tier)
    const y = tierAt(s + 0.1),
      next = e >= deck[1] ? lipY - 1.2 : tierAt(e + 0.1)
    const level = (p, h) => [p[0], h, p[2]]
    for (const k of [-1, 1]) {
      const n0 = route(s).w + 0.02,
        n1 = route(e).w + 0.02
      const p = [point(s, k * n0), point(s, k * outer), point(e, k * outer), point(e, k * n1)].map((q) => level(q, y))
      const tone = hue(0x8f6b4b, 0.8 + 0.3 * rnd(i, k, 73))
      b.timber.face(...(k > 0 ? p : [p[1], p[0], p[3], p[2]]), tone, 0, 0, (outer - n0) / 0.9, tier / 1.9)
      // The step down to the next platform, and cheeks between ramp and platform.
      b.timber.face(level(p[3], next - 0.1), level(p[2], next - 0.1), p[2], p[3], tone.map((v) => v * 0.6), 0, 0, 6, 0.6)
      const q = [point(s, k * n0), point(e, k * n1)]
      b.timber.face(level(q[0], Math.min(y, q[0][1]) - 0.35), level(q[1], Math.min(y, q[1][1]) - 0.35), level(q[1], Math.max(y, q[1][1])), level(q[0], Math.max(y, q[0][1])), tone.map((v) => v * 0.7), 0, 0, tier / 1.9, 0.5)
      if (fine) {
        // Joints between the boards of the platform.
        for (let j = 1; j < 14; j++) {
          const x = n0 + ((outer - n0) * j) / 14
          b.solid.face(level(point(s, k * x), y + 0.004), level(point(s, k * (x + 0.02)), y + 0.004), level(point(e, k * (x + 0.02)), y + 0.004), level(point(e, k * x), y + 0.004), hue(0x18100b))
        }
      }
      railing(b, s, e, k, fine, { high: 0.9, tint: old, every: 2, base: (t) => Math.max(route(t).y, y) })
      railing(b, s, e, k, fine, { n: outer - route(s).w, high: 1.05, tint: old, every: 2, base: () => y })
      // Edge beams.
      beam(b.timber, level(point(s, k * outer), y - 0.2), level(point(e, k * outer), y - 0.2), 0.3, 0.36, c)
      yield
    }
    if (s + tier > deck[1] - 0.1) {
      // The front of the stage, looked at from the air.
      const w = outer
      const p = point(deck[1], -w),
        q = point(deck[1], w)
      beam(b.timber, level(p, lipY - 0.3), level(q, lipY - 0.3), 0.36, 0.5, c)
      for (const k of [-1, 1]) {
        const base = () => y
        const { a } = route(deck[1])
        for (let j = 0; j < 4; j++) {
          const x = route(deck[1]).w + 0.12 + j * 1.8
          b.timber.block(level(point(deck[1], k * x), base()), [0.12, 1.15, 0.12], a, c)
        }
        for (const h of [1, 0.6, 0.2]) beam(b.timber, level(point(deck[1], k * (route(deck[1]).w + 0.12)), y + h), level(point(deck[1], k * w), y + h), 0.09, 0.09, c)
      }
    }
    yield
    trestle(b, s, y, fine)
    yield
  }
}
// The posts under the stage: tall trunks of zelkova, tied by beams that run through
// them, with little roofs of board on their ends.
function trestle(b, s, y, fine) {
  const c = hue(old, 0.95),
    d = hue(old, 0.45)
  const xs = [-7, -3.5, 0, 3.5, 7]
  const { a } = route(s)
  const feet = xs.map((x) => {
    const p = point(s, x)
    const k = x < 0 ? -1 : 1
    const n = Math.abs(x) - route(s).w
    const h = n > 0 ? beside(Math.min(s, 1561.9), k, n)[1] : bed(Math.min(s, 1561.9))
    return [p[0], h - 0.4, p[2]]
  })
  const top = y - 0.35
  for (const [i, foot] of feet.entries()) {
    if (top - foot[1] < 0.5) continue
    b.timber.tube([foot, [foot[0], top, foot[2]]], [0.33, 0.29], [d, c], fine ? 9 : 4, 1.4, (top - foot[1]) / 1.9)
    if (fine && top - foot[1] > 3) turned(b.stone, up(foot, 0.2), a, [[0.75, 0], [0.6, 0.4], [0.4, 0.5]], 8, hue(0xc9c1b1))
  }
  for (let h = top - 1.3; h > Math.min(...feet.map((f) => f[1])) + 1.2; h -= 3.3) {
    const at = (x) => {
      const p = point(s, x)
      return [p[0], h, p[2]]
    }
    beam(b.timber, at(-7.7), at(7.7), 0.16, 0.42, c)
    if (fine) for (const x of [-7.7, 7.7]) b.timber.block(up(at(x), 0.2), [0.5, 0.05, 0.34], a, hue(0x8a7a66))
    // Ties along the stage.
    const t = Math.min(deck[1], s + tier)
    for (const x of fine ? xs : [-7, 7]) {
      const p = point(s, x),
        q = point(t, x)
      const g = feet[xs.indexOf(x)][1]
      if (h < g + 0.5) continue
      beam(b.timber, [p[0], h - 0.44, p[2]], [q[0], h - 0.44, q[2]], 0.15, 0.36, d)
    }
  }
}
// Everybody stands on the platform he belongs to: a group is up to 1.7 m wide and ends
// before the step down to the next one.
export function stagePeople(b, start, fine) {
  for (let s = deck[0] + 2 * tier; s < deck[1] - 1; s += tier) {
    if (s < start || s >= start + 40) continue
    const y = tierAt(s + 0.1)
    for (const k of [-1, 1]) crowd(b, s + 0.3, s + tier - 1.7, k, 0.55, fine, { rows: k > 0 ? 1 : 2, gap: 1.2, base: () => y, tint: 0.95 })
  }
}
// The great hall behind the stage, all roof: on the left, its floor level with the
// upper end of the deck.
export function* mainHall(b, fine) {
  const s0 = 1490
  const { a } = route(s0)
  const y = route(1474).y
  const p = point(s0, -(outer + 13.4))
  const f = frame([p[0], y, p[2]], a)
  const c = hue(old, 0.95),
    d = hue(old, 0.55)
  const [w, l] = [10.6, 17]
  // Floor, veranda and the posts below.
  b.timber.block(f(0, -0.4, 0), [2 * w + 4, 0.4, 2 * l + 4], a, hue(0x7d5c41))
  for (let x = -w - 1.5; x <= w + 1.6; x += 4.03)
    for (let m = -l - 1.5; m <= l + 1.6; m += 5) {
      if (Math.abs(x) < w && Math.abs(m) < l) continue
      const foot = f(x, 0, m)
      const g = Math.min(ground(foot[0], foot[2]), y - 0.5)
      b.timber.tube([[foot[0], g - 0.4, foot[2]], [foot[0], y - 0.3, foot[2]]], 0.24, d, fine ? 8 : 4, 1, 3)
    }
  yield
  const walls = [
    [f(w, 0, -l), f(w, 0, l), 9],
    [f(-w, 0, l), f(-w, 0, -l), 9],
    [f(-w, 0, -l), f(w, 0, -l), 6],
    [f(w, 0, l), f(-w, 0, l), 6],
  ]
  for (const [i, [m, n, bays]] of walls.entries()) {
    b.timber.face(m, n, up(n, 5.2), up(m, 5.2), hue(0x4a3526), 0, 0, 20, 2.6, hue(0x33241a))
    for (let j = 0; j <= bays; j++) {
      const q = m.map((v, o) => v + ((n[o] - v) * j) / bays)
      b.timber.tube([up(q, -0.4), up(q, 5.6)], 0.24, c, fine ? 9 : 5, 1, 2.8)
      if (j === bays || i === 1) continue
      const e = m.map((v, o) => v + ((n[o] - v) * (j + 1)) / bays)
      const inside = (t, h) => up(q.map((v, o) => v + (e[o] - v) * t), h)
      // Lattice shutters, and light of candles behind some of them.
      if (fine && i < 3) {
        for (let u = 1; u < 6; u++) beam(b.timber, inside(u / 6, 0.5), inside(u / 6, 3.6), 0.07, 0.07, c)
        for (const h of [0.5, 1.3, 2.1, 2.9, 3.6]) beam(b.timber, inside(0.04, h), inside(0.96, h), 0.07, 0.07, c)
      }
      if (j % 3 === 1) b.lantern.face(inside(0.14, 0.6), inside(0.86, 0.6), inside(0.86, 3.4), inside(0.14, 3.4), [0.55, 0.3, 0.12], 0, 0.2, 1, 0.8)
    }
    for (const h of [0.2, 4.1, 5.3]) beam(b.timber, up(m, h), up(n, h), 0.26, 0.34, c)
    yield
  }
  if (fine)
    for (let j = 0; j < 6; j++) bronze(b, f(w + 1.6, 3.4, -l + 3 + j * 5.6), 1.4, fine, 1.5)
  // A mighty roof of bark shingles.
  greatRoof(b, { at: f(0, 6.1, 0), turn: a + Math.PI / 2, eave: [l + 4.2, w + 4.4], rise: 11.5, sweep: 1.1, thick: 0.7, tint: hue(0x6d5442), mat: 'timber', scale: 0.4, wood: old, gable: 0.5 }, fine)
  yield
}

// ------------------------------------------------------------------ pagoda

// It stands in the axis of the long straight street, on a mound with stone walls high
// above its roofs, where the canal ends.
export const pagodaAt = [152.4, -2057]
const mound = { low: 17.4, step: 7, high: 13 }
export const pagodaFoot = () => hills(...pagodaAt) + 2 * mound.step
export function* pagoda(b, fine = true) {
  const [x, z] = pagodaAt
  const K = 1.7
  const y = pagodaFoot() + 1.3
  const turn = -0.07
  const base = frame([x, y, z], turn)
  const f = (i, h, l) => base(i * K, h * K, l * K)
  const c = hue(old, 1.05),
    white = hue(0xece4d2)
  b.stone.block(f(0, -1.4 / K, 0), [15.5, 1.4, 15.5], turn, hue(0xd6cebe, 0.95))
  // Two terraces with battered walls, steeper towards the top.
  const land = pagodaFoot() - 2 * mound.step
  for (const [i, r] of [mound.low, mound.high].entries()) {
    const low = land + i * mound.step - (i ? 0.2 : 4),
      top = land + (i + 1) * mound.step
    const rows = [0, 0.3, 0.64, 1].map((t) => [low + (top - low) * t, r + 2.1 * (1 - t) ** 1.6])
    for (let j = 0; j < 4; j++) {
      const own = frame([x, 0, z], turn + (j * Math.PI) / 2)
      for (let m = 1; m < rows.length; m++) {
        const [h0, r0] = rows[m - 1],
          [h1, r1] = rows[m]
        b.wall.face(own(-r0, h0, r0), own(r0, h0, r0), own(r1, h1, r1), own(-r1, h1, r1), hue(0xffffff, 0.95), -r0 / 4, h0 / 4, r0 / 4, h1 / 4, m === 1 ? [0.55, 0.55, 0.55] : undefined)
      }
      b.stone.face(own(-r, top, r), own(r, top, r), own(r - 6, top, r - 6), own(-r + 6, top, r - 6), hue(0xcfc7b7, 0.8))
      if (!i) clayWall(b, own(-r + 0.5, top, r - 0.5), own(r - 0.5, top, r - 0.5), 1.9, false, 0xe8dfca)
      else {
        for (let u = -3; u <= 3; u++) andon(b, own(u * 3.9, top, r - 0.6), turn, 0.62, 0.86, false, 0.25)
        railing2(b, own, r - 0.25, top)
      }
      // Maples between the walls.
      if (!i)
        for (let u = 0; u < 6; u++) {
          const q = (n) => rnd(j * 6 + u, n, 74)
          const at = own((u / 5 - 0.5) * 2 * (r - 2) + 1.4 * (q(1) - 0.5), top - 0.3, r - 2.2 - 0.9 * q(2))
          const tone = 0.8 + 0.3 * q(3)
          for (const w of [0, 1.57]) card(b, at, 5.6 + 2.6 * q(4), turn + w + q(5), q(6) > 0.3 ? 'maple' : 'gold', [tone, tone, tone])
        }
    }
    yield
  }
  let h = 0
  for (let i = 0; i < 5; i++) {
    const w = 3.7 - i * 0.36
    const tall = i ? 2.15 : 3.5
    const eave = w + 3.5 - i * 0.12
    // Walls: white panels between dark posts, doors in the middle.
    for (let j = 0; j < 4; j++) {
      const own = frame([x, y + h * K, z], turn + (j * Math.PI) / 2)
      const g = (u, v, l) => own(u * K, v * K, l * K)
      b.plaster.face(g(-w, 0, w), g(w, 0, w), g(w, tall, w), g(-w, tall, w), white)
      for (const u of [-1, -0.36, 0.36, 1]) beam(b.timber, g(u * w, 0, w), g(u * w, tall, w), 0.26 * K, 0.26 * K, c)
      for (const v of [0.12, tall * 0.62, tall - 0.12]) beam(b.timber, g(-w, v, w + 0.02), g(w, v, w + 0.02), 0.2 * K, 0.22 * K, c)
      b.timber.face(g(-w * 0.3, 0.1, w + 0.06), g(w * 0.3, 0.1, w + 0.06), g(w * 0.3, tall * 0.86, w + 0.06), g(-w * 0.3, tall * 0.86, w + 0.06), hue(0x6e2a1c), 0, 0, 2, 1)
      // Brackets that carry the eaves.
      for (const [r, v] of [
        [0.55, tall],
        [1.1, tall + 0.3],
      ])
        beam(b.timber, g(-w - r, v, w + r), g(w + r, v, w + r), 0.26 * K, 0.28 * K, c)
      if (i) {
        // A railing around every upper storey.
        const r = w + 0.75
        for (const v of [0.18, 0.5, 0.78]) beam(b.lacquer, g(-r, v, r), g(r, v, r), 0.08 * K, 0.09 * K, hue(0x9a3a22))
      }
    }
    skirt(b, { at: f(0, h + tall + 0.62, 0), turn, eave: [eave * K, eave * K], top: [(w - 0.1) * K, (w - 0.1) * K], rise: (i === 4 ? 2.6 : 1.45) * K, sweep: 0.62 * K, sag: 0.35, thick: 0.3 * K, tint: hue(smoke), wood: old, wall: 0.8 * K, scale: 1.2 }, fine && i < 5)
    h += tall + (i === 4 ? 0 : 1.9)
    yield
  }
  // The top roof closes in a point under a tall bronze spire with nine rings.
  h += 3.2
  skirt(b, { at: f(0, h - 0.1, 0), turn, eave: [2.2 * K, 2.2 * K], top: [0.4 * K, 0.4 * K], rise: 1.15 * K, sweep: 0, sag: 0.2, thick: 0.05, tint: hue(smoke), wood: old, scale: 1.2 }, false)
  h += 1.1
  const metal = hue(0x5c6650)
  const o = { size: K }
  turned(b.solid, f(0, h, 0), turn, [[0.75, 0], [0.75, 0.5], [0.4, 0.6], [0.55, 0.95], [0.2, 1.1]], 8, metal, o)
  b.solid.tube([f(0, h, 0), f(0, h + 10.6, 0)], [0.13 * K, 0.05 * K], metal, 6)
  for (let i = 0; i < 9; i++) turned(b.solid, f(0, h + 1.9 + i * 0.62, 0), turn, [[0.72 - i * 0.035, 0], [0.76 - i * 0.035, 0.09], [0.72 - i * 0.035, 0.18], [0.1, 0.09]], fine ? 12 : 8, metal, o)
  for (let j = 0; j < 4; j++) {
    const own = frame([x, y, z], turn + (j * Math.PI) / 2)
    const g = (u, v) => own(u * K, v * K, 0)
    b.solid.face(g(0, h + 7.7), g(0.75, h + 8.1), g(0.55, h + 9.3), g(0, h + 9.5), metal)
  }
  turned(b.solid, f(0, h + 10.1, 0), turn, [[0, 0], [0.22, 0.2], [0.2, 0.42], [0, 0.72]], 8, metal, o)
  yield
}
const railing2 = (b, own, r, y) => {
  const c = hue(old, 1.05)
  for (const h of [0.45, 1]) beam(b.timber, own(-r, y + h, r), own(r, y + h, r), 0.14, 0.14, c)
  for (let u = -r; u <= r + 0.01; u += r / 6) beam(b.timber, own(u, y, r), own(u, y + 1.15, r), 0.16, 0.16, c)
}
