import { hue, lerp, up } from './kit.js'
import { bulb, lid, tank, tier } from './newyork-parts.js'
import { cab, car, sideTrack, trackFork } from './newyork-cars.js'
import { shine } from './newyork-light.js'
import { armLamp, board, bulbLight, crowds, iron, mark, markLamps, panel, pine, planks, redLight, sweep, vapour } from './newyork-lane.js'
import { bar, laced, on, plateGirder } from './newyork-steel.js'
import { crown, hungSign, wall, wallSign } from './newyork-houses.js'
import { beside, edge, gapAt, nearest, point, route, site, street } from './newyork-plan.js'
import { poster } from './newyork-signs.js'
import { rnd, smooth } from './utils.js'

// The elevated railway: the race runs between the rails of the right-hand track,
// house fronts pass on both sides at the height of their windows and the street
// lies one storey below.
const line = [1623, 2000]
const station = [1754, 1796]
const gap = [1840, 1857]
const near = 4.7,
  far = 8.1
// The fronts on the left stand behind the second track, until it leaves.
const backLeft = (s) => 0.4 + (far - 0.4) * smooth(1604, 1622, s) + (near - far) * smooth(1902, 1934, s)
const backRight = (s) => 0.4 + (near - 0.4) * smooth(1600, 1616, s)
const bridgeGreen = 0x4f7d6a
const stones = [0xc4b69c, 0xd8c7ab, 0xbdb4a4]
// Bare brick in several colours, and brick under old paint.
const bricks = [
  [0.95, 0.9, 0.84],
  [1.1, 1.5, 1.35],
  [0.72, 0.76, 0.74],
  [1.3, 2.2, 2.4],
  [0.7, 1.4, 1.42],
  [1, 1.15, 1.05],
]

const fronts = []
for (const k of [-1, 1]) {
  const ranges = k < 0 ? [[1606, 1884], [1924, 1966]] : [[1606, 1840], [1856, 1962]]
  for (const [a, z] of ranges) {
    let s = a,
      i = 0
    while (s < z - 0.1) {
      const own = Math.round(s * 3)
      const r = (n) => rnd(own, k, n + 800)
      const long = 9 + 8 * r(1)
      const t = z - s - long < 6 ? z : s + long
      const y = route((s + t) / 2).y
      const stone = r(3) < 0.35
      fronts.push({
        s,
        t,
        k,
        i: i++,
        seed: Math.round(s * 5) + k * 3,
        n: k < 0 ? backLeft : backRight,
        top: Math.round((y + 4.5 + 9 * r(2) + (r(8) < 0.2 ? 9 : 0)) * 2) / 2,
        foot: (d) => street(route(d).z) + 4.4,
        paint: stone ? hue(stones[(r(4) * 3) | 0], 0.75 + 0.3 * r(5)) : bricks[(i * 5 + (k > 0 ? 3 : 0) + ((r(4) * 2) | 0)) % 6].map((v) => v * (0.75 + 0.3 * r(5))),
        kit: stone ? 'stone' : 'brick',
        scale: stone ? 2.6 : 1.05,
        style: stone ? 0 : 1,
        lit: 0.5,
        size: r(6) < 0.4 ? [1.5, 1.9] : [1.25, 1.75],
        pitch: 2.5 + 0.7 * r(7),
        clear: -7,
        reach: 9,
        r,
      })
      s = t
    }
  }
}
const deckLamps = []
for (let s = 1632; s < 1990; s += 15) if (!gapAt(s) && !(s > station[0] - 4 && s < station[1] + 2)) deckLamps.push(s)
const signals = [
  [1662, 'green'],
  [1726, 'green'],
  [1822, 'red'],
  [1872, 'green'],
  [1968, 'red'],
]
const signs = [
  ['|HOTEL', 1636, 1, 'red'],
  ['|BALLROOM', 1668, -1, 'bulb'],
  ['|DANCE', 1697, 1, 'pink'],
  ['|STEAKS', 1716, -1, 'red'],
  ['|MIRABEL', 1741, 1, 'bulb'],
  ['|DINER', 1804, 1, 'cyan'],
  ['|LORELEI', 1826, -1, 'gold'],
  ['|JAZZ', 1866, 1, 'blue'],
  ['|PARKING', 1894, 1, 'green'],
  ['|TANGO', 1943, -1, 'gold'],
  ['|THEATRE', 1948, 1, 'red'],
]
const back = (s, k) => (k < 0 ? backLeft(s) : backRight(s))

