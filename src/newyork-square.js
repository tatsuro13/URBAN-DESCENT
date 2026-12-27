import { add, hue, lerp, up } from './kit.js'
import { bead, bulb, globe } from './newyork-parts.js'
import { cab, car } from './newyork-cars.js'
import { front } from './newyork-houses.js'
import { shine, tones } from './newyork-light.js'
import { amberLight, barrier, blade, blueLight, board, bulbLight, bulbs, crowds, deck, iron, panel, pine, planks, steps, sweep, vapour } from './newyork-lane.js'
import { beside, edge, point, route, site } from './newyork-plan.js'
import { panels, ticker } from './newyork-ads.js'
import { cutout, sign, strip } from './newyork-signs.js'
import { shopfront } from './newyork-rail.js'
import { archway, frieze, spring } from './newyork-subway.js'
import { clamp, rnd, smooth } from './utils.js'

// The neon square: wet asphalt between cabs and crowds, screens and signs up to
// the roofs, a jump over a row of cabs, round a wedge-shaped house and through a
// street of theatres to the stairs of the subway.
const begin = 1962,
  finish = 2442
const row = [2128, 2142],
  stairs = [2406, 2430]
// The race leaves the street on a ramp here; the street itself lies lower.
const lift = (s) => 1.62 * smooth(2098, 2126, s) * smooth(2166, 2144, s)
const ground = (s) => {
  // The square begins below the end of the railway and ends above the stairs.
  if (s < 2026) return route(2026).y + (2026 - s) * 0.03
  if (s > 2404) return route(2404).y - (s - 2404) * 0.02
  return route(s).y - lift(s)
}
// How far the houses stand back, left and right.
const setback = [
  (s) => 10.4 + (5.4 - 10.4) * smooth(2160, 2186, s) + (9.4 - 5.4) * smooth(2292, 2312, s),
  (s) => 10.4 + (4.4 - 10.4) * smooth(2196, 2203, s) + (10.8 - 4.4) * smooth(2290, 2304, s),
]
const back = (s, k) => setback[k < 0 ? 0 : 1](s)
const kerb = (s, k) => Math.min(2.35, back(s, k) - 2)

