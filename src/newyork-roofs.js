import { hue, up } from './kit.js'
import { avenueLamps, bulbRamp, hallRoof } from './newyork-avenue.js'
import { felt, front } from './newyork-houses.js'
import { bulb, tier } from './newyork-parts.js'
import { shine } from './newyork-light.js'
import {
  amberLight,
  barrier,
  blueLight,
  bulbLight,
  bulbs,
  crowds,
  deck,
  iron,
  mark,
  markLamps,
  pine,
  planks,
  steps,
  sweep,
} from './newyork-lane.js'
import { edge, gapAt, nearest, point, route, street } from './newyork-plan.js'
import { furnish, furnitureLamps, gardenLamps, glasshouse, greenhouse, leaves, loft, loftLamp, masts, pigeonLoft, pole, thing } from './newyork-rooftop.js'
import { poster } from './newyork-signs.js'
import { profile, rnd } from './utils.js'

// Over the old flat roofs between the tower and the avenue. The race runs on
// timber and gravel from house to house; each roof lies a little lower.
const runs = [
  [404, 486],
  [532, 582],
  [593, 650],
  [650, 726],
  [741, 794],
  [809, 976],
]
const lots = runs.flatMap(([a, b], i) => {
  const count = Math.max(1, Math.round((b - a) / (a === 650 ? 40 : 21)))
  return Array.from({ length: count }, (_, j) => {
    const from = a + ((b - a) * j) / count,
      to = a + ((b - a) * (j + 1)) / count
    const p = route(from + 0.01),
      q = route(to - 0.01)
    // Below the lowest place of the lane, which is not its end where a ramp rises.
    let low = q.y
    for (let s = from + 0.01; s < to; s += 0.5) low = Math.min(low, route(s).y)
    const r = (n) => rnd(i * 31 + j, n, 77)
    const left = 9 + 10 * r(1),
      right = 9 + 10 * r(2)
    const xs = [Math.min(p.x, q.x) - left, Math.max(p.x, q.x) + right],
      zs = [q.z, p.z]
    const seed = 9000 + i * 31 + j
    return { from, to, xs, zs, y: low - 0.32, seed, r, style: r(3) < 0.62 ? 1 : 0, paint: hue(r(3) < 0.62 ? [0x9a5f4c, 0x84503f, 0x8d7462][(r(4) * 3) | 0] : 0xb3a68f, 0.8 + 0.4 * r(5)) }
  })
})
const sign = [822, 876],
  gangway = [486, 532]
const things = furnish(lots).filter(({ s, k, n }) => {
  // Room for the greenhouse, the loft and the frame of the great sign.
  if (s > glasshouse[0] - 3 && s < glasshouse[1] + 3) return n > 5
  if (k === loft.k && Math.abs(s - loft.s) < 6) return false
  if (s > sign[0] - 2 && s < sign[1] + 2) return n > 4.5
  return true
})

// The last roof begins behind the hall and falls with the lane. The first two
// houses of the alley stand on its far side, at an angle.
const last = { from: 1088, to: 1134, west: -67, east: -33 }
const falling = profile(
  Array.from({ length: last.to - last.from + 1 }, (_, i) => {
    const { y, z } = route(last.from + 0.01 + i)
    return [-z, y - 0.28]
  }),
)
export const lastRoof = (z) => falling(-z)
const rear = (x) => (x < -51.3 ? -917.7 - 0.6 * (x + 51.4) : -921.5 - 0.77 * (x + 51.2))
for (const [kind, s, k, n] of [
  ['tank', 1096, 1, 7.4],
  ['shed', 1099, -1, 10.5],
  ['fan', 1107, 1, 6.6],
  ['skylight', 1108, -1, 7.6],
  ['chimney', 1115, -1, 6],
  ['party', 1117, 1, 8.4],
  ['chimney', 1092, -1, 5.2],
]) {
  const [x, , z] = edge(s, k, n)
  things.push({ kind, s, k, n, x, y: lastRoof(z), z, seed: Math.round(s * 7), r: (i) => rnd(Math.round(s * 3), k, 400 + i) })
}