// The street that crosses below the missing span, seen in flight on the right.
export const crossing = 1848.5
export function railLamps() {
  for (const n of [4, 13, 22]) {
    const p = edge(crossing, 1, n)
    p[1] = street(p[2]) + 5.5
    shine(p, 'sodium', 34, 20, 2)
  }
  for (const s of deckLamps) shine(edge(s, 1, 0.1, 3.3), 'sodium', 8.5, 12, 0.9)
  for (let s = station[0] + 2; s < station[1]; s += 4.6) shine(edge(s, 1, 1.4, 3.5), 'bulb', 8, 10, 0.9)
  for (const [, s, k, tone] of signs) for (const h of [2.5, 6]) shine(edge(s, k, back(s, k) - 0.8, h), tone, 7, 13, 1.4)
  for (const [s, tone] of signals) shine(edge(s, 1, -0.05, 3.1), tone, 1.6, 6, 0.6)
  markLamps(1626, 1996, 0.82, 0.04, 4, 0.3)
  // Shops and street lamps below light up the feet of the houses.
  for (let s = 1612; s < 2000; s += 13)
    for (const k of [-1, 1]) {
      const p = edge(s, k, Math.max(1, back(s, k) - 2.4))
      p[1] = street(p[2]) + 3.4
      shine(p, rnd(s, k, 2) < 0.7 ? 'sodium' : 'bulb', 16, 14, 1.5)
    }
}

// Shops in a row at the foot of the houses, one picture for each.
export function shopfront(b, p, q, high, i, k = 1) {
  const [x, y] = [i % 2, ((i / 2) | 0) % 2]
  const e = 0.004
  b.shop.face(p, q, up(q, high), up(p, high), [k, k, k], x / 2 + e, (1 - y) / 2 + e, (x + 1) / 2 - e, (2 - y) / 2 - e)
}

function rails(b, from, to, fine) {
  planks(b, from, to, { fine, tint: 0x8d7458, wide: 0.27, rim: 0.02 })
  // Steel shines between the boards: two lines that lead into the distance.
  const top = 0.014
  for (const x of [-0.72, 0.72])
    sweep(b.gloss, from, to, 1, [
      [(s) => x - 0.036 - route(s).w, (s) => route(s).y + top],
      [(s) => x + 0.036 - route(s).w, (s) => route(s).y + top],
    ], { stride: fine ? 2 : 10, tint: hue(0xc6cbd0, 0.9) })
  for (const k of [-1, 1]) {
    const lay = (p, q) => plateGirder(b, p, q, k, { fine, paint: bridgeGreen })
    if (k > 0 && from < station[1] && to > station[0]) {
      lay(from, Math.min(to, station[0]))
      lay(Math.max(from, station[1]), to)
    } else lay(from, to)
  }
}