const paints = [0xb7a58a, 0xa08c78, 0x9a6452, 0x8d8a86, 0x6e737a, 0xc2b59c]
const houses = []
for (const k of [-1, 1]) {
  const ranges = k < 0 ? [[begin + 3, finish]] : [[begin, 2166], [2206, finish]]
  for (const [a, z] of ranges) {
    let s = a
    while (s < z - 0.1) {
      const r = (n) => rnd(Math.round(s * 3), k, n + 1200)
      const long = 12 + 8 * r(1)
      const t = z - s - long < 9 ? z : s + long
      const y = ground((s + t) / 2)
      const theatre = s > 2204 && s < 2296
      houses.push({ s, t, k, r, y, n: (d) => back(d, k), seed: Math.round(s * 5) + k * 7, top: y + (theatre ? 15 + 12 * r(2) : 24 + 24 * r(2)), style: [0, 1, 2, 3][(r(3) * 4) | 0], paint: hue(paints[(r(4) * 6) | 0], 0.8 + 0.3 * r(5)), theatre })
      s = t
    }
  }
}
// The shops at their feet, in the order in which a rider comes by. What a shop
// calls itself fits its window, and is not read again before the next corner.
const trades = [
  ['NOODLES', 'DELICATESSEN', 'COCKTAILS', 'LUNCHEONETTE', 'OYSTERS', 'BAR', 'LIQUORS'],
  ['FLOWERS', 'FRUIT', 'FLORIST'],
  ['BAKERY', 'PIZZA', 'LUCKY RING DONUTS', 'BLUE FINCH'],
  ['BILLIARDS', 'RECORDS', 'PIANOS', 'CAMERAS'],
]
const plays = ['PAPER MOTH', 'THE LAST FERRY', 'TONIGHT 8 PM', 'MOON OVER ALDER STREET']
{
  const all = houses.flatMap((h) => {
    const count = Math.max(1, Math.round((h.t - h.s) / 7))
    h.shops = Array.from({ length: count }, (_, i) => ({ h, i, s: h.s + ((h.t - h.s) * i) / count, t: h.s + ((h.t - h.s) * (i + 1)) / count }))
    return h.shops
  })
  const next = [0, 0, 0, 0],
    before = { [-1]: 0, 1: 1 }
  for (const shop of all.sort((a, b) => a.s - b.s)) {
    const { h, i } = shop
    // Never two windows of one kind side by side.
    const kind = h.theatre && i === 0 ? 3 : before[h.k] === 3 ? Math.floor(3 * rnd(h.seed, i, 6)) : (before[h.k] + (rnd(h.seed, i, 6) < 0.62 ? 1 : 2)) % 3
    before[h.k] = kind
    Object.assign(shop, { kind, name: trades[kind][next[kind] % trades[kind].length], play: plays[next[3] % 4] })
    next[kind]++
  }
}
// Screens turned towards the rider, high above the pavement: place, side, foot,
// width, height, first picture and the light that it throws.
const towers = [
  [1984, 1, 8.4, 8.5, 8.5, 0, 'white'],
  [1992, -1, 7.2, 8, 10, 3, 'red'],
  [2016, 1, 17.5, 9.5, 9.5, 8, 'cyan'],
  [2022, -1, 19, 9, 9, 4, 'gold'],
  [2036, 1, 6.6, 8.5, 9.5, 2, 'gold'],
  [2048, -1, 6.4, 9, 9, 6, 'red'],
  [2066, 1, 15.5, 8.6, 11, 1, 'gold'],
  [2076, -1, 16.5, 8.8, 8.8, 5, 'cyan'],
  [2090, 1, 6.6, 8.6, 8.6, 10, 'pink'],
  [2104, -1, 6.8, 8.6, 10, 0, 'gold'],
  [2122, 1, 14, 8.6, 9.6, 7, 'pink'],
  [2134, -1, 15.5, 8.6, 10, 9, 'gold'],
  [2152, 1, 7, 7.6, 9, 4, 'blue'],
  [2304, -1, 6.8, 8, 9, 11, 'white'],
  [2322, 1, 7, 8.8, 9, 5, 'cyan'],
  [2336, -1, 14, 8, 8, 2, 'red'],
  [2352, 1, 16.5, 8.8, 10, 6, 'red'],
  [2366, -1, 6.6, 8, 9.4, 1, 'gold'],
  [2380, 1, 7, 8.6, 8.6, 8, 'white'],
]
const blades = []
{
  const list = ['HOTEL', 'LORELEI', 'DANCE', 'MIRABEL', 'ORPHEA', 'JAZZ', 'STEAKS', 'BALLROOM', 'TANGO', 'THEATRE', 'DINER', 'PARKING']
  const tones = { HOTEL: 'red', LORELEI: 'gold', DANCE: 'pink', MIRABEL: 'bulb', ORPHEA: 'sodium', JAZZ: 'blue', STEAKS: 'red', BALLROOM: 'bulb', TANGO: 'gold', THEATRE: 'red', DINER: 'cyan', PARKING: 'green' }
  let i = 0
  for (let s = 1976; s < 2436; s += 9.5) {
    const k = i % 2 ? 1 : -1
    const at = s + 4 * rnd(i, 3, 71)
    if (!(k > 0 && at > 2158 && at < 2212)) {
      const name = list[(i * 5) % 12]
      blades.push([at, k, name, tones[name], 7 + 5.5 * rnd(i, 4, 71), 4.8 + 6 * rnd(i, 5, 71)])
    }
    i++
  }
}
const marquees = [
  [2212, 1, 'ORPHEA', 'PAPER MOTH'],
  [2228, -1, 'BLUE FINCH', 'THE LAST FERRY'],
  [2246, 1, 'MIRABEL', 'TONIGHT 8 PM'],
  [2262, -1, 'ORPHEA', 'MOON OVER ALDER STREET'],
  [2280, 1, 'TICKETS', 'THE LAST FERRY'],
]
const stacks = [
  [2098.9, 1],
  [2215, -1],
  [2306, 1],
  [2372, -1],
]
const cabs = [
  [-1, 2027, 2123],
  [1, 2030, 2095],
  [1, 2100, 2123],
  [-1, 2146, 2164],
  [-1, 2234, 2256],
  [-1, 2302, 2346],
  [1, 2362, 2394],
]
const wedge = (function () {
  const a = route(2140).a
  const p = point(2167.5)
  const c = [p[0] + Math.sin(a) * 27.5 + Math.cos(a) * 1.4, 0, p[2] - Math.cos(a) * 27.5 + Math.sin(a) * 1.4]
  return { a, f: site([c[0], ground(2186), c[2]], a), half: 6.4 }
})()

// So many signs of all colours together are nearly white.
const soft = (tone, k) => tones[tone].map((v) => v + (1 - v) * k)
export function squareLamps() {
  for (const [s, k, h, w, , , tone] of towers) shine(edge(s, k, back(s, k) - w * 0.62, h * 0.55), soft(tone, 0.55), 60, 24, 4)
  for (const [s, k, , tone, high, foot] of blades) shine(edge(s, k, back(s, k) - 1.4, foot + high * 0.3), soft(tone, 0.3), 17, 15, 2)
  for (const [s, k] of marquees) for (const d of [-2, 2]) shine(edge(s + d, k, 1.4, 3.9), 'bulb', 10, 9, 1)
  for (let s = 2030; s < 2404; s += 11) for (const k of [-1, 1]) shine(edge(s, k, back(s, k) - 1.2, 3), 'bulb', 9, 10, 1.4)
  // The prow of the wedge shines down the whole square.
  for (const h of [6, 14, 24]) shine(wedge.f(0, h, -5), h === 14 ? 'gold' : 'white', 90, 34, 5)
  for (const k of [-1, 1]) for (const s of [2407, 2413]) shine(edge(s, k, 0.2, ground(s) + 1.9 - route(s).y), soft('green', 0.72), 2.6, 7, 0.7)
  for (let s = 2100; s < 2166; s += 2.6) if (s < row[0] || s > row[1]) for (const k of [-1, 1]) shine(edge(s, k, -0.1, 0.75), k < 0 ? 'gold' : 'blue', 0.8, 5, 0.6)
}

