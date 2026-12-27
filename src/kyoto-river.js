import * as T from 'three/webgpu'
import { attribute, cameraPosition, exp, float, fract, length, max, min, mix, mrt, normalize, positionWorld, sin, smoothstep, texture, varying, vec2, vec3, vec4 } from 'three/tsl'
import { kyoto } from './courses/kyoto.js'
import { hue, up } from './kit.js'
import { rnd } from './utils.js'
import { air } from './kyoto-air.js'
import { brook, brookLevel, edge, riverLevel, shore, steps, surface } from './kyoto-land.js'
import { crowd, frame, noren, paperLantern, railing, seated, turned } from './kyoto-pieces.js'
import { decks, lamps } from './kyoto-plan.js'
import { parasol } from './kyoto-town.js'
import { beam } from './kyoto-roof.js'

const { route, point, gapAt, gates, finishLine } = kyoto

// The blue hour by the water: dining decks above a shallow stream, the river with
// floating lanterns, and the gate at the end.

const old = 0x5d432f
const level = (p, y) => [p[0], y, p[2]]

// ------------------------------------------------------------------- water

// The street on the left bank covers the stream before it comes into the open.
const quay = [2652, 2659.5]
// The sheet of water reaches under the bank, which cuts it.
const [bankLeft, bankRight] = [brook.side - brook.half - 2.8, brook.side + brook.half + 0.05]
export function* waterside(b, start, fine) {
  if (quay[0] < start || quay[0] >= start + 40) return
  const [s0, s1] = quay
  const far = 24
  const y = brookLevel(s1)
  const at = (s, x, h = 0) => point(s, x, h)
  // Its pavement goes on where that of the square ends, and slips a little under the lane.
  const lines = [s0, s0 + 1.5, s0 + 3, s0 + 4.5, s0 + 6, s1 - 0.2]
  const across = (s) => Array.from({ length: 13 }, (_, j) => (j ? -route(s).w - ((far - route(s).w) * j) / 12 : 0.08 - route(s).w))
  b.paving.sheet(
    lines.map((s) => across(s).map((x, j) => at(s, x, j ? 0.006 : -0.012))),
    (m, j) => [hue(0xf0ebe0, 0.92 - 0.01 * j), across(lines[m])[j] / 2.3, lines[m] / 2.3],
    true,
  )
  // Below it stands a wall of stones with two arches for the water.
  const top = route(s1).y
  const wall = (x, h, d = 0) => level(point(s1 + d, x), h)
  const near = -route(s1).w - 0.1
  b.wall.face(wall(-far, y - 0.8), wall(near, y - 0.8), wall(near, top), wall(-far, top), [1, 1, 1], -far / 2.6, 0, near / 2.6, (top - y + 0.8) / 2.6, [0.5, 0.5, 0.5])
  for (const x of [-10.5, -5.6]) {
    const arch = (u) => wall(x + 1.3 * Math.cos(u), y - 0.1 + 1.35 * Math.sin(u), 0.03)
    for (let i = 0; i < 8; i++) b.solid.face(wall(x, y - 0.1, 0.03), arch((i * Math.PI) / 8), arch(((i + 1) * Math.PI) / 8), wall(x, y - 0.1, 0.03), [0.006, 0.006, 0.008])
  }
  yield
  // A row of cut stones along its edge and a railing on them.
  const { a } = route(s1)
  for (let x = near - 0.7, i = 0; x > -far; i++) {
    const long = 1.05 + 0.6 * rnd(i, 1, 55)
    b.stone.block(at(s1 - 0.2, x - long / 2 + 0.6, -0.25), [long - 0.02, 0.38 + 0.03 * rnd(i, 2, 55), 0.42], a, hue(0xcfc7b7, 0.8 + 0.25 * rnd(i, 3, 55)))
    x -= long
  }
  const c = hue(0x5b3f2c)
  const ends = [-far, near - 0.35]
  const every = (ends[1] - ends[0]) / (fine ? 12 : 6)
  for (let x = ends[0]; x < ends[1] + 0.01; x += every) {
    b.timber.block(at(s1 - 0.2, x), [0.115, 0.98, 0.115], a, c, 1.2, c.map((v) => v * 0.7))
    if (fine) turned(b.solid, at(s1 - 0.2, x, 0.98), a, [[0.062, 0], [0.072, 0.02], [0.05, 0.05], [0.066, 0.1], [0.045, 0.15], [0, 0.19]], 7, hue(0x6c5b34), { flat: false })
  }
  b.timber.tube([at(s1 - 0.2, ends[0], 0.86), at(s1 - 0.2, ends[1], 0.86)], 0.05, c.map((v) => v * 1.12), fine ? 7 : 4, 0.3, far / 1.2)
  for (const [h, high] of [[0.58, 0.075], [0.3, 0.1]]) beam(b.timber, at(s1 - 0.2, ends[0], h), at(s1 - 0.2, ends[1], h), 0.05, high, c)
  yield
}