// What stands at the edge of the lane, piece by piece on either side.
const fences = []
for (const [a, b] of [
  [404, 486],
  [532, 582],
  [593, 598],
  [621, 650],
  [672, 726],
  [741, 794],
  [809, 822],
  [876, 884],
  [1088, 1140],
])
  for (const k of [-1, 1]) {
    let s = a,
      i = 0
    while (s < b - 0.1) {
      const long = 5 + 7 * rnd(Math.round(s), k, 21)
      const t = b - s - long < 4 ? b : s + long
      const p = rnd(Math.round(s), k, 22)
      const near = [404, 593, 741, 809].some((c) => s < c + 14 && s >= c) || [378, 582, 726, 794].some((c) => t > c - 9 && t <= c)
      fences.push({ s, t, k, i: i++, make: near ? 'boards' : p < 0.34 ? 'brick' : p < 0.47 ? 'posters' : p < 0.68 ? 'boards' : p < 0.84 ? 'steel' : 'light' })
      s = t
    }
  }
const poles = [418, 432, 447, 462, 478, 539, 554, 569, 627, 640, 681, 696, 711, 752, 766, 780, 817, 880, 1094, 1108, 1122]
const poleSide = (s) => (rnd(s, 5) < 0.5 ? -1 : 1)
// Where a jump comes down, the race is lit like a stage.
const landings = [408, 744.5, 812.5]
// Strings of bulbs from side to side.
const strings = [414, 424, 434, 444, 546, 563, 634, 688, 704, 757, 771, 1092, 1102, 1112]

export function roofLamps() {
  avenueLamps()
  furnitureLamps(things)
  gardenLamps()
  loftLamp()
  for (const s of poles) shine(edge(s, poleSide(s), -0.3, 3.1), 'sodium', 17, 15, 1.2)
  for (const s of landings) for (const d of [0, 6]) shine(point(s + d, 0, 6), 'white', 26, 16, 2)
  for (const s of strings) for (const x of [-1, 1]) shine(point(s, x * 1.6, 3.7), 'bulb', 6.5, 10, 1)
  markLamps(404, 482)
  markLamps(534, 582)
  markLamps(593, 726)
  markLamps(741, 794)
  markLamps(809, 884)
  markLamps(1090, 1140)
  for (let s = 490; s < 532; s += 7) for (const k of [-1, 1]) shine(edge(s, k, -0.1, 1.5), 'bulb', 1.8, 6, 0.6)
  for (let s = 652; s < 673; s += 5) shine(edge(s, 1, 0, 2.1), 'bulb', 3, 7, 0.7)
  for (let s = sign[0]; s < sign[1]; s += 5) {
    shine(edge(s, 1, 1.9, 4.6), 'red', 9, 14, 1.6)
    shine(edge(s, -1, 0.1, 2.1), 'bulb', 2.4, 7, 0.7)
  }
  for (const f of fences) if (f.make === 'light') for (let s = f.s + 1; s < f.t; s += 2) shine(edge(s, f.k, 0.25, 0.7), 'bulb', 0.8, 5, 0.7)
}

// White lines on the gravel, so that the lane reads from far off.
function lines(b, from, to, fine, tint = 0xe9e2d0) {
  if (!fine) return
  for (const k of [-1, 1])
    for (let s = Math.ceil(from); s + 0.9 <= to; s += 1) {
      if (gapAt(s) || gapAt(s + 0.9)) continue
      const p = (d, x) => point(d, k * (route(d).w - x), 0.012)
      const q = [p(s, 0.2), p(s, 0.11), p(s + 0.9, 0.11), p(s + 0.9, 0.2)]
      b.solid.face(...(k > 0 ? q : [q[1], q[0], q[3], q[2]]), hue(tint, 0.42 + 0.3 * rnd(s, k)))
    }
}