// ------------------------------------------------------------------- ground

function roadway(b, from, to, fine) {
  const stride = fine ? 1.4 : 7
  // The lane, then the gutter with its cars, a kerb, and the pavement.
  const [p, q] = [Math.max(from, 2024), Math.min(to, stairs[0])]
  if (q > p) {
    for (const [a, c, wood] of [
      [2024, 2104],
      [2104, 2128, true],
      [2142, 2160, true],
      [2160, 2406],
    ]) {
      const [x, y] = [Math.max(p, a), Math.min(q, c)]
      if (y - x < 0.01) continue
      if (wood) {
        planks(b, x, y, { fine })
        for (const k of [-1, 1]) {
          sweep(b.timber, x, y, k, [
            [0, -2],
            [0, 0.52],
            [0.07, 0.52],
            [0.07, -2],
          ], { stride, tint: hue(pine, 0.85), scale: 1.5 })
          sweep(b.glow, x, y, k, [
            [-0.004, 0.42],
            [-0.004, 0.47],
          ], { stride: 3, tint: k < 0 ? amberLight : blueLight })
        }
      } else deck(b.asphalt, x, y, { stride: fine ? 1 : 6, cols: fine ? 5 : 1, tint: hue(0xe9e6e2), scale: 2.7 })
    }
  }
  const side = (k, line, kit, tint, scale = 2.7) => sweep(kit, from, to, k, line, { stride, tint, scale, over: true })
  for (const k of [-1, 1]) {
    side(k, [
      [(s) => (s > row[0] && s < row[1] ? -route(s).w : 0), ground],
      [(s) => kerb(s, k), ground],
    ], b.asphalt, hue(0xe4e0da))
    side(k, [
      [(s) => kerb(s, k), ground],
      [(s) => kerb(s, k), (s) => ground(s) + 0.15],
      [(s) => kerb(s, k) + 0.24, (s) => ground(s) + 0.16],
    ], b.stone, hue(0xb7b1a4))
    side(k, [
      [(s) => kerb(s, k) + 0.24, (s) => ground(s) + 0.16],
      [(s) => back(s, k) * 0.6 + kerb(s, k) * 0.4, (s) => ground(s) + 0.18],
      [(s) => back(s, k) + 0.4, (s) => ground(s) + 0.2],
    ], b.paving, hue(0xb3b6bb), 3.2)
  }
  // Before the race lands here the street comes from below the railway.
  const [u, v] = [Math.max(from, begin), Math.min(to, 2024)]
  if (v > u) sweep(b.asphalt, u, v, 1, [
    [(s) => -2 * route(s).w, ground],
    [0, ground],
  ], { stride: fine ? 2 : 8, tint: hue(0xe4e0da), over: true })
  // And it goes on over the tunnel.
  const [x, y] = [Math.max(from, 2413), to]
  if (y > x) sweep(b.paving, x, y, 1, [
    [(s) => -2 * route(s).w, (s) => ground(s) + 0.18],
    [0, (s) => ground(s) + 0.18],
  ], { stride: 4, tint: hue(0xb3b6bb), over: true })
}
function paint(b, from, to) {
  const c = hue(0xd9d3c4, 0.62)
  const mark = (s, t, x0, x1) => {
    if (s < from || s >= to || (t > 2104 && s < 2160) || s < 2025 || t > stairs[0] - 2) return
    b.solid.face(point(s, x0, 0.009), point(s, x1, 0.009), point(t, x1, 0.009), point(t, x0, 0.009), c)
  }
  for (let s = Math.ceil(from / 6) * 6; s < to; s += 6) mark(s, s + 2.6, -0.06, 0.06)
  for (const s of [2046, 2164, 2208, 2292, 2354]) for (let i = 0; i < 9; i++) {
    const w = route(s).w
    const x = -w + 0.25 + (i * (2 * w - 0.5)) / 8
    if (i % 2 === 0) mark(s, s + 2.8, x - 0.16, x + 0.16)
  }
}

// ------------------------------------------------------------------ fronts