// The stream runs over low weirs, flat and dark between them. Every weir is a row of
// boulders that is never quite straight. The water slips through between them and carries
// its foam a long way down.
const bow = (s, x) => 0.8 * Math.sin(x * 0.47 + s) + 0.4 * Math.sin(x * 1.3 + s * 2.1)
export function* shallows(b, start, fine) {
  const from = Math.max(quay[1] - 0.5, start),
    to = Math.min(brook.to, start + 40)
  if (to <= from) return
  const cuts = [from, ...steps.filter((s) => s > from && s < to), to]
  const parts = fine ? 16 : 3
  const xs = Array.from({ length: parts + 1 }, (_, j) => bankLeft + ((bankRight - bankLeft) * j) / parts)
  for (let i = 1; i < cuts.length; i++) {
    const s = cuts[i - 1],
      t = cuts[i]
    const y = brookLevel((s + t) / 2)
    const over = brookLevel(s - 0.5) - y,
      weir = over > 0.05 && s > quay[1],
      next = y - brookLevel(t + 0.5) > 0.05
    // Foam drifts away from the weir in tongues, and shows again before the next one.
    const tongue = (j) => rnd(j, Math.round(s), 57)
    const rows = weir ? [[s + 0.55, s, (v) => 0.76 + 0.2 * v], [s + 1.6, s, (v) => 0.6 + 0.26 * v], [s + 3.6, s, (v) => 0.42 + 0.34 * v], [s + 7, s, (v) => 0.26 + 0.42 * v * v], [s + 11, s, (v) => 0.12 + 0.36 * v ** 3]].filter(([q]) => q < t - (next ? 2.6 : 0.5)) : [[s, 0, () => 0.12]]
    if (next) rows.push([t - 1.8, t, (v) => 0.2 + 0.34 * v], [t, t, (v) => 0.44 + 0.36 * v])
    else rows.push([t, 0, () => 0.12])
    b.water.sheet(
      rows.map(([q, bent]) => xs.map((x) => level(point(q + (bent ? bow(bent, x) : 0), x), y))),
      (m, j) => [[rows[m][2](tongue(j)), 0, 0], 0, 0],
    )
    if (!weir) continue
    b.water.sheet(
      [[0, over], [0.2, over - 0.12], [0.42, over * 0.45], [0.55, -0.02]].map(([d, h]) => xs.map((x) => level(point(s + bow(s, x) + d, x), y + h))),
      (m, j) => [[Math.min(1, [0.5, 0.75, 1, 1][m] + 0.4 * tongue(j)) * (j > 1 ? 1 : 0.3), 0, 0], 0, 0],
    )
    for (let x = bankLeft + 1.9, j = 0; x < bankRight - 0.3; j++) {
      const q = (n) => rnd(j * 5 + n, Math.round(s), 56)
      const size = j < 3 ? 0.85 - 0.16 * j : 0.2 + 0.4 * q(1) ** 1.4
      if (j < 3 || (q(2) < 0.82 && (fine || j % 3 === 0))) {
        const p = level(point(s + bow(s, x) + 0.05 - 0.35 * q(3), x), y + over - size * 0.12)
        b.stone.rock(...p, [size * 1.15, size * (0.62 + 0.3 * q(4)), size], q(5) * 6, j + 3, hue(0x9a9788, 0.42 + 0.34 * q(6)), false)
      }
      x += size * 1.2 + 0.2 + 1.3 * q(4) ** 2
    }
    if (fine) yield
  }
  // Stones where the first pool laps at the grass of the left bank.
  if (fine)
    for (let s = Math.max(start, bank[0]), i = Math.round(s); s < Math.min(start + 40, bank[1]); i++) {
      const r = (n) => rnd(i, n, 54)
      const size = 0.2 + 0.46 * r(1) ** 1.8
      const p = surface(s, -1, brim(s) + 0.7 * (r(2) - 0.6))
      b.stone.rock(p[0], p[1] + size * 0.1, p[2], [size * 1.2, size * (0.6 + 0.3 * r(3)), size], r(4) * 6, i, hue(0x9a9788, 0.45 + 0.35 * r(5)), false)
      s += 0.5 + size * 1.4 + r(6)
    }
}
// How far from the lane the water of the first pools ends on the left, and pampas grass
// along that line.
const bank = [2660.4, 2702]
function brim(s) {
  let n = 9
  while (n < 22 && surface(s, -1, n)[1] < brookLevel(s) + 0.02) n += 0.2
  return n
}
export function reeds(tufts, start) {
  for (let i = 0; i < 130; i++) {
    const r = (n) => rnd(i, n, 53)
    const s = bank[0] + ((bank[1] - bank[0]) * (i + r(1))) / 130
    // They stand in groups.
    if (s < start || s >= start + 40 || r(2) > 0.55 + 0.6 * Math.sin(s * 0.9 + 1.4)) continue
    const p = surface(s, -1, brim(s) + 2.1 * r(3) ** 1.6 - 0.1)
    tufts.susuki.add(p, 0.95 + 0.75 * r(4), hue(0xb0a06a, 0.55 + 0.4 * r(5)), r(6) * 6.28)
  }
}

