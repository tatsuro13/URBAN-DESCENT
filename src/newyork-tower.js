import { hue, up } from './kit.js'
import { awake, bay, lantern, lime, parapet, plinth, wallBay } from './newyork-bay.js'
import { bead, bulb, bust, cover, lid, person, tier } from './newyork-parts.js'
import { shine } from './newyork-light.js'
import {
  amberLight,
  blueLight,
  board,
  barrier,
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
import { beside, edge, gapAt, level, point, route, site, street } from './newyork-plan.js'
import { rnd, smooth } from './utils.js'

// The first stretch: down the terraces of a stepped tower, off its shoulder on a
// buttress and down a copper roof to the first jump.
const last = 296
const leap = 378
// The start stands on a scaffold. Behind its foot the first terrace goes on level.
const foot = 16,
  back = -12.2
const ground = (s) => route(Math.max(foot, s)).y
const drop = (s) => ground(s) - route(s).y
// Where the terrace is wide enough for spectators.
const wide = (s) => {
  const north = smooth(124, 128, s) * smooth(172, 166, s),
    west = smooth(256, 262, s) * smooth(295, 289, s)
  return 2.9 * Math.max(smooth(54, 47, s), north, west)
}
const aside = (s, k) => (k > 0 ? wide(s) : 0)
const piers = (function () {
  const list = []
  for (let s = -8.4; s < 334; s += 8.4) if (!gapAt(s) && !gapAt(s + 0.6) && !gapAt(s - 0.6)) list.push(s)
  return list
})()
// Work lamps under the scaffold of the start: distance and height above its foot.
const hung = [[-9, 4.4], [-4, 4], [1, 3.7], [5.6, 2.6]]
// The parapet of the outer side, and from 296 m on the one on the left as well.
const sides = (s) => (s > last + 4 ? [-1, 1] : [1])

export function towerLamps() {
  // The floodlights are painted straight onto the piers; what they throw on the
  // paving comes from here.
  for (let s = -8; s < last; s += bay) {
    if (gapAt(s)) continue
    shine(edge(s + 0.65, -1, -0.3, 1), 'bulb', 0.5, 5.5, 0.9)
    // Lit windows lay their light on the terrace.
    if (awake(Math.round(s / bay), 0)) shine(edge(Math.min(last, s + 2.7), -1, 0.25, 2.5), 'candle', 2.1, 7, 1.1)
  }
  for (const s of piers)
    for (const k of sides(s)) shine(edge(s, k, 0.05 + aside(s, k), drop(s) + 1.62), 'bulb', 1.5, 9, 0.6)
  for (const [s, h] of hung) shine(level(s, 1, -1.2, ground(s) + h), 'bulb', 6, 10, 0.8)
  // The floodlit wall throws some light on the first spectators, who stand in the
  // very first picture and have their lanterns behind them.
  for (const s of [19.6, 24, 29]) shine(edge(s, 1, -0.7, 3.2), 'bulb', 3.4, 6.5, 0.8)
  markLamps(17, leap - 2, 0.2)
  for (let s = 1; s < 16; s += 2) for (const k of [-1, 1]) shine(edge(s, k, -0.15, 0.6), k < 0 ? 'gold' : 'blue', 0.7, 4, 0.5)
  for (let s = 337; s < leap; s += 2.5) for (const k of [-1, 1]) shine(edge(s, k, -0.15, 0.62), k < 0 ? 'gold' : 'blue', 0.62, 4.5, 0.5)
  // The glass roof lights up the well from below.
  for (const s of [146, 150, 154]) shine(point(s, 0, -4.6 - (s - 142) * 0.1), 'bulb', 14, 16, 2.2)
  shine(point(3, 0, 4), 'white', 3, 12, 1)
}

// The outer face of the terrace falls to narrow ledges, one below the other, and
// then straight down to the street.
function abyss(b, s, t, k) {
  const y = ground((s + t) / 2)
  const first = Math.floor((y - 11) / 5) * 5
  const n0 = 3.4,
    n1 = 5.8,
    n2 = 8.4
  const base = street(route(s).z)
  const seed = Math.round(s) + 40
  const style = 0
  const p = (r, n, h) => level(r, k, n, h)
  // Outer faces look away from the lane. `top` may follow the fall of the terrace.
  const wall = (n, h0, top) => {
    const [a, c] = k > 0 ? [t, s] : [s, t]
    const e = p(c, n, h0),
      f = p(a, n, h0)
    const long = Math.hypot(f[0] - e[0], f[2] - e[2])
    const u = style * 2048 + 60 + (seed * 3) % 1500,
      cols = Math.max(1, Math.round(long / 2.5))
    const out = [(e[2] - f[2]) / long, 0, (f[0] - e[0]) / long]
    const at = ([x, , z], h, over) => b.facade.vertex([x, h, z], out, hue(0xb7a88a), u + over * cols, (h - base) / 3.6)
    const o = at(e, h0, 0)
    at(f, h0, 1)
    at(f, top(a), 1)
    at(e, top(c), 0)
    b.facade.index.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  const ledge = (n, m, h) => {
    const c = [p(s, n, h), p(t, n, h), p(t, m, h), p(s, m, h)]
    b.roof.face(...(k > 0 ? [c[1], c[0], c[3], c[2]] : c), hue(0x77716a), s / 3, n / 3, t / 3, m / 3)
    // A step where the next ledge lies lower.
    b.stone.face(p(t, n, h - 6), p(t, m, h - 6), p(t, m, h), p(t, n, h), hue(lime, 0.4))
    b.stone.face(p(s, m, h - 6), p(s, n, h - 6), p(s, n, h), p(s, m, h), hue(lime, 0.4))
  }
  wall(n0, first, (r) => ground(r) - 1.9)
  ledge(n0, n1, first)
  wall(n1, first - 24, () => first + 1)
  ledge(n1, n2, first - 24)
  wall(n2, base, () => first - 23)
}

function telescope(b, s) {
  const f = beside(s, 1, wide(s) - 0.62)
  b.gloss.tube([f(0, 0, 0), f(0, 0.08, 0), f(0, 0.12, 0), f(0, 1.1, 0)], [0.17, 0.16, 0.05, 0.045], hue(0x3c5a55), 8)
  b.gloss.tube([f(-0.24, 1.24, 0), f(0.02, 1.26, 0), f(0.34, 1.33, 0)], [0.1, 0.12, 0.1], hue(0x8f9a98), 8)
  b.gloss.block(f(0, 1.05, 0), [0.16, 0.22, 0.16], route(s).a, hue(0x3c5a55))
}

export function* tower(b, start, end, fine) {
  const from = Math.max(start, back),
    to = Math.min(end, leap)
  const clip = (a, c) => [Math.max(from, a), Math.min(to, c)]
  const within = (a, c, draw) => {
    const [p, q] = clip(a, c)
    if (q - p > 0.01) draw(p, q)
  }
  // --- ground
  within(back, foot, (p, q) => planks(b, p, q, { fine }))
  const slab = (s, j) => 0.8 + 0.3 * rnd(Math.floor(s / 1.3), j, 2)
  const paved = (p, q) => deck(b.paving, p, q, { stride: fine ? 1 : 5, cols: fine ? 4 : 1, tint: hue(0xf4e6cc), shade: fine ? slab : undefined })
  within(foot, 100, paved)
  within(100, 122, (p, q) => steps(b, b.paving, p, q, { fine, tint: hue(0xf0e2c8), nose: 0xd8b36a }))
  within(122, 136, paved)
  within(136, 142, (p, q) => planks(b, p, q, { fine }))
  within(157, 163, (p, q) => planks(b, p, q, { fine }))
  within(163, 232, paved)
  within(232, 256, (p, q) => steps(b, b.paving, p, q, { fine, tint: hue(0xf0e2c8), nose: 0xd8b36a }))
  within(256, 336, paved)
  within(336, leap, (p, q) => planks(b, p, q, { fine }))
  yield
  // --- the wall on the left, bay by bay
  // They are counted in whole numbers, or one of them would stand in two blocks.
  for (let i = Math.ceil((from + 8) / bay - 1e-6); i * bay - 8 < Math.min(to, last) - 1e-6; i++) {
    wallBay(b, i * bay - 8, last, fine)
    if (fine) yield
  }
  within(back, last, (p, q) => plinth(b, p, q, fine))
  yield
  // --- the open side
  for (const k of [-1, 1]) {
    const a = k > 0 ? back : last
    within(a, 336, (p, q) => {
      parapet(b, p, Math.min(q, 142), k, wide, fine, ground)
      parapet(b, Math.max(p, 157), q, k, wide, fine)
      if (k > 0) {
        if (fine) deckBeside(b, Math.max(p, foot), q)
        for (let s = p; s < q; s += 8) if (!gapAt(s + 4) && s < last) abyss(b, s, Math.min(s + 8, q), 1)
      }
    })
    yield
  }
  for (const s of piers)
    if (s >= from && s < to) for (const k of sides(s)) lantern(b, s, k, aside(s, k), fine, drop(s))
  yield
  for (const [p, q] of [
    [20, 34.5],
    [40, 47.3],
    [128, 140.1],
    [159, 168.7],
    [262, 276.5],
    [281, 290.7],
  ])
    within(p, q, (a, c) => {
      barrier(b, a, c, 1, { fine })
      crowds(b, a, c, 1, 0.5, { fine, rows: 2, turn: 0.62 })
    })
  if (fine) for (const s of [30, 44, 132, 164, 270, 284]) if (s >= from && s < to) telescope(b, s)
  // The opening picture sees the first ones from behind and from above, where the
  // photographs are thin strips. So those along the parapet have a body.
  if (fine)
    for (const [a, c] of [[20.6, 34], [40.5, 47]])
      for (let s = a, i = Math.round(a); s < c; s += 0.46, i++) {
        if (s < from || s >= to || rnd(i, 71) < 0.12) continue
        const at = edge(s + 0.2 * rnd(i, 72), 1, 1.55 + 1.05 * (i % 2 ? rnd(i, 73) * 0.3 : 0.6 + rnd(i, 73) * 0.4), 0)
        const turn = route(s).a - Math.PI * (0.25 + 0.4 * rnd(i, 74))
        if (rnd(i, 75) < 0.2) person(b.solid, site(at, turn), 500 + i)
        else bust(b.solid, at, turn, 500 + i, true)
      }
  yield
  within(back, foot, (p, q) => {
    scaffold(b, p, q, fine)
    startRamp(b, p, q, fine)
  })
  within(140, 159, () => well(b, fine))
  within(296, leap, (p, q) => shoulder(b, p, q, fine))
  mark(b, Math.max(from, 17), Math.min(to, 336), 0.2, 0.03, 5, fine)
}

// Paving between the barriers and the parapet.
function deckBeside(b, from, to) {
  sweep(b.paving, from, to, 1, [[0, (s) => route(s).y - 0.02], [(s) => wide(s) + 0.05, (s) => route(s).y - 0.02]].reverse().map((e) => e), { stride: 1.4, tint: hue(0xe6d8be) })
}

// Glowing rails along timber boards: the way down from the start.
function rails(b, from, to, high, fine) {
  for (const k of [-1, 1]) {
    sweep(b.timber, from, to, k, [
      [0, -0.25],
      [0, high],
      [0.07, high],
      [0.07, -0.5],
    ], { stride: fine ? 1.2 : 6, tint: hue(pine, 0.8), scale: 1.6 })
    sweep(b.glow, from, to, k, [
      [-0.004, high - 0.075],
      [-0.004, high - 0.035],
    ], { stride: fine ? 2 : 6, tint: k < 0 ? amberLight : blueLight })
    if (fine) for (let s = Math.ceil(from / 2) * 2; s < to; s += 2) b.solid.block(edge(s, k, 0.13, -1.2), [0.09, high + 1.2, 0.09], route(s).a, hue(0x4d4438))
  }
}
// The first terrace, and on it the scaffold that carries the start.
function scaffold(b, from, to, fine) {
  const cols = fine ? 6 : 1,
    rows = fine ? 5 : 1
  const stride = fine ? 1.2 : 6
  const floor = Array.from({ length: cols + 1 }, (_, i) => {
    const t = i / cols
    return [(s) => (wide(s) + 0.05) * (1 - t) - (2 * route(s).w + 0.1) * t, (s) => ground(s) - 0.02]
  })
  sweep(b.paving, from, to, 1, floor, { stride, tint: hue(0xe6d8be) })
  const wall = Array.from({ length: rows + 1 }, (_, i) => {
    const t = i / rows
    return [0.03, (s) => (ground(s) - 0.1) * (1 - t) + (route(s).y - 0.3) * t]
  })
  sweep(b.stone, from, to, -1, wall, { stride, tint: hue(lime, 0.62) })
  // The end of the terrace towards the west, down to the roof of the wing below.
  const [low, high] = [-21, ground(from) + 0.3]
  const end = [[-8.6, low], [3.4, low], [3.4, high], [-8.6, high]].map(([n, y]) => level(from, 1, n, y))
  b.stone.face(...end, hue(lime, 0.4), 0, 0, 4.6, 5)
  const steel = hue(0x6d7378),
    bar = (p, q, r = 0.05) => b.solid.tube([p, q], r, steel, fine ? 5 : 3)
  const step = fine ? 2 : 4
  const sideways = [0.16, 0.1 - 2 * route(from).w]
  for (let s = Math.ceil(from / step) * step; s < to - 1; s += step) {
    const top = route(s).y - 0.12,
      low = ground(s)
    const t = Math.min(s + step, to - 0.6),
      next = route(t).y - 0.12
    for (const n of sideways) {
      const at = (r, y) => level(r, 1, n, y)
      bar(at(s, low), at(s, top))
      b.solid.block(at(s, low), [0.3, 0.05, 0.3], route(s).a, hue(0x4d4438))
      // The ledgers end where the lane above comes down to them.
      const reach = (y) => Math.min(t, s + (step * (top - y)) / Math.max(0.01, top - next))
      for (let y = low + 2; y < top - 0.3; y += 2) bar(at(s, y), at(reach(y), y), 0.035)
      if (next - low > 1.1) bar(at(s, low + 0.1), at(t, Math.min(next, low + 4)), 0.03)
    }
    for (let y = low + 2; y < top; y += 2) bar(...sideways.map((n) => level(s, 1, n, y)), 0.035)
  }
  for (const [s, h] of hung) {
    if (s < from || s >= to) continue
    const p = level(s, 1, -1.2, ground(s) + h)
    if (fine) b.solid.tube([[p[0], route(s).y - 0.1, p[2]], up(p, 0.1)], 0.012, hue(iron), 3)
    bulb(b.glow, p, 0.11, bulbLight, fine)
  }
  // Those who came early have the first terrace to themselves. They keep to the
  // parapet: right beside the lane riders would see how simple they are.
  if (!fine) return
  for (let i = 0; i < 15; i++) {
    const s = -4 + 14 * rnd(i, 61),
      n = 1.5 + 1.1 * rnd(i, 62)
    const turn = Math.PI * (0.35 + 0.9 * rnd(i, 63))
    if (s > from && s < to) person(b.solid, site(level(s, 1, n, ground(s)), turn), 300 + i)
  }
}
function startRamp(b, from, to, fine) {
  rails(b, from, to, 0.62, fine)
  if (from > 0) return
  // The podium behind the gate of the start, with the clock of the race.
  const w = route(0).w
  for (const k of [-1, 1]) {
    const at = beside(0.2, k, 0.12)
    b.solid.block(at(0, -0.4, 0), [0.16, 4, 0.16], route(0).a, hue(iron))
    b.glow.block(at(0, 0.2, 0.1), [0.05, 3.1, 0.02], route(0).a, k < 0 ? amberLight : blueLight)
  }
  const l = point(0.2, -w - 0.24, 3.2),
    r = point(0.2, w + 0.24, 3.2)
  b.solid.tube([l, r], 0.08, hue(iron), 6)
  bulbs(b, up(l, 0.12), up(r, 0.12), { dip: 0, gap: 0.2, wire: false, fine })
}

// Between two terraces the tower opens: a light well with a glass roof that glows
// from the hall below.
function well(b, fine) {
  const lip = 142,
    land = 157
  const deep = route(land).y - 7
  const right = 3.3
  const at = (s, side, h) => {
    const p = point(s, side)
    p[1] = h
    return p
  }
  const w0 = route(lip).w
  const l = -w0 - 0.02,
    r = w0 + right
  // End walls below the lip and the landing.
  const yl = route(lip - 0.01).y,
    yr = route(land + 0.01).y
  b.stone.face(at(lip, r, deep - 2), at(lip, l, deep - 2), at(lip, l, yl - 0.02), at(lip, r, yl - 0.02), hue(lime, 0.8), 0, 0, 2.4, 4)
  b.stone.face(at(land, l, deep - 2), at(land, r, deep - 2), at(land, r, yr - 0.02), at(land, l, yr - 0.02), hue(lime, 0.95), 0, 0, 2.4, 3)
  // The gabled roof of glass, its ridge below the flight.
  const ridge = deep + 2.1
  const mid = (l + r) / 2
  const n = fine ? 6 : 1
  for (let i = 0; i < n; i++) {
    const s = lip + ((land - lip) * i) / n,
      t = lip + ((land - lip) * (i + 1)) / n
    b.glass.face(at(s, mid, ridge), at(s, r, deep), at(t, r, deep), at(t, mid, ridge), [1.1, 1, 0.9], 0, s, 3.4, t)
    b.glass.face(at(s, l, deep), at(s, mid, ridge), at(t, mid, ridge), at(t, l, deep), [1.1, 1, 0.9], 0, s, 3.4, t)
    if (fine) for (const side of [l, mid, r]) b.solid.tube([at(s, side, side === mid ? ridge + 0.03 : deep + 0.03), at(t, side, side === mid ? ridge + 0.03 : deep + 0.03)], 0.06, hue(0x39413d), 4)
  }
  // The wall of the tower goes on down to the glass.
  for (let s = lip; s < land; s += 3) b.stone.face(at(s, l, deep - 1), at(s + 3, l, deep - 1), at(s + 3, l, route(s + 3).y + 0.95), at(s, l, route(s).y + 0.95), hue(lime, 0.8), s / 2.6, 0, (s + 3) / 2.6, 3)
  const ground = street(route(150).z)
  b.facade.face(at(land, r, ground), at(lip, r, ground), at(lip, r, deep), at(land, r, deep), hue(0xb7a88a), 60, 0, 66, (deep - ground) / 3.6)
}

// The way off the tower: a masonry bridge, then a steep roof of old copper.
function shoulder(b, from, to, fine) {
  const seam = fine ? 0.6 : 6
  const copper = 0x6fae9a
  for (const k of [-1, 1]) {
    const [p, q] = [Math.max(from, last), Math.min(to, 336)]
    if (q > p) {
      sweep(b.stone, p, q, k, [
        [0.4, (s) => route(s).y - 1.2],
        [0.55, (s) => route(s).y - 1.4],
        [0.55, -92],
      ], { stride: fine ? 2 : 6, tint: hue(lime, 0.42) })
    }
    const [m, o] = [Math.max(from, 334), to]
    if (o > m) {
      for (let s = m; s < o - 0.01; s += seam) {
        const t = Math.min(s + seam, o)
        const g = (r, n) => edge(r, k, n, -0.18 - n * 0.42)
        const c = hue(copper, 0.66 + 0.3 * rnd(Math.round(s / 0.6), k + 2))
        const e = [g(s, 0.1), g(t, 0.1), g(t, 8), g(s, 8)]
        b.solid.face(...(k > 0 ? [e[1], e[0], e[3], e[2]] : e), c)
        if (fine) {
          const f = [g(s, 0.1), g(s, 8)]
          b.solid.face(...(k > 0 ? [f[0], f[1], up(f[1], 0.06), up(f[0], 0.06)] : [f[1], f[0], up(f[0], 0.06), up(f[1], 0.06)]), hue(copper, 0.95))
        }
      }
      sweep(b.solid, m, o, k, [
        [8, (s) => route(s).y - 3.54],
        [8.2, (s) => route(s).y - 3.4],
        [8.3, (s) => route(s).y - 3.9],
      ], { stride: 6, tint: hue(copper, 0.5) })
    }
  }
  if (to > 336) {
    rails(b, Math.max(from, 336), to, 0.6, fine)
    if (fine && to >= 372) for (const k of [-1, 1]) board(b, 366, 377, k, { h: 0.1, high: 0.46, n: -0.012, repeat: 1.4, back: false })
  }
  if (from > 320 || to <= 320) return
  // The body of this wing, with its front over the first canyon.
  const lip = route(leap - 0.01)
  const box = { ground: street(-190), seed: 71, style: 0, paint: hue(0xb7a88a), near: true }
  tier(b.facade, [lip.x - 13, lip.x + 13], [lip.z, lip.z + 52], street(-190), lip.y - 4, box)
  lid(b.solid, [lip.x - 13, lip.x + 13], [lip.z, lip.z + 52], lip.y - 4, hue(0x3d4a45))
  const [w] = [route(leap - 0.01).w]
  const f = (side, h) => {
    const p = point(leap - 0.02, side)
    p[1] = lip.y + h
    return p
  }
  b.stone.face(f(w + 8, -4), f(-w - 8, -4), f(-w - 0.1, -0.1), f(w + 0.1, -0.1), hue(lime, 0.7), 0, 0, 5, 1.4)
  // The next wing below the buttress.
  tier(b.facade, [-62, 30], [-190, -140], street(-160), -92, { ...box, seed: 72 })
  lid(b.solid, [-62, 30], [-190, -140], -92, hue(0x34322f))
}

// The tower above and below the terraces, seen from everywhere.
export function towerBody(out) {
  const ground = street(-60)
  const spec = { ground, seed: 7, style: 0, paint: hue(0xc9b793), near: true, warm: [1, 0.72, 0.38] }
  const add3 = (xs, zs, y0, y1, flood, seed) => {
    tier(out.close, xs, zs, y0, y1, { ...spec, flood, seed })
    cover(out.tops, xs, zs, y1, hue(0x4a4844))
  }
  add3([-40, 66], [-128, -10], ground, -20, 0, 7)
  add3([4, 60], [-112, -16], -30, 58, 0.9, 8)
  add3([11, 53], [-104, -24], 58, 104, 1.1, 9)
  add3([18, 46], [-92, -36], 104, 138, 1.7, 10)
  add3([24, 40], [-78, -50], 138, 158, 2.6, 11)
  out.solid.tube([[32, 158, -64], [32, 170, -64], [32, 176, -64], [32, 214, -64]], [6.5, 3, 0.8, 0.16], hue(0x7fa896), 10)
  bead(out.glow, 32, 214, -64, 0.9, [1, 0.09, 0.05])
  for (const [y, w, d] of [
    [58, 28, 48],
    [104, 21, 40],
    [138, 14, 28],
  ])
    for (const i of [-1, 0, 1]) for (const j of [-1, 1]) {
      bead(out.glow, 32 + i * w, y + 1.4, -64 + j * d, 0.5, bulbLight)
      bead(out.glow, 32 + j * w, y + 1.4, -64 + i * d, 0.5, bulbLight)
    }
}