const face4 = (kit, p, q, high, c, uv) => kit.face(p, q, up(q, high), up(p, high), c, ...uv)
// A screen in its frame. `p` and `q` are the lower corners as seen from below.
function screen(b, p, q, high, first, fine, { rim = 0.3, k = 1.15 } = {}) {
  const long = Math.hypot(q[0] - p[0], q[2] - p[2])
  const share = clamp(high / long, 0.4, 1),
    wide = clamp(long / high, 0.4, 1)
  const u = first * 2
  face4(b.screens, p, q, high, [k, k, k], [u + 0.5 - wide / 2, 0.5 - share / 2, u + 0.5 + wide / 2, 0.5 + share / 2])
  const n = [-(q[2] - p[2]) / long, 0, (q[0] - p[0]) / long]
  const d = [(q[0] - p[0]) / long, 0, (q[2] - p[2]) / long]
  const c = hue(0x16171a)
  const a = Math.atan2(d[2], d[0])
  const box = (e, w, h) => b.solid.block(add(e, n, 0.05), [w, h, 0.4], a, c)
  const mid = lerp(p, q, 0.5)
  box(up(mid, -rim), long + rim * 2, rim)
  box(up(mid, high), long + rim * 2, rim)
  box(add(p, d, -rim / 2), rim, high)
  box(add(q, d, rim / 2), rim, high)
  b.solid.face(add(q, n, -0.25), add(p, n, -0.25), up(add(p, n, -0.25), high), up(add(q, n, -0.25), high), c)
  if (!fine) return
  for (const h of [-rim * 0.5, high + rim * 0.5]) for (let i = 0; i <= long / 0.45; i++) bead(b.glow, ...add(up(add(p, d, i * 0.45), h), n, 0.28), 0.055, bulbLight)
}
// News in running lamps along a wall.
function runner(b, p, q, high, line) {
  const { v0, v1, long } = ticker(line)
  const wide = Math.hypot(q[0] - p[0], q[2] - p[2])
  face4(b.screens, p, q, high, [1.5, 1.5, 1.5], [0, 8 + v0, wide / high / long, 8 + v1])
}
function house(b, h, fine) {
  const { s, t, k, r, n, y, top, seed, style, paint: tint, theatre, shops } = h
  front(b, { s, t, k, n, foot: (d) => ground(d) + 4.7, top, seed, style, paint: tint, cut: 7 })
  const long = t - s
  const e = (d, m, hh) => {
    const p = edge(d, k, n(d) + m)
    p[1] = y + hh
    return p
  }
  const pair = (a, c, m, hh) => (k < 0 ? [e(a, m, hh), e(c, m, hh)] : [e(c, m, hh), e(a, m, hh)])
  // Shops at the foot, a band of signs above them.
  for (const { s: a, t: c, kind, name, play } of shops) {
    const [p, q] = pair(a, c, -0.02, 0)
    p[1] = q[1] = Math.min(ground(a), ground(c)) + 0.12
    shopfront(b, p, q, 4.6, kind, 1.05)
    // Signs are screwed to the front of their own shop: the street bends and the
    // houses step back, so a line of their own would run into the wall.
    const wall = Math.hypot(q[0] - p[0], q[2] - p[2])
    const out = [-(q[2] - p[2]) / wall, 0, (q[0] - p[0]) / wall]
    const hang = (text, high, foot, most, off, k) => {
      const w = Math.min(sign(text).wide * high, most) / wall / 2
      panel(b, text, ...[0.5 - w, 0.5 + w].map((f) => add(up(lerp(p, q, f), foot), out, off)), high, k)
    }
    hang(name, 1.25, 4.55, wall - 0.6, 0.17, 1.15)
    // The empty board over the doors of a theatre takes the name of the play.
    if (kind === 3) hang(play, 0.56, 3.6, wall * 0.8, 0.03, 0.75)
  }
  // Cornice line and roof edge.
  const [p, q] = pair(s, t, -0.25, top - y - 0.6)
  const m = lerp(p, q, 0.5)
  b.solid.block(m, [long, 0.7, 0.7], Math.atan2(q[2] - p[2], q[0] - p[0]), tint.map((v) => v * 0.8))
  // Screens flat on the wall.
  if (!theatre && r(8) < 0.8) {
    const w = Math.min(long - 2, 7 + 6 * r(9)),
      hh = w * (0.6 + 0.4 * r(10))
    const a = (s + t) / 2 - w / 2
    const [c, d] = pair(a, a + w, -0.7, 6.8 + 3 * r(11))
    if (c[1] + hh < top + 3) screen(b, c, d, hh, seed % panels, fine)
    if (top - y > 30) {
      const [c2, d2] = pair(a + 0.8, a + w - 0.8, -0.7, 8.6 + hh + 3 * r(11))
      if (c2[1] + hh * 0.8 < top + 4) screen(b, c2, d2, hh * 0.8, (seed + 5) % panels, fine)
    }
  }
}
function tower(b, [s, k, h, w, high, first], fine) {
  // Turned half towards the rider, on a frame that stands out from the house.
  const y = ground(s)
  const n = back(s, k)
  const foot = (d, m) => {
    const p = edge(d, k, m)
    p[1] = y + h
    return p
  }
  const reach = Math.min(w * 0.74, n - 0.9)
  const deep = Math.sqrt(w * w - reach * reach)
  const inner = foot(s, n - reach),
    outer = foot(s - deep * 0.55, n)
  const [p, q] = k < 0 ? [outer, inner] : [inner, outer]
  screen(b, p, q, high, first, fine)
  const c = hue(0x2a2d31)
  for (const f of [0.25, 0.75]) {
    const e = lerp(p, q, f)
    const w2 = foot(s + 3, n)
    for (const hh of [0.4, high - 0.4]) b.solid.tube([up(e, hh), [w2[0], e[1] + hh, w2[2]]], 0.07, c, 4)
  }
}
function marquee(b, [s, k, name, play], fine) {
  // The canopy of a theatre, bright on all sides, bulbs below.
  const n = back(s, k)
  const y = ground(s) + 3.75
  const half = 3.4,
    high = 1.15
  const at = (d, m, h = 0) => {
    const p = edge(s + d, k, m)
    p[1] = y + h
    return p
  }
  const m0 = 0.35
  const f = (d0, n0, d1, n1, text, kk) => {
    const [p, q] = [at(d0, n0), at(d1, n1)]
    panel(b, text, p, q, high, kk)
  }
  if (k < 0) {
    f(-half, n, -half, m0, name, 0.95)
    f(half, m0, half, n, name, 0.95)
    f(-half, m0, half, m0, play, 1.05)
  } else {
    f(-half, m0, -half, n, name, 0.95)
    f(half, n, half, m0, name, 0.95)
    f(half, m0, -half, m0, play, 1.05)
  }
  const under = [at(-half, m0), at(half, m0), at(half, n), at(-half, n)]
  b.solid.face(...(k < 0 ? under : [under[1], under[0], under[3], under[2]]), hue(0xe0c070, 0.5))
  b.solid.face(...(k < 0 ? [under[1], under[0], under[3], under[2]] : under).map((p) => up(p, high + 0.05)), hue(0x2c2926))
  const nx = fine ? 12 : 4,
    ny = fine ? 5 : 2
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) bead(b.glow, ...at(-half + (2 * half * i) / nx, m0 + 0.15 + ((n - m0 - 0.4) * j) / ny, -0.05), fine ? 0.055 : 0.09, bulbLight)
  for (const h of [0.02, high]) for (let i = 0; i <= nx * 2; i++) bead(b.glow, ...at(-half + (half * i) / nx, m0 - 0.05, h), fine ? 0.045 : 0.07, bulbLight)
}