// The iron of a long skylight: a bar over every joint of the panes, the ridge
// and the two ends.
function sashes(b, s, t, k, [eaves, ridge, rear]) {
  const paint = hue(0x6d7c70, 0.62)
  const at = (d, [n, h], lift = 0.008) => edge(d, k, n, h + lift)
  for (let d = Math.ceil(s / 0.62) * 0.62; d <= t; d += 0.62) b.gloss.tube([at(d, eaves), at(d, ridge), at(d, rear)], 0.021, paint, 4)
  const top = Array.from({ length: Math.ceil(t - s) + 1 }, (_, i) => at(Math.min(t, s + i), ridge, 0.02))
  b.gloss.tube(top, 0.036, paint, 5)
  for (const d of [s, t]) {
    const f = [at(d, eaves), at(d, rear), at(d, ridge), at(d, ridge)]
    b.solid.face(...(d === s) === (k > 0) ? f : [f[1], f[0], f[2], f[3]], paint)
  }
}
function fence(b, { s, t, k, make }, fine) {
  const stride = fine ? 1.5 : 6
  const foot = -3.2
  if (make === 'brick' || make === 'light') {
    const high = make === 'light' ? 0.42 : 0.92
    const line = [
      [0, foot],
      [0, high],
      [0.34, high],
      [0.34, foot],
    ]
    sweep(b.brick, s, t, k, line, { stride, scale: 1.05, tint: hue(0xd8b8a4, 0.9) })
    sweep(b.stone, s, t, k, [
      [0.001, high],
      [0.001, high + 0.09],
      [0.4, high + 0.09],
      [0.4, high],
    ], { stride, tint: hue(0xd6c8ac) })
    if (make === 'brick' && fine) {
      // Pipes along the wall, iron ties, a flower box now and then.
      const pipe = Array.from({ length: Math.ceil(t - s) + 1 }, (_, i) => edge(Math.min(t - 0.1, s + 0.1 + i), k, 0.5, 1.16))
      b.gloss.tube(pipe, 0.05, hue(0x9a6a48, 0.8), 6)
      for (let d = s + 1.2; d < t - 0.6; d += 2.4) {
        b.gloss.block(edge(d, k, 0.5, 0.9), [0.05, 0.26, 0.05], route(d).a, hue(iron))
        if (rnd(Math.round(d * 4), k, 31) < 0.4) {
          b.timber.block(edge(d + 0.9, k, 0.2, high + 0.09), [0.24, 0.2, 0.9], route(d).a, hue(pine, 0.7), 1.2)
          leaves(b, edge(d + 0.9, k, 0.22, high + 0.26), [0.3, 0.34, 0.9], 26, Math.round(d * 9), route(d).a)
        }
      }
    }
    if (make === 'light') {
      // A long skylight: the room below lights the gravel.
      const glass = [
        [0.08, 0.5],
        [0.62, 1.06],
        [1.16, 0.5],
        [1.16, foot],
      ]
      sweep(b.glass, s + 0.1, t - 0.1, k, glass.slice(0, 3), { stride: fine ? 0.62 : 6, tint: [1.05, 0.95, 0.82], scale: 1 })
      sweep(b.solid, s, t, k, glass.slice(2), { stride, tint: hue(0x33352f) })
      if (fine) sashes(b, s + 0.1, t - 0.1, k, glass)
    }
  } else if (make === 'posters') {
    // Sheets of plywood, pasted over with the programme of the week.
    sweep(b.timber, s, t, k, [
      [0, foot],
      [0, 0.96],
      [0.04, 0.96],
      [0.04, foot],
    ], { stride, tint: hue(0x9a8a70, 0.7), scale: 6 })
    if (fine) {
      for (let d = s + 0.2, i = 0; d + 0.66 < t; d += 0.68 + 0.5 * rnd(Math.round(d * 5), k, 33) ** 3, i++) {
        const n = (Math.floor(rnd(Math.round(s), k, 34) * 6) + i) % 6
        const { u0, u1, v0, v1 } = poster(n)
        const [p, q] = k < 0 ? [edge(d, k, -0.006), edge(d + 0.62, k, -0.006)] : [edge(d + 0.62, k, -0.006), edge(d, k, -0.006)]
        const low = 0.08 + 0.03 * rnd(i, Math.round(s), 35)
        b.print.face(up(p, low), up(q, low), up(q, low + 0.85), up(p, low + 0.85), [1, 1, 1], u0, v0, u1, v1)
      }
      for (let d = s + 0.4; d < t; d += 1.8) b.solid.block(edge(d, k, 0.09, foot), [0.08, 1 - foot, 0.08], route(d).a, hue(0x4d4438))
    }
  } else if (make === 'steel') barrier(b, s, t, k, { fine, every: 2 })
  else {
    sweep(b.timber, s, t, k, [
      [0, foot],
      [0, 0.74],
      [0.06, 0.74],
      [0.06, foot],
    ], { stride, tint: hue(pine, 0.78), scale: 1.5 })
    sweep(b.glow, s, t, k, [
      [-0.004, 0.62],
      [-0.004, 0.66],
    ], { stride: 3, tint: k < 0 ? amberLight : blueLight })
    if (fine) for (let d = s + 0.4; d < t; d += 1.8) b.solid.block(edge(d, k, 0.11, foot), [0.09, 0.8 - foot, 0.09], route(d).a, hue(0x4d4438))
  }
  if (make === 'steel') sweep(b.brick, s, t, k, [
    [0, foot],
    [0, 0.02],
    [0.3, 0.02],
  ], { stride, scale: 1.05, tint: hue(0xc9a690, 0.7) })
}