// ------------------------------------------------------------------- decks

const tier = 6.6
const wide = 4.7
// Nobody stands right behind a lantern of the railing.
const hung = Array.from({ length: 88 }, (_, i) => [decks[0] + 1.2 + 3.3 * i, 0.34])
export function* deckSlice(b, start, fine) {
  const from = Math.max(decks[0], start),
    to = Math.min(decks[1], start + 40)
  if (to <= from) return
  const c = hue(old),
    d = hue(old, 0.5)
  // Runs of boards between the gaps.
  const cuts = [from]
  for (const e of [2772, 2786, 2844, 2858]) if (e > from && e < to) cuts.push(e)
  cuts.push(to)
  for (let i = 1; i < cuts.length; i++) {
    const s0 = cuts[i - 1],
      s1 = cuts[i]
    if (gapAt(s0 + 0.01)) continue
    const step = fine ? 0.5 : 4
    const us = fine ? [-1, -0.55, 0, 0.55, 1] : [-1, 1]
    const rows = []
    for (let s = s0 + 0.001; s < s1; s += step) rows.push(s)
    rows.push(s1 - 0.001)
    b.timber.sheet(
      rows.map((s) => us.map((u) => point(s, u * (route(s).w + 0.02)))),
      (m, j) => [hue(0x8d6b4d, (0.82 + 0.32 * rnd(Math.floor(rows[m] / 0.24), 5, 74)) * (1.05 - 0.25 * Math.abs(us[j]) ** 3)), rows[m] / 0.9, (us[j] * route(rows[m]).w) / 1.9],
    )
    // The cut end above every gap.
    for (const [s, k] of [
      [s0 + 0.001, -1],
      [s1 - 0.001, 1],
    ]) {
      if (!gapAt(s + k * 0.01) && s1 < decks[1] - 0.1) continue
      const w = route(s).w
      const e = k > 0 ? [w, -w] : [-w, w]
      b.timber.face(point(s, e[0], -0.42), point(s, e[1], -0.42), point(s, e[1]), point(s, e[0]), hue(old, 0.8), 0, 0, 3, 0.3)
    }
    if (fine)
      for (let s = Math.ceil(s0 / 0.24) * 0.24; s < s1 - 0.02; s += 0.24) {
        const { w } = route(s)
        b.solid.face(point(s, -w, 0.004), point(s, w, 0.004), point(s + 0.018, w, 0.004), point(s + 0.018, -w, 0.004), hue(0x0f0a08))
      }
    yield
    for (const k of [-1, 1]) railing(b, s0, s1, k, fine, { high: 0.78, tint: 0x4e3626, every: 1.65, thick: 0.85 })
  }
  // Level platforms with low tables on both sides, one step lower after the other.
  for (let i = Math.floor((from - decks[0]) / tier + 0.001); ; i++) {
    const s = decks[0] + i * tier
    if (s >= to - 0.01) break
    if (s < from - 0.01) continue
    const t = Math.min(decks[1], s + tier)
    const mid = (s + t) / 2
    const hole = gapAt(mid) || gapAt(s) || gapAt(t)
    const y = route(mid).y - 0.12
    const water = brookLevel(mid)
    for (const k of [-1, 1]) {
      const r = (n) => rnd(i, k * 3 + n, 75)
      if (mid > 2905 && r(1) > 0.75) continue
      const w = k > 0 ? 4.1 : wide
      const n0 = 0.14
      const q = [edge(s, k, n0), edge(s, k, w), edge(t, k, w), edge(t, k, n0)].map((p) => level(p, y))
      const tone = hue(0x7d5e43, 0.8 + 0.3 * r(2))
      b.timber.face(...(k > 0 ? q : [q[1], q[0], q[3], q[2]]), tone, 0, 0, w / 0.9, tier / 1.9)
      const front = k > 0 ? [q[2], q[1]] : [q[1], q[2]]
      b.timber.face(up(front[0], -0.36), up(front[1], -0.36), front[1], front[0], tone.map((v) => v * 0.6), 0, 0, tier / 0.9, 0.2)
      b.timber.face(up(q[3], -0.36), up(q[2], -0.36), q[2], q[3], tone.map((v) => v * 0.5), 0, 0, 5, 0.2)
      // Posts in the water.
      for (const n of [0.4, w - 0.3])
        for (const l of fine ? [0.15, 0.85] : [0.5]) {
          const p = edge(s + tier * l, k, n)
          b.timber.tube([level(p, Math.min(water - 0.9, y - 1.4)), level(p, y - 0.1)], 0.1, [d, c], fine ? 7 : 4, 0.6, 1.2)
        }
      const { a } = route(mid)
      railing(b, s + 0.05, t - 0.05, k, fine, { n: w - 0.14, high: 0.56, tint: 0x4e3626, every: 1.65, thick: 0.72, base: () => y })
      // Lanterns along its outer rim, on a line between two poles.
      for (const l of [0.02, 0.98]) {
        const p = level(edge(s + tier * l, k, w - 0.12), y)
        b.cane.tube([p, up(p, 2.15)], 0.028, hue(0xcdbb80), fine ? 5 : 3, 1, 2.6)
      }
      const line = (l) => up(level(edge(s + tier * l, k, w - 0.12), y), 2.06 - 0.16 * Math.sin(l * Math.PI))
      if (fine) b.solid.tube([0.02, 0.3, 0.7, 0.98].map(line), 0.008, [0.02, 0.016, 0.012], 3)
      for (let j = 0; j < (fine ? 5 : 3); j++) paperLantern(b, up(line((j + 0.5) / (fine ? 5 : 3)), -0.2), 0.1, 0.27, (j + i) % 3 === 0 ? 1 : 0, fine, { cord: 0.05 })
      if (hole) {
        // Nobody sits beside the gaps, but some have come to watch.
        if (r(3) > 0.3) crowd(b, s + 0.4, t - 1.8, k, 1.1 + 1.2 * r(4), fine, { gap: 1.8, base: () => y, tint: 0.95 })
        continue
      }
      // Every now and then a red parasol, or people who came to the railing to cheer.
      if (r(5) < 0.3) parasol(b, up(level(edge(mid, k, w * 0.52), y), 0), a, fine, 2.35, r(6) < 0.6 ? 0xc2271c : 0xe6dcc6)
      else if (r(5) > 0.7) crowd(b, s + 0.4, t - 1.8, k, 0.4, fine, { gap: 2.2, base: () => y, tint: 0.95, but: hung })
      // A low table, guests on cushions around it, a lamp between the dishes.
      for (const l of [0.27, 0.73]) {
        const p = level(edge(s + tier * l, k, w * 0.52), y)
        const f = frame(p, a)
        b.solid.block(f(0, 0.27, 0), [0.95, 0.05, 1.5], a, hue(0x2a0d0a))
        if (fine) {
          for (const [x, z] of [
            [-0.4, -0.66],
            [0.4, -0.66],
            [-0.4, 0.66],
            [0.4, 0.66],
          ])
            b.solid.block(f(x, 0, z), [0.05, 0.28, 0.05], a, hue(0x180806))
          for (let j = 0; j < 7; j++) {
            const x = -0.33 + 0.66 * rnd(i, j, 76),
              z = -0.6 + 0.2 * j
            const dish = [0xe8e2d2, 0x7a2018, 0x2b3a55, 0xc7a04a][(rnd(i, j, 77) * 4) | 0]
            turned(b.solid, f(x, 0.32, z), 0, [[0.03, 0], [0.07, 0.035], [0.05, 0.03], [0, 0.028]], 7, hue(dish), { flat: false })
          }
        }
        b.lantern.block(f(0.05, 0.33, 0.1), [0.1, 0.16, 0.1], a, [1, 0.72, 0.36])
        // They sit where they can see the lane: behind the table and at its two ends.
        for (const [j, [out, z, turn]] of [
          [0.98, -0.37, 1.2],
          [0.98, 0.39, 1.32],
          [0.16, 1.3, 0.5],
          [0.42, -1.2, 1.45],
        ].entries()) {
          const q = (n) => rnd(i * 8 + j + (l > 0.5 ? 4 : 0), k * 3 + n, 79)
          if (q(1) < 0.2) continue
          const at = f(k * out, 0, z)
          const heading = a + k * (turn + 0.3 * (q(2) - 0.5))
          b.cloth.block(frame(at, heading)(0, 0, -0.16), [0.56, 0.05, 0.6], heading, hue([0x8c2a22, 0x2f4468, 0x6f6a34][(q(3) * 3) | 0]))
          if (fine || j % 2) seated(b, up(at, 0.05), heading, (q(4) * 7) | 0, { high: 1.6 + 0.12 * q(5), tint: 0.95 })
        }
      }
    }
    yield
  }
  // Beams and posts right under the lane.
  for (let s = Math.ceil(from / 3.3) * 3.3; s < to; s += 3.3) {
    if (gapAt(s) || gapAt(s + 0.4) || gapAt(s - 0.4)) continue
    const w = route(s).w
    const y = route(s).y
    beam(b.timber, point(s, -w - 0.3, -0.22), point(s, w + 0.3, -0.22), 0.2, 0.24, c)
    for (const k of [-1, 1]) {
      const p = point(s, k * (w - 0.2))
      const low = Math.min(brookLevel(s) - 0.9, y - 1)
      b.timber.tube([level(p, low), level(p, y - 0.2)], 0.12, [d, c], fine ? 7 : 4, 0.6, 2)
    }
    if (fine) {
      const p = (k, h) => level(point(s, k * (w - 0.2)), h)
      const low = brookLevel(s) + 0.3
      if (y - low > 1.6) beam(b.timber, p(-1, low + 0.4), p(1, y - 0.7), 0.07, 0.14, d)
    }
  }
}