// The house in the fork, with a prow of screens that the whole square looks at.
function prow(b, fine) {
  const { f, half, a } = wedge
  const y = f(0, 0, 0)[1]
  const left = f(-half, 0, 0),
    right = f(half, 0, 0)
  const paint = hue(0xb9a98c)
  const high = 41
  const side = (p, q, seed) => {
    const long = Math.hypot(q[0] - p[0], q[2] - p[2])
    const cols = Math.round(long / 2.5)
    b.facade.face(p, q, up(q, high), up(p, high), paint, 60 + seed, 0, 60 + seed + cols, high / 3.6)
  }
  const lane = edge(2290, 1, 4.4),
    other = f(half + 7, 0, 60)
  lane[1] = other[1] = y - 3
  const l = up(left, -3),
    r = up(right, -3)
  side(l, r, 0)
  // Its flank along the lane follows the theatres.
  side(edgeAt(2206, 1, 4.4, y - 3), l, 30)
  side(r, other, 60)
  b.roof.face(up(l, high), up(r, high), up(other, high), up(edgeAt(2290, 1, 4.4, y - 3), high), hue(0x55534e))
  // The front: entrance, a clock, three screens one above the other, a sign on top.
  const g = (i, h, d = -0.25) => f(i, h, d)
  shopfront(b, g(-half, 0.1, -0.05), g(half, 0.1, -0.05), 5, 3, 1.1)
  panel(b, 'OPEN ALL NIGHT', g(-4.2, 5.1), g(4.2, 5.1), 1.5, 1.2)
  screen(b, g(-5.9, 8.6, -0.8), g(5.9, 8.6, -0.8), 7.2, 1, fine)
  runner(b, g(-half - 0.3, 6.9, -0.5), g(half + 0.3, 6.9, -0.5), 1.15, 0)
  screen(b, g(-5.4, 16.8, -0.8), g(5.4, 16.8, -0.8), 10.6, 4, fine)
  screen(b, g(-4.6, 28.4, -0.8), g(4.6, 28.4, -0.8), 9, 11, fine)
  const { u0, u1, v0, v1 } = cutout('LORELEI')
  b.letters.face(g(-7.4, 41.8, 1), g(7.4, 41.8, 1), g(7.4, 45.6, 1), g(-7.4, 45.6, 1), [1.1, 1.1, 1.1], u0, v0, u1, v1)
  for (let i = -3; i <= 3; i++) b.solid.tube([g(i * 2.3, 40, 1.4), g(i * 2.3, 46, 1.4)], 0.07, hue(iron), 3)
  for (const k of [-1, 1]) {
    blade(b, k < 0 ? '|THEATRE' : '|HOTEL', g(k * half, 9, 0.6), [Math.cos(a) * k * 1.7, 0, Math.sin(a) * k * 1.7], 10.5, { deep: 0.4, k: 1.15 })
    if (fine) for (let i = 0; i < 40; i++) bead(b.glow, ...g(k * (half + 0.05), 6 + i * 0.85, -0.3), 0.08, bulbLight)
  }
}
const edgeAt = (s, k, n, y) => {
  const p = edge(s, k, n)
  p[1] = y
  return p
}