// The second track with its own girder, columns and cross beams down to the street.
function secondTrack(b, from, to, fine) {
  const at = (s, x, h) => {
    const { p, a } = sideTrack(s)
    return [p[0] + Math.cos(a) * x, p[1] + h, p[2] + Math.sin(a) * x]
  }
  const across = (s) => {
    const { a } = sideTrack(s)
    return [Math.cos(a), 0, Math.sin(a)]
  }
  const step = fine ? 2.5 : 10
  const paint = hue(bridgeGreen, 0.95)
  for (let s = from; s < to - 0.01; s += step) {
    const t = Math.min(s + step, to)
    for (const x of [-0.72, 0.72]) b.gloss.face(at(s, x - 0.04, 0.02), at(s, x + 0.04, 0.02), at(t, x + 0.04, 0.02), at(t, x - 0.04, 0.02), hue(0xb9bfc4, 0.8))
    b.solid.face(at(s, -1.9, -0.32), at(s, 1.9, -0.32), at(t, 1.9, -0.32), at(t, -1.9, -0.32), hue(0x221f1c))
    // Both sides of a girder: a plate below a riveted head, a post at every joint.
    const strip = (x, y0, y1, name, tint = paint) => {
      const q = [at(s, x, y0), at(t, x, y0), at(t, x, y1), at(s, x, y1)]
      b.steel.face(...q, tint, ...on(name, s, t))
      b.steel.face(q[1], q[0], q[3], q[2], tint, ...on(name, s, t))
    }
    if (s < trackFork) {
      strip(-2.1, -1.5, -0.45, 'plate')
      strip(-2.1, -0.45, 0.45, 'plate')
      for (const x of [-2.06, -2.14]) strip(x, 0.42, 0.6, 'rivets')
      b.steel.face(at(s, -2.24, 0.6), at(s, -1.96, 0.6), at(t, -1.96, 0.6), at(t, -2.24, 0.6), paint, ...on('flange', s, t))
      if (fine) bar(b.steel, at(s + 0.1, -2.04, -1.4), at(s + 0.1, -2.04, 0.42), across(s), 0.09, 0.12, paint)
    } else
      // On its own the line runs on open lattice girders.
      for (const x of [-2.1, 2.1]) {
        for (const h of [-1.3, 0.45]) bar(b.steel, at(s, x, h), at(t, x, h), [0, 1, 0], 0.3, 0.24, paint, { start: s })
        const half = (t - s) / 4
        for (let i = 0; i < 4; i++) bar(b.steel, at(s + i * half, x, i % 2 ? 0.34 : -1.2), at(s + (i + 1) * half, x, i % 2 ? -1.2 : 0.34), across(s), 0.07, 0.13, paint)
      }
  }
  if (fine) for (let s = Math.ceil(from / 0.62) * 0.62; s < to; s += 0.62) {
    const m = 0.5 + 0.35 * rnd(Math.round(s * 5), 5)
    b.timber.face(at(s, -1.3, -0.06), at(s, 1.3, -0.06), at(s + 0.26, 1.3, -0.06), at(s + 0.26, -1.3, -0.06), hue(0x8d7458, m), 0, rnd(Math.round(s * 5), 2), 0.12, 1.2)
  }
}
function columns(b, from, to, fine) {
  const paint = hue(bridgeGreen, 0.8)
  for (let s = Math.ceil(from / 13) * 13; s < to; s += 13) {
    if (gapAt(s)) continue
    const { a } = route(s)
    const across = [Math.cos(a), 0, Math.sin(a)]
    const l = s < trackFork ? sideTrack(s).p : edge(s, -1, 0.1)
    const r = edge(s, 1, 0.1)
    const y = Math.min(l[1], r[1]) - 1.5
    bar(b.steel, [l[0], y - 0.3, l[2]], [r[0], y - 0.3, r[2]], [0, 1, 0], 0.6, 0.4, paint, { name: 'plate' })
    for (const e of [l, r]) {
      const foot = [e[0], street(e[2]), e[2]],
        head = [e[0], y - 0.6, e[2]]
      if (fine) laced(b.steel, foot, head, across, 0.5, 0.36, paint, { pitch: 0.6, thick: 0.12 })
      else bar(b.steel, foot, head, across, 0.44, 0.36, paint)
      if (fine) b.stone.block(foot, [0.9, 0.7, 0.8], a, hue(0x8d877a))
    }
  }
}