// How far the lane reaches to the west and east where it passes a line across a
// roof, bends and slanting ways included.
function passage(z, from, to) {
  let west = Infinity,
    east = -Infinity
  for (let s = from; s <= to; s += 0.25)
    for (const k of [-1, 1]) {
      const [x, , q] = edge(s, k)
      if (Math.abs(q - z) > 0.8) continue
      west = Math.min(west, x)
      east = Math.max(east, x)
    }
  return [west, east]
}
function lotBody(b, lot, fine) {
  const { xs, zs, y, seed, style, paint } = lot
  const ground = street((zs[0] + zs[1]) / 2)
  tier(b.facade, xs, zs, ground, y, { ground, seed, style, paint, near: true })
  // The roof stays inside its parapet.
  // In squares, so that the lamps draw their pools on it.
  const nx = fine ? Math.round((xs[1] - xs[0]) / 1.7) : 3,
    nz = fine ? Math.round((zs[1] - zs[0]) / 1.7) : 3
  const gx = (i) => xs[0] + ((xs[1] - xs[0]) * i) / nx,
    gz = (j) => zs[1] + ((zs[0] - zs[1]) * j) / nz
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const shade = 0.94 + 0.16 * rnd(seed + i, j, 85)
      b.roof.face([gx(i), y, gz(j)], [gx(i + 1), y, gz(j)], [gx(i + 1), y, gz(j + 1)], [gx(i), y, gz(j + 1)], hue(0xcfcdc6, shade), gx(i) / 2.4, -gz(j) / 2.4, gx(i + 1) / 2.4, -gz(j + 1) / 2.4)
    }
  const t = 0.35,
    cap = paint.map((v) => v * 1.1)
  for (const [i, x] of xs.entries()) {
    const k = i ? 1 : -1
    b.brick.block([x - k * t * 0.5, y - 0.4, (zs[0] + zs[1]) / 2], [t, 1.4, zs[1] - zs[0]], 0, cap, 1.05)
  }
  // Sideboards in front and behind, cut open where the lane passes.
  for (const z of zs) {
    const [west, east] = passage(z, lot.from - 3, lot.to + 3)
    for (const [a, c] of [
      [xs[0], west - 0.5],
      [east + 0.5, xs[1]],
    ])
      if (c - a > 0.8) b.brick.block([(a + c) / 2, y - 0.4, z + (z === zs[0] ? t : -t) * 0.5], [c - a, 1.4, t], 0, cap, 1.05)
  }
  // Pipes and cables cross the felt.
  if (!fine) return
  for (let i = 0; i < 3; i++) {
    const z = zs[0] + (zs[1] - zs[0]) * (0.2 + 0.3 * i + 0.1 * rnd(seed, i, 81))
    const hit = nearest((xs[0] + xs[1]) / 2, z, lot.from - 3, lot.to + 3)
    const w = route(hit.s).w + 1.2
    const k = rnd(seed, i, 82) < 0.5 ? -1 : 1
    const from = route(hit.s).x + k * w,
      to = k < 0 ? xs[0] + 0.4 : xs[1] - 0.4
    b.gloss.tube([[from, y + 0.16, z], [to, y + 0.16, z + 0.3]], 0.06 + 0.05 * rnd(seed, i, 83), hue([0x9aa3a6, 0x8a5a3c, 0x6d7a74][i], 0.7), 6)
  }
}