// ---------------------------------------------------------------- the street

function parked(b, from, to, fine) {
  for (const [k, a, c] of cabs)
    for (let s = a + 2.5; s + 2.4 <= c; s += 4.95) {
      if (s < from || s >= to) continue
      const i = Math.round(s)
      const r = rnd(i, k, 91)
      const turn = route(s).a + (rnd(i, k, 92) - 0.5) * 0.03
      const p = edge(s, k, 0.945)
      p[1] = ground(s)
      car(b, site(p, turn), r < 0.82 ? cab : [0x20262c, 0x6a231e, 0x3c4f5c][(r * 100) % 3 | 0], i, { fine, taxi: r < 0.82, lights: r < 0.5 ? 2 : 1, turn })
    }
}
function cabRow(b, fine) {
  const a = route(2135).a
  for (let i = 0; i < 6; i++) {
    const s = 2130.4 + i * 1.95
    const p = point(s, 0)
    p[1] = ground(s)
    const turn = a + Math.PI / 2 + (rnd(i, 4) - 0.5) * 0.06
    car(b, site(p, i % 2 ? turn : turn + Math.PI), cab, i, { fine, taxi: true, lights: 2, turn })
  }
  for (const k of [-1, 1]) if (fine) {
    board(b, 2119, 2127.6, k, { n: -0.012, h: 0.04, high: 0.36, repeat: 2.6, back: false })
  }
  // The front of the ramp that takes the landing.
  const s = row[1] + 0.01
  const { w, a: turn } = route(s)
  const [l, r] = [point(s, -w - 0.07), point(s, w + 0.07)]
  const high = l[1] - ground(s)
  const foot = (e) => [e[0], ground(s), e[2]]
  b.timber.face(foot(l), foot(r), r, l, hue(pine, 0.8), 0, 0, w, high / 1.5)
  const place = strip('chevrons')
  const off = [Math.sin(turn) * -0.03, 0, Math.cos(turn) * 0.03]
  b.print.face(add(up(foot(l), 0.35), off), add(up(foot(r), 0.35), off), add(up(foot(r), 1.05), off), add(up(foot(l), 1.05), off), [1.1, 1.1, 1.1], 0, place.v0, 0.85, place.v1)
  for (let i = 0; i <= 18; i++) bead(b.glow, ...add(up(lerp(l, r, i / 18), -0.1), off, 2), 0.05, bulbLight)
}
function steamStack(b, s, k, fine) {
  // A striped pipe over an open manhole, as the steam works put them up.
  const p = edge(s, k, 1.15)
  p[1] = ground(s)
  for (let i = 0; i < 6; i++) b.solid.tube([up(p, i * 0.42), up(p, i * 0.42 + 0.42)], 0.3 - i * 0.008, hue(i % 2 ? 0xf1ebdd : 0xe2571c), fine ? 14 : 6)
  vapour(b, up(p, 2.55), { size: 2.6, count: fine ? 10 : 4, seed: Math.round(s), color: [0.62, 0.44, 0.34], climb: 0.13 })
}
function trafficLight(b, s, k, fine) {
  const p = edge(s, k, 2.6)
  p[1] = ground(s) + 0.15
  const reach = edge(s, k, 0.2)
  const top = [reach[0], p[1] + 5.6, reach[2]]
  b.gloss.tube([p, up(p, 5.2), up(lerp(p, reach, 0.3), 5.6), top], [0.09, 0.07, 0.055, 0.045], hue(0x3d4a45), fine ? 7 : 4)
  const f = beside(s, k, 0.2)
  const y = top[1] - f(0, 0, 0)[1]
  b.solid.block(f(0, y - 1.05, 0), [0.32, 1.02, 0.24], route(s).a, hue(0xd89a1e))
  for (const [i, c] of [
    [0, [0.1, 0.9, 0.42]],
    [1, [0.16, 0.1, 0.02]],
    [2, [0.2, 0.03, 0.02]],
  ]) bulb(b.glow, f(0, y - 0.88 + i * 0.32, -0.13), 0.1, c, fine)
}
function hotDogs(b, s, k, fine) {
  const p = edge(s, k, 1.25)
  p[1] = ground(s)
  const f = site(p, route(s).a)
  b.gloss.block(f(0, 0.5, 0), [1.1, 0.75, 2.1], route(s).a, hue(0xc8ccd0))
  for (const j of [-0.7, 0.7]) b.solid.tube([f(-0.6, 0.35, j), f(0.6, 0.35, j)], 0.34, hue(iron), 12)
  b.solid.tube([f(0, 1.2, 0), f(0, 2.55, 0)], 0.03, hue(0xb8bcc0), 5)
  for (let i = 0; i < 8; i++) {
    const [c, d] = [i, i + 1].map((e) => (e * Math.PI) / 4)
    b.solid.face(f(Math.cos(d) * 1.3, 2.3, Math.sin(d) * 1.3), f(Math.cos(c) * 1.3, 2.3, Math.sin(c) * 1.3), f(0, 2.75, 0), f(0, 2.75, 0), hue(i % 2 ? 0xd8321f : 0xf5c33b))
  }
  const [a, c] = k > 0 ? [f(-0.56, 0.6, -0.95), f(-0.56, 0.6, 0.95)] : [f(0.56, 0.6, -0.95), f(0.56, 0.6, 0.95)]
  panel(b, 'HOT DOGS', k > 0 ? c : a, k > 0 ? a : c, 0.52, 1)
  bulb(b.glow, f(0, 2.05, 0), 0.1, bulbLight, fine)
  if (fine) vapour(b, f(0, 1.3, 0.4), { size: 0.9, count: 5, seed: 7, color: [0.5, 0.42, 0.34] })
}