// What goes on below: asphalt, shops, parked and rolling cars, lamps.
function below(b, from, to, fine) {
  const y = (s) => street(route(s).z)
  sweep(b.asphalt, from, to, 1, [
    [(s) => -2 * route(s).w - backLeft(s) - 0.2, y],
    [(s) => -route(s).w, y],
    [(s) => backRight(s) + 0.2, y],
  ], { stride: fine ? 4 : 10, tint: hue(0xd8d0c4), over: true, scale: 3 })
  for (let s = Math.ceil(from / 6.4) * 6.4; s < to; s += 6.4)
    for (const k of [-1, 1]) {
      const r = rnd(Math.round(s * 5), k, 31)
      const n = back(s, k)
      if (n < 3) continue
      const [p, q] = k < 0 ? [edge(s, k, n - 0.03), edge(s + 6.4, k, back(s + 6.4, k) - 0.03)] : [edge(s + 6.4, k, back(s + 6.4, k) - 0.03), edge(s, k, n - 0.03)]
      for (const e of [p, q]) e[1] = Math.min(street(p[2]), street(q[2]))
      if (!(k > 0 && s + 6.4 > gap[0] && s < gap[1]) && !(k < 0 && s > 1880 && s < 1924)) shopfront(b, p, q, 4.5, (r * 4) | 0, 0.8 + 0.4 * r)
      if (r > 0.35) {
        const e = edge(s + 3, k, n - 2.7)
        const ground = street(e[2])
        const a = route(s + 3).a
        const turn = k < 0 ? a + Math.PI : a
        car(b, site([e[0], ground, e[2]], turn), r > 0.7 ? cab : [0x51606c, 0x7a2f28, 0x2f3a36, 0x8a8578][(r * 40) % 4 | 0], Math.round(s), { fine: false, taxi: r > 0.7, lights: r > 0.5 ? 2 : 1, turn })
      }
    }
}

function stop(b, from, to, fine) {
  // The platform stands level with the floors of the trains.
  const high = 0.86
  sweep(b.stone, from, to, 1, [
    [0, -1.4],
    [0, high - 0.16],
    [0, high - 0.16],
    [0, high],
    [0.42, high],
  ], { stride: fine ? 1.5 : 6, tint: [hue(0x8b857a, 0.8), hue(0x8b857a), hue(0xe8b93a, 0.9), hue(0xe8b93a, 0.9), hue(0xe8b93a, 0.9)] })
  sweep(b.timber, from, to, 1, [
    [0.42, high],
    [2.4, high],
    [4.7, high],
  ], { stride: fine ? 1.5 : 6, tint: hue(pine, 0.62), scale: 1.6 })
  // The canopy on iron columns.
  const roof = 4.25
  sweep(b.timber, from, to, 1, [
    [4.7, roof + 0.1],
    [2.4, roof + 0.28],
    [0.15, roof - 0.1],
  ], { stride: fine ? 3 : 8, tint: hue(0x9c8a70, 0.7), scale: 1.6 })
  sweep(b.solid, from, to, 1, [
    [0.15, roof - 0.42],
    [0.15, roof + 0.02],
    [2.4, roof + 0.4],
    [4.7, roof + 0.2],
  ], { stride: 4, tint: [hue(0x7a2a20), hue(0x7a2a20), hue(0x3a4744), hue(0x3a4744)] })
  for (let s = Math.ceil(from / 4.6) * 4.6; s < to; s += 4.6) {
    const p = edge(s, 1, 2.1, high)
    b.gloss.tube([p, up(p, 0.3), up(p, 0.32), up(p, roof - high)], [0.13, 0.11, 0.075, 0.07], hue(0x47605a), fine ? 8 : 4)
    if (fine) for (const k of [-1, 1]) b.gloss.tube([up(p, roof - high - 0.9), up(edge(s + k * 0.9, 1, 2.1, high), roof - high - 0.05)], 0.03, hue(0x47605a), 4)
    const l = edge(s + 2, 1, 1.4, 3.6)
    if (s + 2 < to) {
      if (fine) b.solid.tube([up(l, 0.5), l], 0.012, hue(iron), 3)
      b.solid.tube([up(l, 0.09), up(l, -0.02)], [0.05, 0.22], hue(0x2e4a42), fine ? 9 : 4)
      bulb(b.glow, up(l, -0.05), 0.1, bulbLight, fine)
    }
  }
  crowds(b, from, to, 1, 0.62, { fine, rows: 3, h: high, thin: 0.06, turn: 0.62 })
  if (!fine) return
  // Posters and the name of the station.
  for (let s = Math.ceil(from / 3.3) * 3.3; s < to - 2; s += 3.3) {
    const { u0, u1, v0, v1 } = poster(Math.round(s / 3.3))
    const [p, q] = [edge(s + 1.1, 1, 4.6, high + 0.7), edge(s, 1, 4.6, high + 0.7)]
    b.print.face(p, q, up(q, 1.7), up(p, 1.7), [1, 1, 1], u0, v0, u1, v1)
  }
  for (const s of [1761, 1776, 1790]) if (s >= from && s < to) {
    const [p, q] = [edge(s, 1, 0.9, 3.05), edge(s, 1, 3.1, 3.05)]
    panel(b, 'ALDER STREET', p, q, 0.46)
    for (const e of [p, q]) b.solid.tube([up(e, 0.46), up(e, 1.2)], 0.012, hue(iron), 3)
  }
}