// The last roof: felt and gravel that slope with the lane, a low wall around them
// and the house below.
function lastHouse(b, fine) {
  const { west, east } = last
  const south = route(last.from).z
  const nx = fine ? 20 : 5,
    nz = fine ? 24 : 6
  const x = (i) => west + ((east - west) * i) / nx
  const spot = (i, j) => {
    const z = south + ((rear(x(i)) - south) * j) / nz
    return [x(i), lastRoof(z), z]
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) felt(b.roof, [spot(i, j), spot(i + 1, j), spot(i + 1, j + 1), spot(i, j + 1)], hue(0xcfcdc6, 0.92 + 0.18 * rnd(i, j, 86)))
  const paint = hue(0x9a6a52, 0.9),
    ground = street(-900)
  for (const [px, k] of [[west, -1], [east, 1]]) {
    const ends = [[px, 0, rear(px)], [px, 0, south]]
    if (k > 0) ends.reverse()
    const long = Math.abs(ends[1][2] - ends[0][2])
    const height = (d) => lastRoof(ends[0][2] + ((ends[1][2] - ends[0][2]) * d) / long) + 0.7
    front(b, { line: { p: ends[0], q: ends[1] }, s: 0, t: long, foot: () => ground, top: height, seed: 9120 + k, style: 1, paint })
    for (let j = 0; j < 8; j++) {
      const [z0, z1] = [j, j + 1].map((e) => south + ((rear(px) - south) * e) / 8)
      const at = (z, e, h) => [px - k * e, lastRoof(z) + h, z]
      const face = (kit, e0, h0, e1, h1, c, v = 0.7) => {
        const f = [at(z0, e0, h0), at(z1, e0, h0), at(z1, e1, h1), at(z0, e1, h1)]
        kit.face(...(k < 0 ? [f[1], f[0], f[3], f[2]] : f), c, 0, 0, Math.abs(z1 - z0) / 1.05, v)
      }
      face(b.brick, 0.35, -0.1, 0.35, 0.7, paint)
      face(b.stone, 0.4, 0.7, -0.05, 0.7, hue(0xcfc3aa, 0.8), 0.2)
    }
  }
}

// ------------------------------------------------------------------ pieces