// The way down: an iron railing around the stairwell and two globes that are half
// green and half white.
function entrance(b, fine) {
  const y = ground(2408) + 0.18
  const paintwork = hue(0x23503f)
  const at = (s, k, n, h) => edgeAt(s, k, n, h)
  for (const k of [-1, 1]) {
    // The wall of the stairwell.
    sweep(b.tile, 2404, 2432, k, [
      [0, (s) => route(s).y - 0.3],
      ...[0.3, 0.65, 1].map((f) => [0, (s) => route(s).y + f * (Math.min(y, route(s).y + 3.6) - route(s).y)]),
    ], { stride: fine ? 1.4 : 6, scale: 1.2, tint: hue(0xf2eee2), flat: true })
    frieze(b, 2414, 2432, k, 1.36, 0.34)
    sweep(b.stone, 2404, 2414, k, [
      [0, y - 0.05],
      [0, y + 0.22],
      [0.26, y + 0.22],
      [0.26, y - 0.1],
    ], { stride: 2, tint: hue(0xbab3a4) })
    for (let s = 2404; s <= 2414; s += 1.25) b.gloss.block(at(s, k, 0.13, y + 0.2), [0.05, 0.92, 0.05], route(s).a, paintwork)
    for (const h of [0.55, 1.12]) b.gloss.tube([at(2404, k, 0.13, y + h), at(2414, k, 0.13, y + h)], 0.032, paintwork, 5)
    for (const s of [2404, 2414]) {
      const p = at(s, k, 0.13, y + 0.2)
      b.gloss.tube([p, up(p, 1.65)], 0.06, paintwork, 7)
      globe(b.glow, ...up(p, 1.92), 0.21, [0.86, 1, 0.8])
      b.glow.tube([up(p, 1.7), up(p, 1.9)], [0.12, 0.213], [0.08, 0.75, 0.36], 10)
    }
  }
  // The edge of the street above the stairs, with the name.
  const s = 2412.4
  const w = route(s).w
  const [l, r] = [point(s, -w - 0.05), point(s, w + 0.05)]
  l[1] = r[1] = route(s).y + 3.12
  b.stone.face(l, r, [r[0], y + 0.18, r[2]], [l[0], y + 0.18, l[2]], hue(0xbab3a4))
  const c = lerp(l, r, 0.5)
  const d = [(r[0] - l[0]) / (2 * w), 0, (r[2] - l[2]) / (2 * w)]
  const off = [Math.sin(route(s).a) * -0.03, 0.04, Math.cos(route(s).a) * 0.03]
  const p = add(add(c, d, -0.82), off),
    q = add(add(c, d, 0.82), off)
  panel(b, 'SUBWAY', p, q, 0.44, 0.95)
  // The ceiling follows the stairs down.
  sweep(b.tile, 2412.4, 2432, 1, [
    [0, (e) => Math.min(y - 0.02, route(e).y + 3.12)],
    [(e) => -2 * route(e).w, (e) => Math.min(y - 0.02, route(e).y + 3.12)],
  ], { stride: 2, scale: 1.2, tint: hue(0xe9e4d6) })
  archway(b, 2432, spring, 3.12, 3.14)
  // Houses close the square behind the entrance.
  const g = site([...point(2404)].map((v, i) => (i === 1 ? ground(2404) : v)), route(2404).a)
  const n = 34,
    half = 22
  const [e, h] = [g(-half, -2, n), g(half, -2, n)]
  b.facade.face(e, h, up(h, 40), up(e, 40), hue(0xb7a58a), 300, 0, 318, 11)
  for (let i = 0; i < 6; i++) shopfront(b, g(-half + (i * 2 * half) / 6, 0.1, n - 0.05), g(-half + ((i + 1) * 2 * half) / 6, 0.1, n - 0.05), 4.8, [0, 3, 1, 3, 2, 0][i], 1.05)
  screen(b, g(-14, 8, n - 0.8), g(-2, 8, n - 0.8), 9, 3, fine)
  screen(b, g(1.5, 8, n - 0.8), g(15.5, 8, n - 0.8), 13, 5, fine)
  screen(b, g(-13, 19.4, n - 0.8), g(-3, 19.4, n - 0.8), 10, 1, fine)
  panel(b, 'MIRABEL', g(-4.6, 5.2, n - 0.6), g(4.6, 5.2, n - 0.6), 2.2, 1.15)
}