// ------------------------------------------------------------ across the river

// The arched bridge on the left: three bows of timber between stone abutments, with
// lanterns on its railing. It comes into view above the last deck.
const span = (() => {
  const from = [47, -2689],
    to = [29, -2747]
  const dx = to[0] - from[0],
    dz = to[1] - from[1]
  const l = Math.hypot(dx, dz)
  const turn = Math.atan2(dx, -dz)
  const spans = 3
  const f = frame([from[0], riverLevel, from[1]], turn)
  const top = (t) => 3.7 + 2.9 * Math.sin(t * Math.PI) + 0.5 * Math.abs(Math.sin(t * Math.PI * spans))
  const posts = []
  for (let j = 0; j <= 12; j++) for (const x of [-2.6, 2.6]) posts.push({ x, t: j / 12, red: j % 3 === 1 ? 1 : 0, at: f(x, top(j / 12) + 1.9, (j / 12) * l) })
  return { l, turn, spans, f, top, posts }
})()
export function* archBridge(b, fine) {
  const { l, turn, spans, f, top, posts } = span
  const c = hue(0x6d4a33),
    red = hue(0xa8321c)
  const n = fine ? 36 : 15
  for (let i = 0; i < n; i++) {
    const [p, q] = [i / n, (i + 1) / n]
    b.timber.face(f(-2.6, top(p), p * l), f(2.6, top(p), p * l), f(2.6, top(q), q * l), f(-2.6, top(q), q * l), hue(0x8f6c4c))
    for (const x of [-2.6, 2.6]) {
      beam(b.timber, f(x, top(p) - 0.35, p * l), f(x, top(q) - 0.35, q * l), 0.36, 0.72, c)
      for (const h of [0.45, 1.05]) beam(b.lacquer, f(x, top(p) + h, p * l), f(x, top(q) + h, q * l), 0.12, 0.14, red)
      if (i % 2 === 0) b.lacquer.block(f(x, top(p), p * l), [0.16, 1.2, 0.16], turn, red)
    }
    if (i % 12 === 0) yield
  }
  for (let j = 1; j < spans; j++)
    for (const x of [-2, 0, 2]) {
      const t = (j / spans) * l
      b.timber.tube([f(x, -2, t), f(x, top(j / spans) - 0.5, t)], 0.34, [hue(old, 0.4), c], fine ? 8 : 5, 1, 3)
      beam(b.timber, f(-2.8, 1.6, t), f(2.8, 1.6, t), 0.24, 0.4, c)
    }
  for (const [t, d] of [
    [0, -2.6],
    [1, 2.6],
  ])
    b.wall.block(f(0, -1, t * l + d), [6.6, 1 + top(t) - 0.05, 5.4], turn, [1, 1, 1], 2.6, [0.5, 0.5, 0.5])
  for (const { x, t, red: tint, at } of posts) {
    b.timber.block(f(x, top(t), t * l), [0.13, 1.6, 0.13], turn, c)
    paperLantern(b, at, 0.26, 0.6, tint, fine, { cord: 0 })
  }
  yield
}