function bridgeDeck(b, from, to, fine) {
  const [a, c] = gangway
  // Grating with a strip of planks, held by riveted girders.
  sweep(b.grate, from, to, 1, [[(s) => -2 * route(s).w, (s) => route(s).y - 0.01], [0, (s) => route(s).y - 0.01]], { stride: 2, tint: hue(0x7b8085), scale: 1.2 })
  if (fine)
    for (let s = Math.ceil(from * 4) / 4; s < to; s += 0.25) {
      const m = 0.7 + 0.4 * rnd(Math.round(s * 4), 8)
      b.timber.face(point(s + 0.01, -0.5, 0.012), point(s + 0.01, 0.5, 0.012), point(s + 0.235, 0.5, 0.012), point(s + 0.235, -0.5, 0.012), hue(pine, m), rnd(Math.round(s * 4), 3), 0, rnd(Math.round(s * 4), 3) + 0.1, 0.6)
    }
  else sweep(b.solid, from, to, 1, [[(s) => -2 * route(s).w, (s) => route(s).y - 0.03], [0, (s) => route(s).y - 0.03]], { stride: 8, tint: hue(0x2b2c2e) })
  for (const k of [-1, 1]) {
    sweep(b.gloss, from, to, k, [
      [0, -0.55],
      [0, 0.42],
      [-0.0, 0.42],
      [0.2, 0.42],
      [0.2, 0.36],
      [0.05, 0.36],
      [0.05, -0.5],
      [0.2, -0.55],
    ], { stride: fine ? 2 : 8, tint: hue(0x51675f, 0.8) })
    const c2 = hue(0x51675f, 0.9)
    for (let s = Math.ceil(from / 3.5) * 3.5; s < to; s += 3.5) {
      const p = edge(s, k, 0.12)
      b.gloss.block(up(p, 0.36), [0.09, 1.9, 0.09], route(s).a, c2)
      if (s + 3.5 <= c) {
        const q = edge(s + 3.5, k, 0.12)
        for (const h of [1.06, 2.2]) b.gloss.tube([up(p, h), up(q, h)], 0.035, c2, fine ? 6 : 3)
        if (fine) b.gloss.tube([up(p, 0.45), up(q, 2.15)], 0.022, c2, 4)
      }
      if (fine) for (let j = 0; j < 4; j++) b.gloss.block(edge(s + 0.4 + j * 0.8, k, 0.004, 0.3), [0.03, 0.03, 0.03], route(s).a, hue(0x7f958c))
    }
    for (let s = 490; s < 532; s += 7) if (s >= from && s < to) {
      bulb(b.glow, edge(s, k, 0.1, 2.32), 0.09, bulbLight, fine)
      if (fine) b.solid.tube([edge(s, k, 0.12, 2.2), edge(s, k, 0.1, 2.32)], 0.02, hue(iron), 4)
    }
  }
  if (from <= a + 23 && to > a + 23) {
    // Two cables from the roofs, so that it hangs in the air for a reason.
    for (const k of [-1, 1]) b.solid.tube([edge(a - 4, k, 0.9, 7), edge(a + 23, k, 0.3, 0.3), edge(c + 4, k, 0.9, 5)], 0.04, hue(iron), 4)
  }
}

function ironStairs(b, from, to, fine) {
  steps(b, b.solid, from, to, { fine, tint: hue(0x60666a, 0.8), nose: 0xe8b04a })
  for (const k of [-1, 1]) {
    sweep(b.gloss, from, to, k, [
      [0, -0.4],
      [0, 0.3],
      [0.05, 0.3],
      [0.05, -0.4],
    ], { stride: 3, tint: hue(0x4d5a58) })
    for (let s = Math.ceil(from / 1.6) * 1.6; s < to; s += 1.6) {
      b.gloss.block(edge(s, k, 0.03, 0.2), [0.045, 0.9, 0.045], route(s).a, hue(0x4d5a58))
      if (s + 1.6 <= to + 0.2) for (const h of [0.68, 1.1]) b.gloss.tube([edge(s, k, 0.03, h), edge(s + 1.6, k, 0.03, h)], 0.024, hue(0x5f6f6c), 5)
    }
    if (fine) for (let s = Math.ceil(from / 5.5) * 5.5; s < to; s += 5.5) b.solid.block(edge(s, k, 0.1, -11), [0.12, 11, 0.12], route(s).a, hue(iron))
  }
  for (let s = 652; s < 673; s += 5) if (s >= from && s < to) {
    b.solid.tube([edge(s, 1, 0.06, 0), edge(s, 1, 0.06, 2.3)], 0.03, hue(iron), 5)
    bulb(b.glow, edge(s, 1, 0.06, 2.36), 0.1, bulbLight, fine)
  }
}