export function* square(b, start, end, fine) {
  const inside = (s) => s >= start && s < end
  const within = (a, c, draw) => {
    const [p, q] = [Math.max(start, a), Math.min(end, c)]
    if (q - p > 0.01) draw(p, q)
  }
  within(begin, finish, (p, q) => roadway(b, p, q, fine))
  if (fine) paint(b, start, end)
  yield
  for (const h of houses) if (inside(h.s)) {
    house(b, h, fine)
    yield
  }
  for (const t of towers) if (inside(t[0])) {
    tower(b, t, fine)
    yield
  }
  for (const [s, k, name, , high, foot] of blades) if (inside(s)) {
    const wide = Math.min(high / 6, back(s, k) - 0.8)
    const p = edgeAt(s, k, back(s, k), ground(s) + foot),
      q = edge(s, k, back(s, k) - wide)
    blade(b, '|' + name, p, [q[0] - p[0], 0, q[2] - p[2]], high, { deep: 0.36, k: 1.15 })
  }
  yield
  for (const m of marquees) if (inside(m[0])) {
    marquee(b, m, fine)
    yield
  }
  if (inside(2190)) {
    prow(b, fine)
    yield
  }
  parked(b, start, end, fine)
  yield
  if (inside(2130)) cabRow(b, fine)
  yield
  for (const [k, a, c] of [
    [1, 2144, 2205],
    [-1, 2164, 2232],
    [1, 2206, 2300],
    [-1, 2257, 2301],
    [1, 2303, 2361],
    [-1, 2346, 2404],
    [1, 2394, 2404],
  ])
    within(a, c, (p, q) => {
      barrier(b, p, q, k, { fine, every: k > 0 && a === 2144 ? 1 : 3, name: k > 0 && a === 2144 ? 'chevrons' : undefined })
    })
  yield
  // Where no cars are parked the crowd comes up to the barriers. Those at the
  // landing are seen from the air first.
  for (const k of [-1, 1])
    for (const [a, c, above] of [
      [2026, 2040, true],
      [2040, 2060, true],
      [2060, 2080, true],
      [2080, 2400, false],
    ]) {
      within(a, c, (p, q) => {
        const deep = back((p + q) / 2, k) - 3
        const rows = Math.min(fine ? 3 : 2, Math.max(1, Math.round(deep / 1.3)))
        crowds(b, p, q, k, 2.7, { fine, rows, h: 0.15, thin: 0.12, above, turn: above ? 0 : 0.62 })
      })
      yield
    }
  for (const [k, a, c] of [
    [1, 2146, 2204],
    [-1, 2166, 2232],
    [1, 2208, 2300],
    [-1, 2258, 2300],
    [1, 2306, 2360],
    [-1, 2348, 2402],
  ]) within(a, c, (p, q) => crowds(b, p, q, k, 0.5, { fine, rows: 2, thin: 0.1, turn: 0.62 }))
  yield
  for (const [s, k] of stacks) if (inside(s)) steamStack(b, s, k, fine)
  for (const [s, k] of [[2044, 1], [2162, -1], [2206, 1], [2294, -1], [2356, 1]]) if (inside(s)) trafficLight(b, s, k, fine)
  if (inside(2303)) hotDogs(b, 2303, 1, fine)
  if (inside(2096.4)) hotDogs(b, 2096.4, 1, fine)
  yield
  // Lights across the street of theatres.
  for (let s = 2216; s < 2292; s += 12) if (inside(s)) bulbs(b, up(edgeAt(s, -1, 5.2, ground(s)), 8.5), up(edgeAt(s + 3, 1, 4.2, ground(s)), 8.2), { dip: 0.9, gap: 0.45, fine, r: 0.06 })
  if (inside(2404)) {
    within(2404, 2444, () => steps(b, b.stone, ...stairs, { fine, tint: hue(0xb9b4a8), nose: 0xe8b93a }))
    entrance(b, fine)
  }
}
