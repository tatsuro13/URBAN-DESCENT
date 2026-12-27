import { kyoto } from './courses/kyoto.js'
import { hue } from './kit.js'
import { rnd } from './utils.js'
import { beside, edge } from './kyoto-land.js'
import { crowd, frame, paperLantern, people, toro, turned } from './kyoto-pieces.js'
import { dyers, flight, glowing, headroom, niche, wayshrine } from './kyoto-plan.js'
import { maple, shrub } from './kyoto-plants.js'
import { beam, ridge, slope, smoke } from './kyoto-roof.js'
import { gatelet, wayside } from './kyoto-shrine.js'
import { clayWall } from './kyoto-temple.js'

const { route, point } = kyoto

// Four places that break up the long alley, each where the rider looks before a bend: a
// stair to a temple gate, a front covered with lanterns, dyed cloth over the lane, and a
// corner with a small shrine.

const white = 0xe4dcc8,
  granite = 0xd8d0c0,
  old = 0x4a3527

// Where the lane bends to the right, a stair between two parapets carries straight on, up
// to a small gate with red lanterns. Maples stand in the yard behind it.
export function* ascent(b, fine) {
  const { a, at, run, rise, steps, half } = flight
  const line = (t) => rise * Math.min(1, Math.max(0, t / run))
  const grey = hue(granite)
  for (let i = 0; i < steps; i++) {
    const [h0, h1] = [(rise * i) / steps, (rise * (i + 1)) / steps],
      [t0, t1] = [(run * i) / steps, (run * (i + 1)) / steps]
    const k = 0.82 + 0.2 * rnd(i, 1, 94)
    b.stone.face(at(-half, h0, t0), at(half, h0, t0), at(half, h1, t0), at(-half, h1, t0), hue(0xb9b1a2, k * 0.7), 0, 0, 2.6, 0.16)
    b.stone.face(at(-half, h1, t0), at(half, h1, t0), at(half, h1, t1), at(-half, h1, t1), hue(0xe2dacb, k), 0, 0, 2.6, 0.37)
  }
  const head = 8.4
  b.stone.face(at(-half, rise, run), at(half, rise, run), at(half, rise, 13), at(-half, rise, 13), grey, 0, 0, 2.6, 7)
  yield
  const out = half + 0.34
  for (const k of [-1, 1]) {
    const f = (u, h, t) => at(k * u, h, t)
    const wall = (kit, p, q, r, s, ...rest) => b[kit].face(...(k > 0 ? [p, q, r, s] : [q, p, s, r]), ...rest)
    const ts = [-0.05, run, head]
    for (let i = 1; i < ts.length; i++) {
      const [t0, t1] = [ts[i - 1], ts[i]]
      const [h0, h1] = [line(t0) + 0.42, line(t1) + 0.42]
      // Towards the steps, on top, and towards the outside down to the ground.
      wall('stone', f(half, h0 - 0.8, t0), f(half, h1 - 0.8, t1), f(half, h1, t1), f(half, h0, t0), hue(0xc6beae, 0.8), 0, 0, (t1 - t0) / 1.4, 0.6)
      wall('stone', f(half, h0, t0), f(half, h1, t1), f(out, h1, t1), f(out, h0, t0), grey, 0, 0, (t1 - t0) / 1.4, 0.3)
      wall('wall', f(out, -1.9, t1), f(out, -1.9, t0), f(out, h0, t0), f(out, h1, t1), [0.92, 0.92, 0.92], t1 / 2.6, 0, t0 / 2.6, (h1 + 1.9) / 2.6, [0.5, 0.5, 0.5])
    }
    wall('stone', f(half, -0.9, -0.05), f(out, -0.9, -0.05), f(out, 0.42, -0.05), f(half, 0.42, -0.05), hue(0xc6beae, 0.9), 0, 0, 0.3, 1)
    // The yard lies on a wall of its own, with a clay wall on top.
    const far = k < 0 ? 7.4 : 3.1
    wall('wall', f(out, -2.4, head - 0.7), f(far, -2.4, head - 0.7), f(far, rise, head - 0.5), f(out, rise, head - 0.5), [0.95, 0.95, 0.95], 0, 0, (far - out) / 2.6, (rise + 2.4) / 2.6, [0.5, 0.5, 0.5])
    b.earth.face(...(k > 0 ? [f(half, rise - 0.02, head - 0.6), f(far, rise - 0.02, head - 0.6), f(far, rise - 0.02, 16), f(half, rise - 0.02, 16)] : [f(far, rise - 0.02, head - 0.6), f(half, rise - 0.02, head - 0.6), f(half, rise - 0.02, 16), f(far, rise - 0.02, 16)]), hue(0xc4c0a0, 0.9), -0.6, 0.05, -0.6, 0.05)
    clayWall(b, f(1.75, rise, head - 0.3), f(far, rise, head - 0.3), 1.75, fine, white, 0.42)
  }
  yield

  // The gate: two posts in front, two behind, a tiled roof whose ridge lies across.
  const wood = hue(old),
    dark = wood.map((v) => v * 0.7)
  const front = head - 0.5,
    back = head + 1
  for (const k of [-1, 1]) {
    for (const [t, w] of [
      [front, 0.27],
      [back, 0.2],
    ]) {
      b.stone.block(at(k * 1.46, rise - 0.2, t), [w + 0.22, 0.32, w + 0.22], a, grey)
      b.timber.block(at(k * 1.46, rise, t), [w, 3.1, w], a, wood, 1.4, dark)
    }
    beam(b.timber, at(k * 1.46, rise + 2.5, front), at(k * 1.46, rise + 2.5, back), 0.14, 0.2, wood)
    // The leaves of the door stand open.
    b.timber.block(at(k * 1.27, rise + 0.08, front + 0.72), [0.07, 2.3, 1.2], a, hue(0x6b4c34), 0.9, hue(0x6b4c34, 0.6))
    // A small triangle of boards closes the gable.
    const g = [at(k * 2.05, rise + 3.06, front - 0.75), at(k * 2.05, rise + 3.06, back + 0.75), at(k * 2.05, rise + 4, (front + back) / 2)]
    b.timber.face(...(k > 0 ? [g[0], g[1]] : [g[1], g[0]]), g[2], g[2], hue(0x5a4131), 0, 0, 2.4, 0.6)
  }
  beam(b.timber, at(-2.1, rise + 2.62, front), at(2.1, rise + 2.62, front), 0.2, 0.3, wood)
  beam(b.timber, at(-2.25, rise + 3.02, front), at(2.25, rise + 3.02, front), 0.18, 0.18, wood)
  beam(b.timber, at(-2.25, rise + 3.02, back), at(2.25, rise + 3.02, back), 0.18, 0.18, wood)
  beam(b.timber, at(-1.4, rise + 0.06, front), at(1.4, rise + 0.06, front), 0.14, 0.12, wood)
  const top = (front + back) / 2,
    tone = hue(smoke, 0.95)
  const ends = (h, t) => [at(-2.4, h, t), at(2.4, h, t)]
  const [p0, p1] = ends(rise + 3.0, front - 1.15),
    [r1, r0] = ends(rise + 3.0, back + 1.15),
    [q0, q1] = ends(rise + 4.05, top)
  slope(b, p0, p1, q1, q0, { tint: tone, thick: 0.12, ends: fine, rafters: fine ? 0.34 : 0 }, fine)
  slope(b, r0, r1, q0, q1, { tint: tone, thick: 0.12 }, false)
  ridge(b, at(-2.42, rise + 4.02, top), at(2.42, rise + 4.02, top), 0.28, tone, fine)
  yield

  // Trees in the yard and in the garden beside the stair.
  for (const [u, h, t, size, kind, lean] of [
    [-3.9, rise, 11.4, 6, 'crimson', 0.5],
    [1.6, rise, 13.6, 6.6, 'orange', -0.4],
    [-0.9, rise, 15.4, 7.4, 'crimson', 0],
    [-4.6, -0.4, 3.4, 5.4, 'crimson', 1.1],
    [-5.4, 0.6, -5, 6, 'orange', 1.4],
  ]) {
    maple(b, at(u, h - 0.1, t), { seed: Math.round(u * 10 + t * 7 + 90), size, kind, lean: [Math.cos(a) * lean, Math.sin(a) * lean], tint: 1.02, dense: 2 }, fine)
    yield
  }
  for (const [i, [u, t, r]] of [
    [-2.4, 0.4, 0.5],
    [-2.9, 1.6, 0.62],
    [-2.5, 2.9, 0.48],
    [2.15, 1.5, 0.4],
  ].entries()) {
    const p = at(u, 0, t)
    const near = beside(2319 + t * 0.9, -1, 1.4)
    shrub(b, [p[0], near[1] - 0.05, p[2]], r, i + 60, fine, i === 1 ? 'red' : 'green', 0.95)
  }
  // The garden of the last house ends at a white wall, with buckets against fire before it.
  const foot = (u, t) => {
    const p = at(u, 0, t)
    p[1] = beside(2318.6 + t * 0.92, -1, 1)[1]
    return p
  }
  clayWall(b, foot(-1.78, -11), foot(-1.78, -0.1), 2.05, fine, white, 0.4)
  buckets(b, foot(-1.4, -2.6), a + Math.PI / 2, fine)
  yield
  toro(b, beside(2321.8, -1, 1.25), route(2321.8).a, 1.3, fine)
  people(b, at(0.55, rise * (6 / steps), (run * 5.5) / steps), a - 0.12, 9, 1, { high: 1.64 })
  people(b, at(-0.72, rise, run + 0.6), a + 0.2, 3, 2, { high: 1.66 })
  people(b, foot(-0.95, -6.8), a + 0.7, 5, 2, { high: 1.66 })
  yield
}
// Wooden buckets, piled up under a little roof.
function buckets(b, at, turn, fine) {
  const f = frame(at, turn)
  const oak = hue(0x8e6b46),
    hoop = hue(0xc2a25c),
    wood = hue(old)
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 3 - row; i++) {
      const p = f((i - (2 - row) / 2) * 0.43, 0.34 * row, 0)
      const c = oak.map((v) => v * (0.8 + 0.35 * rnd(row, i, 90)))
      turned(b.timber, p, 0, [[0.16, 0], [0.2, 0.34], [0.175, 0.34], [0.16, 0.27], [0, 0.27]], fine ? 10 : 6, c, { flat: false })
      if (fine) for (const h of [0.07, 0.25]) turned(b.cane, p, 0, [[0.166 + h * 0.11, h], [0.176 + h * 0.11, h + 0.015], [0.17 + h * 0.11, h + 0.035]], 10, hoop, { flat: false })
    }
  for (const i of [-0.76, 0.76]) b.timber.block(f(i, -0.1, 0), [0.08, 1.45, 0.08], turn, wood)
  for (const l of [-1, 1]) {
    const e = [f(-0.92, 1.24, l * 0.36), f(0.92, 1.24, l * 0.36), f(0.92, 1.54, 0), f(-0.92, 1.54, 0)]
    b.timber.face(...(l < 0 ? e : [e[1], e[0], e[3], e[2]]), wood, 0, 0, 2, 0.5)
  }
}
// Rows of lanterns before an upper floor, where the alley bends and the rider looks
// straight at them.
export function* lanternWall(b, fine) {
  const [from, to] = glowing
  const wood = hue(0x3a281e)
  const rows = [3.46, 4.06, 4.66]
  const n = 18
  const at = (s, h, d = 0.12) => edge(s, 1, d, h)
  for (let i = 0; i < n; i++) {
    const s = from + ((to - from) * (i + 0.5)) / n
    for (const [j, h] of rows.entries()) paperLantern(b, at(s, h), 0.155, 0.4, (i + j) % 4 === 0, fine, { cord: 0.05 })
    if (i % 4 === 3) yield
  }
  // They hang in a frame of dark timber.
  const m = 7
  const post = (i) => from + ((to - from) * i) / m
  for (let i = 0; i <= m; i++) beam(b.timber, at(post(i), 3.05, 0.3), at(post(i), 5.05, 0.3), 0.08, 0.08, wood)
  for (const h of [3.16, 3.76, 4.36, 4.96]) for (let i = 0; i < m; i++) beam(b.timber, at(post(i), h, 0.26), at(post(i + 1), h, 0.26), 0.05, 0.06, wood)
}
// Long lengths of freshly dyed cloth hang to dry over the alley, from pale to deep.
const dyes = [
  [0xd8cdb4, 0x9fb0c8],
  [0x8ea6c6, 0xd8cdb4],
  [0x4f6ea6, 0x7f98c0],
  [0x2a3f7c, 0x4f6ea6],
  [0x1b2a5c, 0x8c2c26],
  [0x9c2f26, 0xc25a34],
  [0xc0682e, 0xd9a648],
  [0xd8b05c, 0xe2d5b8],
]
export function* cloths(b, fine) {
  const [from, to] = dyers
  for (const [i, pair] of dyes.entries()) {
    const s = from + ((to - from) * (i + 0.5)) / dyes.length
    const { y, w } = route(s)
    const wide = w + 0.27
    const high = 5.25 + 0.2 * rnd(i, 1, 91)
    const room = headroom(s) - y + 0.55
    const n = 5
    b.cane.tube([point(s, -wide - 0.05, high), point(s, wide + 0.05, high)], 0.028, hue(0xd8c78c), fine ? 6 : 3, 1, 3)
    for (let j = 0; j < n; j++) {
      const r = (m) => rnd(i * 7 + j, m, 92)
      const [u0, u1] = [((j + 0.03) / n) * 2 - 1, ((j + 0.97) / n) * 2 - 1]
      const low = Math.max(room, 3.35 + 0.5 * r(1))
      const c = hue(pair[j % 2 ? 1 : 0], 0.86 + 0.2 * r(2))
      // They billow a little in the draught that comes up the alley.
      const f = (u, t) => point(s + 0.22 * Math.sin(t * 2.4 + r(3) * 6) * t, u * wide, high + (low - high) * t)
      const ts = fine ? [0, 0.3, 0.65, 1] : [0, 1]
      b.cloth.sheet(ts.map((t) => [f(u0, t), f(u1, t)]), (m) => [c.map((v) => v * (1 - 0.12 * ts[m])), 0, ts[m]], true)
    }
    yield
  }
}
// In the last bend the houses leave a corner free. A red shrine with candles looks up the
// alley, before a white garden wall with maples behind it.
export function* shrineCorner(b, fine) {
  const [from, to] = niche
  const { a } = route(2390)
  yield* wayside(b, wayshrine.s, 1, fine, wayshrine)
  gatelet(b, wayshrine.at(0, -0.05, 2.7), wayshrine.turn, 2.75, hue(0xdf4316), fine)
  const corner = beside(to - 1.1, 1, 8)
  clayWall(b, beside(to - 1.1, 1, 0.5), corner, 2.15, fine, white)
  for (let s = from; s < to - 1.2; s += 5.8) clayWall(b, beside(s, 1, 8), beside(Math.min(to - 1.1, s + 5.8), 1, 8), 2, fine, white)
  yield
  toro(b, beside(to - 4.2, 1, 6.6), a, 1.45, fine)
  toro(b, beside(from + 3.5, 1, 6.6), a, 1.3, fine)
  for (const [i, [s, n, r]] of [
    [from + 1.2, 6.7, 0.6],
    [from + 5.6, 6.9, 0.7],
    [from + 7.4, 6.7, 0.5],
    [from + 12.6, 7, 0.62],
  ].entries())
    shrub(b, beside(s, 1, n), r, i + 70, fine, i % 3 === 1 ? 'red' : 'green', 0.95)
  yield
  crowd(b, from + 2, from + 5, 1, 2.6, fine, { gap: 1.5 })
  people(b, wayshrine.at(-1.05, 0, 3.6), a + 0.1, 7, 1, { high: 1.6 })
}