// Letters as tall as a house, seen from behind: black iron against their own glow.
const strokes = {
  A: [[0, 0, 0.38, 1], [0.38, 1, 0.76, 0], [0.16, 0.36, 0.6, 0.36]],
  U: [[0.06, 1, 0.06, 0.12], [0.06, 0.1, 0.62, 0.1], [0.62, 0.12, 0.62, 1]],
  R: [[0.06, 0, 0.06, 1], [0.06, 0.94, 0.56, 0.94], [0.6, 0.94, 0.6, 0.54], [0.06, 0.52, 0.56, 0.52], [0.3, 0.5, 0.64, 0]],
  O: [[0.06, 0.08, 0.06, 0.92], [0.06, 0.94, 0.62, 0.94], [0.62, 0.92, 0.62, 0.08], [0.06, 0.06, 0.62, 0.06]],
}
function bigSign(b, from, to, fine) {
  const word = 'AURORA'
  const pitch = 8.6,
    high = 7.6
  const n = 2.5
  for (const [i, letter] of [...word].entries()) {
    const s0 = sign[0] + 1.5 + i * pitch
    if (s0 < from || s0 >= to) continue
    // Read from the east, so from here the word runs backwards.
    const f = (u, v, d) => edge(s0 + u * 9, 1, n + d, 3.1 + v * high)
    for (const [u0, v0, u1, v1] of strokes[letter]) {
      const across = Math.hypot((u1 - u0) * 9, (v1 - v0) * high)
      const dx = ((v1 - v0) * high) / across,
        dy = (-(u1 - u0) * 9) / across
      for (const [w, d, kit, c] of [
        [0.62, 0, b.solid, hue(0x1a1614)],
        [0.8, 0.5, b.glow, [1, 0.2, 0.07]],
      ]) {
        const at = (u, v, m) => f(u + (dx * w * m) / 9, v + (dy * w * m) / high, d)
        const q = [at(u0, v0, -1), at(u1, v1, -1), at(u1, v1, 1), at(u0, v0, 1)]
        kit.face(q[0], q[1], q[2], q[3], c)
      }
    }
  }
  // The frame that carries it, tubes on both sides of the lane.
  const c = hue(0x3a4144, 0.9)
  for (let s = Math.ceil(from / 3) * 3; s < Math.min(to, sign[1]); s += 3) {
    for (const [m, top] of [
      [0.06, 3.4],
      [1.9, 10.6],
    ])
      b.solid.tube([edge(s, 1, m, -3), edge(s, 1, m, top)], 0.05, c, fine ? 6 : 3)
    b.solid.tube([edge(s, -1, 0.06, -3), edge(s, -1, 0.06, 3.4)], 0.05, c, fine ? 6 : 3)
    b.solid.tube([edge(s, -1, 0.06, 3.3), edge(s, 1, 1.9, 3.3)], 0.04, c, fine ? 5 : 3)
    const t = Math.min(s + 3, sign[1])
    if (t - s < 1) continue
    for (const h of [0.55, 1.12, 3.2]) for (const k of [-1, 1]) b.solid.tube([edge(s, k, 0.05, h), edge(t, k, 0.05, h)], 0.035, c, fine ? 5 : 3)
    for (const h of [5.4, 8, 10.5]) b.solid.tube([edge(s, 1, 1.9, h), edge(t, 1, 1.9, h)], 0.04, c, 3)
    if (fine) {
      const flip = Math.round(s / 3) % 2
      b.solid.tube([edge(flip ? s : t, 1, 1.9, 3.3), edge(flip ? t : s, 1, 1.9, 8)], 0.03, c, 4)
      b.solid.tube([edge(s, 1, 0.06, 3.3), edge(s, 1, 1.9, 5.4)], 0.03, c, 4)
    }
  }
  for (const k of [-1, 1]) {
    // Boards on the tubes keep riders out of the frame.
    sweep(b.timber, from, to, k, [
      [0, -0.6],
      [0, 0.5],
      [0.05, 0.5],
      [0.05, -3],
    ], { stride: fine ? 1.5 : 6, tint: hue(pine, 0.72), scale: 1.5 })
    sweep(b.glow, from, to, k, [
      [-0.004, 0.4],
      [-0.004, 0.44],
    ], { stride: 3, tint: k < 0 ? amberLight : blueLight })
  }
  for (let s = sign[0]; s < sign[1]; s += 5) if (s >= from && s < to) bulb(b.glow, edge(s, -1, 0.1, 2.2), 0.09, bulbLight, fine)
}