// Lanterns set afloat on the river, drifting down below the jump, from far above the
// landing to the first weir.
function adrift(seed) {
  const t = fract(seed.x.add(air.clock.mul(0.0052)))
  return [mix(float(178), float(8), t), mix(float(-2744), float(-2715), smoothstep(0, 1, t)).add(seed.y.sub(0.5).mul(26))]
}
// The river falls a little on its way, and what floats on it falls with it.
const knots = [0, 10, 20, 40, 60, 80, 100, 120, 150, 200].map((x) => [x, shore(x, -2728).level])
function levelAt(x) {
  let y = float(knots[0][1]),
    slope = 0
  for (let i = 1; i < knots.length; i++) {
    const [x0, y0] = knots[i - 1],
      [x1, y1] = knots[i]
    const next = (y1 - y0) / (x1 - x0)
    y = y.add(max(x.sub(x0), 0).mul(next - slope))
    slope = next
  }
  return y
}
export function floating(stage, grain) {
  const count = 74
  const seeds = []
  for (let i = 0; i < count; i++) seeds.push(rnd(i, 1, 78), rnd(i, 2, 78), rnd(i, 3, 78), rnd(i, 4, 78) > 0.7 ? 1 : 0)
  // A little box of paper on a raft.
  const pos = [],
    norm = [],
    index = []
  const quad = (a, b, c, d, n) => {
    const i = pos.length / 3
    pos.push(...a, ...b, ...c, ...d)
    for (let j = 0; j < 4; j++) norm.push(...n)
    index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const p = (x, h) => [x * c - s, h, x * s + c]
    quad(p(-1, 0), p(1, 0), p(1, 1), p(-1, 1), [-s, 0, c])
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  g.setIndex(index)
  g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 4))
  g.instanceCount = count
  const material = new T.MeshBasicNodeMaterial({ name: 'afloat', side: T.DoubleSide })
  const seed = attribute('seed', 'vec4'),
    corner = attribute('position', 'vec3')
  const [x, z] = adrift(seed)
  const bob = sin(air.clock.mul(1.3).add(seed.z.mul(40))).mul(0.03)
  const size = seed.z.mul(0.07).add(0.2)
  material.positionNode = vec3(x, levelAt(x).add(bob).add(0.03), z).add(corner.mul(vec3(size, size.mul(2.1), size)))
  const h = varying(corner.y)
  const tone = mix(vec3(1.5, 0.86, 0.36), vec3(1.5, 0.34, 0.12), varying(seed.w))
  const shine = smoothstep(1.15, 0.15, h).mul(0.75).add(0.35)
  const eye = normalize(positionWorld.sub(cameraPosition)).y.abs()
  material.colorNode = vec4(tone.mul(shine).mul(eye.mul(0.2).add(0.9)), 1)
  material.mrtNode = mrt({ mask: vec4(0.55, 0, 0, 1) })
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  stage.add(mesh)
  return [mesh, ...streaks(stage, grain, seeds)]
}
// Every light draws a long broken streak over the water, towards whoever looks at it.
function streaks(stage, grain, seeds) {
  // Lanterns on the bank, on the last deck and on the bridge do not move.
  const fixed = [
    ...lamps.filter(({ kind, s }) => (kind === 'garden' && s < 3015.5 && s > 3000) || (kind === 'deck' && s > 2944) || (kind === 'none' && s > 2990 && s < 3016)).map(({ at, red }) => ({ at, red })),
    ...span.posts,
  ]
  return [false, true].map((moving) => {
    const count = moving ? seeds.length / 4 : fixed.length
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(moving ? seeds : fixed.flatMap(({ at, red }) => [...at, red])), 4))
    g.instanceCount = count
    const seed = attribute('seed', 'vec4'),
      corner = attribute('position', 'vec3')
    const [x, z] = moving ? adrift(seed) : [seed.x, seed.z]
    const high = moving ? float(0.42) : seed.y.sub(riverLevel)
    const way = cameraPosition.xz.sub(vec2(x, z))
    const far = length(way),
      dir = way.div(far)
    // Between which distances from the light the waves can mirror it to the eye.
    const flat = cameraPosition.y.sub(riverLevel).add(high).div(far)
    const near = high.div(flat.add(0.26)),
      end = min(high.div(max(flat.sub(0.24), 0.02)), min(far.mul(0.72), high.mul(1.4).add(8)))
    const along = mix(near, end, corner.y),
      wide = far.mul(0.011).add(0.34).add(along.mul(0.03)).min(1.3)
    const material = new T.MeshBasicNodeMaterial({ name: 'streaks', forceSinglePass: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })
    const px = x.add(dir.x.mul(along)).sub(dir.y.mul(corner.x).mul(wide)),
      pz = z.add(dir.y.mul(along)).add(dir.x.mul(corner.x).mul(wide))
    material.positionNode = vec3(px, levelAt(px).add(smoothstep(60, 10, px).mul(0.15)).add(0.06), pz)
    const q = varying(corner.xy)
    // The waves bend it to and fro and tear it into short dashes.
    const l = varying(along),
      own = varying(fract(seed.x.mul(0.37).add(seed.z.mul(0.73))))
    const bent = texture(grain, vec2(own, l.div(4.6).add(air.clock.mul(0.06)))).r.sub(0.5).mul(1.5).add(texture(grain, vec2(own.add(0.4), l.div(1.7).sub(air.clock.mul(0.11)))).r.sub(0.5).mul(0.7))
    const u = q.x.add(bent)
    const dash = smoothstep(0.3, 0.62, texture(grain, vec2(own.add(q.x.mul(0.06)), l.div(2.1).add(air.clock.mul(0.13)))).b)
    const body = exp(u.mul(u).mul(-9)).mul(dash).mul(smoothstep(0, 0.1, q.y)).mul(q.y.oneMinus().max(0).pow(0.8)).mul(smoothstep(1, 0.8, q.x.abs()))
    const tone = mix(vec3(1, 0.55, 0.2), vec3(1, 0.24, 0.08), varying(seed.w))
    const power = varying(smoothstep(190, 130, far).mul(smoothstep(1.5, 5, far)))
    const light = body.mul(power).mul(air.lamps).toVar()
    material.colorNode = vec4(tone.mul(light).mul(1.05), 1)
    material.mrtNode = mrt({ mask: vec4(light.mul(0.16), 0, 0, 1) })
    const mesh = new T.Mesh(g, material)
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    stage.add(mesh)
    return mesh
  })
}