function signal(b, s, tone, fine) {
  const p = edge(s, 1, 0.16)
  const a = route(s).a
  b.gloss.tube([up(p, -0.4), up(p, 3.4)], 0.05, hue(iron), fine ? 6 : 3)
  b.solid.block(up(p, 2.62), [0.3, 0.8, 0.2], a, hue(0x121416))
  const f = beside(s, 1, 0.16)
  bulb(b.glow, f(0, 3.18, -0.13), 0.085, tone === 'red' ? redLight : [0.16, 0.03, 0.02], fine)
  bulb(b.glow, f(0, 2.86, -0.13), 0.085, tone === 'green' ? [0.12, 1, 0.45] : [0.02, 0.12, 0.06], fine)
}

export function* rail(b, start, end, fine) {
  const within = (a, c, draw) => {
    const [p, q] = [Math.max(start, a), Math.min(end, c)]
    if (q - p > 0.01) draw(p, q)
  }
  within(1604, 2004, (p, q) => below(b, p, q, fine))
  yield
  within(line[0], gap[0], (p, q) => rails(b, p, q, fine))
  within(gap[1], line[1], (p, q) => rails(b, p, q, fine))
  yield
  within(1590, 1884, (p, q) => secondTrack(b, p, q, fine))
  // Beyond the fork the other line goes on alone between dark houses.
  if (start <= 1880 && end > 1880) {
    secondTrack(b, 1884, 1884 + 132, false)
    fork(b)
  }
  within(1600, 2000, (p, q) => columns(b, p, q, fine))
  if (start <= gap[0] && end > gap[0]) flank(b)
  yield
  within(...station, (p, q) => stop(b, p, q, fine))
  yield
  for (const h of fronts) {
    if (h.s >= end || h.t <= start || (h.s < start && start > 1610)) continue
    wall(b, h, fine)
    if (fine) yield
    crown(b, h, fine)
    if (fine && h.r(20) < 0.55) tank(b.solid, ...roofSpot(h), 1.8, h.seed, true)
    else if (h.r(20) < 0.55) tank(b.solid, ...roofSpot(h), 1.8, h.seed, false)
    yield
  }
  for (const [name, s, k] of signs) if (s >= start && s < end) hungSign(b, name, s, k, 0.4 + 2.2 * rnd(s, 2), 7.4, 1.23, { n: back(s, k), bright: 1.1 })
  for (const [name, s, k, h] of [
    ['BILLIARDS', 1650, 1, 3.4],
    ['ROOMS', 1684, -1, 4],
    ['RECORDS', 1712, 1, 3.2],
    ['NOODLES', 1812, 1, 3.4],
    ['LOANS', 1744, -1, 3.6],
    ['OYSTERS', 1880, 1, 3],
    ['COCKTAILS', 1912, 1, 3.4],
    ['TAILOR', 1950, -1, 3],
    ['arrow', 1927, -1, 5.4],
  ])
    if (s >= start && s < end) wallSign(b, name, s, k, h - 3.4, 1.15, { n: back(s, k) - 0.1, k2: 1.1 })
  yield
  for (const s of deckLamps) if (s >= start && s < end) {
    const p = edge(s, 1, 0.2, -0.2)
    b.solid.tube([p, up(p, 3.7)], fine ? 0.045 : 0.07, hue(0x2d4a42), 5)
    const c = point(s)
    armLamp(b, up(p, 3.5), [(c[0] - p[0]) * 0.36, 0, (c[2] - p[2]) * 0.36], { fine, size: 1.5, light: [1, 0.66, 0.3] })
  }
  for (const [s, tone] of signals) if (s >= start && s < end) signal(b, s, tone, fine)
  within(1626, gap[0] - 1, (p, q) => mark(b, p, q, 0.84, 0.05, 4, fine))
  within(gap[1] + 1, 1996, (p, q) => mark(b, p, q, 0.84, 0.05, 4, fine))
  // Chevrons on the outside of the bends.
  for (const [k, a, c] of [
    [-1, 1656, 1692],
    [1, 1728, 1752],
    [-1, 1898, 1934],
  ]) for (let s = a; s < c; s += 2.4) if (s >= start && s < end) board(b, s, Math.min(s + 2.4, c), k, { n: -0.014, h: 0.05, high: 0.38, repeat: 1, back: false })
  // Boards and red lamps where the line breaks off.
  for (const [s0, s1] of [
    [1830, 1839.4],
    [1990, 1999.4],
  ])
    if (s0 >= start && s0 < end)
      for (const k of [-1, 1]) {
        board(b, s0, s1, k, { n: -0.012, h: 0.12, high: 0.56, repeat: 1.6, back: false })
        for (let i = 0; i < 3; i++) bulb(b.glow, edge(s1 - i * 1.4, k, 0.1, 0.92), 0.085, redLight, fine)
      }
  if (fine) for (const s of [1690, 1786, 1846, 1918]) if (s >= start && s < end) {
    const p = edge(s, 1, 2)
    p[1] = street(p[2])
    vapour(b, p, { size: 3.4, seed: s, count: 8, color: [0.42, 0.33, 0.26], climb: 0.11 })
  }
}
// The side of the house beyond the crossing street has windows as well, and shops
// that are open late.
function flank(b) {
  const s = 1856,
    n = backRight(s)
  const [p, q] = [edge(s - 0.03, 1, n), edge(s - 0.03, 1, n + 21)]
  const y = street(p[2])
  const top = fronts.find((h) => h.k > 0 && h.s === s).top
  b.facade.face([p[0], y + 4.4, p[2]], [q[0], y + 4.4, q[2]], [q[0], top, q[2]], [p[0], top, p[2]], [0.95, 0.85, 0.75], 2048 + 120, 1.24, 2048 + 128, (top - y) / 3.6)
  for (let i = 0; i < 3; i++) {
    const [e, f] = [lerp(p, q, i / 3), lerp(p, q, (i + 1) / 3)]
    e[1] = f[1] = y + 0.05
    shopfront(b, e, f, 4.4, [0, 2, 1][i], 1)
  }
  const [e, f] = [edge(s - 0.2, 1, n + 1), edge(s - 0.2, 1, n + 1 + 5.5 * 1.3)]
  e[1] = f[1] = y + 4.7
  panel(b, 'OPEN ALL NIGHT', e, f, 1.3, 1.1)
  // Asphalt and kerbs of the crossing street.
  const at = (d, m, h = 0) => {
    const o = edge(d, 1, m)
    o[1] = y + h
    return o
  }
  b.asphalt.face(at(1840, n), at(1840, n + 30), at(1856, n + 30), at(1856, n), hue(0xd8d0c4), 0, 0, 10, 5)
}
const roofSpot = (h) => {
  const s = (h.s + h.t) / 2
  const p = edge(s, h.k, h.n(s) + 4.5)
  return [p[0], h.top - 0.8, p[2]]
}
// Dark houses on both sides of the other line, so that it leads somewhere.
function fork(b) {
  for (let i = 0; i < 9; i++)
    for (const k of [-1, 1]) {
      const s = 1890 + i * 14.5
      const { p, a } = sideTrack(s)
      const x = p[0] + Math.cos(a) * k * (7.4 + 6),
        z = p[2] - 7
      // Where the lane has not yet turned away there is no room on that side.
      const lane = nearest(x, z, 1860, 2060)
      if (lane.d < 8.5 + route(lane.s).w + 5.5) continue
      const high = p[1] + 5 + 11 * rnd(i, k, 6)
      const ground = street(z)
      tier(b.facade, [x - 6, x + 6], [z - 7, z + 7], ground, high, { ground, seed: 300 + i * 2 + k, style: 1, paint: hue(0xb0806e, 0.9), near: true })
      lid(b.solid, [x - 6, x + 6], [z - 7, z + 7], high, hue(0x33312e))
    }
}