export function* roofs(b, start, end, fine) {
  const share = (a, c) => {
    const [p, q] = [Math.max(start, a), Math.min(end, c)]
    return q - p > 0.01 ? [[p, q]] : []
  }
  const within = (a, c, draw) => {
    for (const [p, q] of share(a, c)) draw(p, q)
  }
  for (const lot of lots) {
    if (lot.from < start || lot.from >= end) continue
    lotBody(b, lot, fine)
    yield
  }
  if (last.from >= start && last.from < end) {
    lastHouse(b, fine)
    yield
  }
  for (const item of things) if (item.s >= start && item.s < end) {
    thing(b, item, fine)
    if (fine) yield
  }
  if (loft.s >= start && loft.s < end) pigeonLoft(b, lots.find(({ from, to }) => loft.s >= from && loft.s < to).y, fine)
  // --- ground
  const gravel = (p, q) => {
    deck(b.roof, p, q, { stride: fine ? 1 : 5, cols: fine ? 4 : 1, tint: hue(0xf0ede4), scale: 2.2, shade: fine ? (s, j) => 0.9 + 0.2 * rnd(Math.floor(s / 2), j, 3) : undefined })
    lines(b, p, q, fine)
  }
  for (const [a, c, wood] of [
    [404, 410, true],
    [410, 486],
    [532, 576],
    [576, 582, true],
    [593, 599, true],
    [599, 650],
    [672, 720],
    [720, 726, true],
    [741, 747, true],
    [747, 788],
    [788, 794, true],
    [809, 815, true],
    [815, 876],
    [876, 884],
    [1088, 1140],
  ])
    within(a, c, (p, q) => (wood ? planks(b, p, q, { fine }) : gravel(p, q)))
  yield
  within(...gangway, (p, q) => bridgeDeck(b, p, q, fine))
  within(650, 672, (p, q) => ironStairs(b, p, q, fine))
  yield
  for (const [p, q] of share(...glasshouse)) yield* greenhouse(b, p, q, fine)
  yield
  within(...sign, (p, q) => bigSign(b, p, q, fine))
  yield
  within(884, 976, (p, q) => bulbRamp(b, p, q, fine))
  yield
  for (const [p, q] of share(1022, 1088)) yield* hallRoof(b, p, q, fine)
  yield
  for (const f of fences) if (f.s >= start && f.s < end) fence(b, f, fine)
  yield
  for (const s of poles) if (s >= start && s < end) pole(b, s, poleSide(s), fine)
  for (const s of landings) if (s >= start && s < end) masts(b, s, fine)
  for (const s of strings) if (s >= start && s < end) {
    const [p, q] = [edge(s, -1, 1, -0.3), edge(s + 0.8, 1, 1, -0.3)]
    for (const e of [p, q]) b.solid.tube([e, up(e, 4.7)], 0.045, hue(0x4d4438), fine ? 5 : 3)
    bulbs(b, up(p, 4.65), up(q, 4.65), { dip: 0.55, gap: 0.42, r: 0.055, fine })
  }
  for (const [a, c] of [
    [404, 482],
    [534, 582],
    [593, 726],
    [741, 794],
    [809, 884],
    [1090, 1140],
  ])
    within(a, c, (p, q) => mark(b, p, q, 0.24, 0.03, 5, fine))
  yield
  within(410, 452, (p, q) => {
    for (const k of [-1, 1]) crowds(b, p, q, k, 1.1, { fine, rows: 1, thin: 0.45, turn: 0.62 })
  })
  within(1090, 1128, (p, q) => {
    for (const k of [-1, 1]) crowds(b, p, q, k, 0.8, { fine, rows: 3, thin: 0.16, h: -0.27 })
  })
}