// ------------------------------------------------------------------ finish

// A festive gate: timber, three rows of lanterns and the last cloth.
export function* finishGate(b, fine) {
  const s = finishLine
  const { a, w } = route(s)
  const f = frame(point(s), a)
  const c = hue(0x4a3424)
  const x = w + 0.16
  for (const k of [-1, 1]) {
    for (const l of [-0.9, 0.9]) {
      b.timber.tube([f(k * x, -0.4, l), f(k * x, 5.5, l)], [0.17, 0.15], c, fine ? 10 : 5, 1, 3)
      if (fine) turned(b.stone, f(k * x, -0.2, l), a, [[0.36, 0], [0.32, 0.32], [0.2, 0.4]], 8, hue(0xcac2b2))
    }
    for (const h of [1.5, 3.4, 5.2]) beam(b.timber, f(k * x, h, -0.95), f(k * x, h, 0.95), 0.12, 0.16, c)
    // Outriggers with more lanterns.
    b.timber.tube([f(k * (x + 3), -0.5, 0), f(k * (x + 3), 4.2, 0)], [0.13, 0.11], c, fine ? 8 : 4, 1, 2.4)
    beam(b.timber, f(k * x, 4, 0), f(k * (x + 3.4), 4, 0), 0.12, 0.16, c)
    beam(b.timber, f(k * x, 2.7, 0), f(k * (x + 3.4), 2.7, 0), 0.1, 0.13, c)
    for (let i = 0; i < 5; i++)
      for (const h of [3.55, 2.25]) paperLantern(b, f(k * (x + 0.55 + i * 0.62), h, 0), 0.2, 0.52, (i + (h > 3 ? 1 : 0)) % 2, fine, { cord: 0.12 })
  }
  yield
  for (const l of [-0.9, 0.9]) {
    beam(b.timber, f(-x - 0.7, 5.35, l), f(x + 0.7, 5.35, l), 0.2, 0.28, c)
    beam(b.timber, f(-x - 0.3, 4.05, l), f(x + 0.3, 4.05, l), 0.14, 0.2, c)
  }
  const n = 8
  for (let i = 0; i < n; i++) paperLantern(b, f((((i + 0.5) / n) * 2 - 1) * (x - 0.05), 4.7, 0.96), 0.22, 0.56, i % 2, fine, { cord: 0.12 })
  // A small roof of boards.
  for (const k of [-1, 1]) b.timber.face(f(k > 0 ? x + 1.1 : -x - 1.1, 5.5, k * -1.5), f(k > 0 ? -x - 1.1 : x + 1.1, 5.5, k * -1.5), f(k > 0 ? -x - 1.1 : x + 1.1, 6.15, 0), f(k > 0 ? x + 1.1 : -x - 1.1, 6.15, 0), hue(0x33251b), 0, 0, 5, 0.8)
  noren(b, s + 0.98, 'GOAL', fine, { wide: x - 0.12, low: 2.95, tall: 0.92, posts: false })
  yield
  // Iron baskets with fire on both sides.
  for (const k of [-1, 1])
    for (const q of [3098, 3122]) {
      const e = route(q)
      const g = frame(point(q, k * (e.w + 1.1)), e.a)
      for (let j = 0; j < 3; j++) b.solid.tube([g(Math.cos(j * 2.1) * 0.42, -0.3, Math.sin(j * 2.1) * 0.42), g(Math.cos(j * 2.1) * -0.12, 1.5, Math.sin(j * 2.1) * -0.12)], 0.025, [0.012, 0.011, 0.01], 4)
      // Embers glow between the bars of the basket.
      turned(b.glow, g(0, 1.13, 0), 0, [[0.1, 0], [0.24, 0.26]], 8, [0.5, 0.1, 0.014])
      const bars = fine ? 9 : 5
      const bar = (j, r, h) => g(Math.cos((j / bars) * 6.2832) * r, h, Math.sin((j / bars) * 6.2832) * r)
      for (let j = 0; j < bars; j++) b.solid.tube([bar(j, 0.12, 1.12), bar(j, 0.3, 1.45)], 0.014, [0.02, 0.015, 0.012], 4)
      for (const [r, h] of [[0.21, 1.285], [0.3, 1.45]]) b.solid.tube(Array.from({ length: bars + 1 }, (_, j) => bar(j, r, h)), 0.014, [0.02, 0.015, 0.012], 4)
      flames(b, g(0, 1.34, 0), q + k, fine)
    }
}
// Tongues of fire that lean this way and that, nearly white at the foot and dark red where
// they end, so that no hard outline stands before the night.
const heat = [
  [1, 0.78, 0.36],
  [1, 0.6, 0.2],
  [0.95, 0.34, 0.08],
  [0.5, 0.11, 0.02],
  [0.1, 0.015, 0.004],
]
function flames(b, [x, y, z], seed, fine) {
  const count = fine ? 9 : 4,
    sides = fine ? 7 : 4
  for (let i = 0; i < count; i++) {
    const r = (n) => rnd(seed, i * 7 + n, 81)
    const a = i * 2.4,
      d = i ? 0.09 + 0.09 * r(1) : 0
    const high = (i ? 0.34 + 0.34 * r(2) : 0.86) * 1.05,
      wide = 0.075 + 0.045 * r(3)
    const [lx, lz] = [(r(4) - 0.5) * 0.22 - Math.cos(a) * d * 0.5, (r(5) - 0.5) * 0.22 - Math.sin(a) * d * 0.5]
    const rows = [
      [0.7, 0],
      [1, 0.2],
      [0.72, 0.48],
      [0.32, 0.76],
      [0.02, 1],
    ].map(([w, t]) =>
      Array.from({ length: sides + 1 }, (_, j) => {
        const q = (j / sides) * 6.2832
        const sway = 0.03 * Math.sin(t * 7 + i * 2)
        return [x + Math.cos(a) * d + lx * t * t + sway + Math.cos(q) * w * wide, y + high * t, z + Math.sin(a) * d + lz * t * t - Math.sin(q) * w * wide]
      }),
    )
    b.glow.sheet(rows, (m) => [heat[m], 0, 0], true)
  }
}
export function finishPeople(b, start, fine) {
  let p = Math.max(start, 3040)
  const end = Math.min(start + 40, finishLine + 39)
  // Nobody stands in the posts and banners of a gate. A group is up to 1.6 m wide.
  for (const [q, next] of [...gates.filter((g) => g > p && g < end).map((g) => [g - 2.6, g + 0.5]), [end, end]]) {
    if (q > p) for (const k of [-1, 1]) crowd(b, p, q, k, 0.45, fine, { rows: 3, gap: p > 3060 ? 0.35 : 0.9, but: [[3098, 0.6], [finishLine, 1.25], [3122, 0.6]] })
    p = next
  }
}
