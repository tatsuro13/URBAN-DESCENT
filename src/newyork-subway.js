import { add, hue, up } from './kit.js'
import { bulb } from './newyork-parts.js'
import { carLong, wagon, wagonKits } from './newyork-cars.js'
import { shine } from './newyork-light.js'
import { amberLight, barrier, blueLight, bulbLight, crowds, deck, level, mark, markLamps, panel, steps, sweep, vapour } from './newyork-lane.js'
import { door, hungSign, lampOn, wall, wallSign } from './newyork-houses.js'
import { bricks, crates, posters, rollerDoor } from './newyork-alley.js'
import { edge, point, route, site } from './newyork-plan.js'
import { poster, strip } from './newyork-signs.js'
import { bar } from './newyork-steel.js'
import { rnd } from './utils.js'

// Under the street: a tiled passage, a station with a lit train, a service tunnel
// with cables, and then the night air above the harbour.
const descent = [2502, 2522],
  platform = [2522, 2600],
  service = [2600, 2666],
  quay = [2666, 2728]
export const spring = 2.45
const crownOf = (s) => (s < 2502 ? 3.15 : 3.05)
// A lamp every three metres, from the stairs down to the station. With fewer of
// them the light would pulse at the speed of the race.
const passageLamps = Array.from({ length: 33 }, (_, i) => 2416.5 + i * 3.25)
const serviceLamps = [2605, 2613, 2621, 2629, 2637, 2645, 2653, 2661]
const stationLamps = Array.from({ length: 13 }, (_, i) => 2525 + i * 6)
const quayLamps = [2674, 2686, 2698, 2710, 2722]
const doorLamps = [2671, 2680, 2689, 2698, 2707, 2716]

export function subwayLamps() {
  for (const s of passageLamps) shine(point(s, 0, crownOf(s) - 0.25), 'white', 3.3, 8.5, 1.4)
  for (const s of stationLamps) {
    shine(point(s, 0, 3.2), 'white', 6.4, 9, 1)
    shine(edge(s, -1, 1.9, 3.2), 'white', 5, 8, 1)
  }
  for (const [i, s] of serviceLamps.entries()) shine(edge(s, i % 2 ? 1 : -1, -0.2, 2.25), 'bulb', 11, 11, 0.9)
  for (let s = service[0] + 1; s < service[1]; s += 3) for (const k of [-1, 1]) shine(edge(s, k, -0.12, 0.95), k < 0 ? 'gold' : 'blue', 0.55, 4, 0.5)
  for (const s of quayLamps) shine(edge(s, 1, 0, 3.5), 'sodium', 13, 15, 1)
  for (const s of doorLamps) shine(edge(s, -1, -0.45, 3), 'bulb', 12, 11, 0.9)
  shine(edge(2685, -1, -0.5, 3.4), 'white', 4, 9, 1)
  shine(edge(2702, -1, -0.5, 4.5), 'red', 3, 9, 1)
  markLamps(2432, 2502, 0.16, 0.02)
  markLamps(2524, 2726, 0.16, 0.02)
}

// A band of small glazed stones along the wall, in short pieces for the bends.
export function frieze(b, from, to, k, h, high, name = 'mosaic', n = -0.012) {
  const { v0, v1 } = strip(name)
  const long = high * 8
  const piece = long / 3
  for (let i = Math.floor(from / piece); i * piece < to; i++) {
    const [a, c] = [Math.max(i * piece, from), Math.min((i + 1) * piece, to)]
    if (c - a < 0.02) continue
    const [p, q] = k < 0 ? [edge(a, k, n, h), edge(c, k, n, h)] : [edge(c, k, n, h), edge(a, k, n, h)]
    const u = (d) => (d - Math.floor(i / 3) * long) / long
    const [u0, u1] = k < 0 ? [u(a), u(c)] : [1 - u(c), 1 - u(a)]
    b.print.face(p, q, up(q, high), up(p, high), [1, 1, 1], u0, v0, u1, v1)
  }
}
// The arch overhead from wall to wall.
function vault(kit, from, to, low, high, { stride = 2, scale = 1.2, tint = hue(0xf0ecdf), parts = 8 } = {}) {
  const line = Array.from({ length: parts + 1 }, (_, i) => {
    const t = (i / parts) * Math.PI
    return [(s) => (Math.cos(t) - 1) * route(s).w, (s) => route(s).y + low + (high - low) * Math.sin(t) ** 0.8]
  })
  sweep(kit, from, to, 1, line, { stride, scale, tint })
}
// The tiles above an arch, up to the ceiling in front of it.
export function archway(b, s, low, high, top) {
  const { w } = route(s)
  const at = (i) => [-Math.cos((i / 8) * Math.PI) * w, low + (high - low) * Math.sin((i / 8) * Math.PI) ** 0.8]
  const first = b.tile.pos.length / 3
  for (let i = 0; i < 8; i++) {
    const [[x0, h0], [x1, h1]] = [at(i), at(i + 1)]
    b.tile.face(point(s, x0, h0), point(s, x1, h1), point(s, x1, top), point(s, x0, top), hue(0xf2efe4), x0 / 1.2, 0, x1 / 1.2, 0)
  }
  level(b.tile, first, 1.2)
}
function tiledWalls(b, from, to, fine, high = spring) {
  const stride = fine ? 1.3 : 7
  for (const k of [-1, 1]) {
    sweep(b.tile, from, to, k, [
      [0, -0.3],
      [0, 0.34],
      [0, 1.36],
      [0, high],
    ], { stride, scale: 1.2, flat: true, tint: [hue(0x3c5a4a), hue(0xf2efe4), hue(0xf2efe4)], shade: fine ? (s, j) => 0.88 + 0.14 * rnd(Math.floor(s / 1.3), j, k + 2) : undefined })
    frieze(b, from, to, k, 1.36, 0.34)
  }
}
function tubeLamp(b, s, h, fine) {
  const p = point(s, 0, h)
  const a = route(s).a
  b.glow.block(p, [0.1, 0.07, 1.25], a, [1, 0.96, 0.86])
  if (fine) b.gloss.block(up(p, 0.07), [0.26, 0.05, 1.35], a, hue(0xc9ccc6, 0.7))
}

// Copies a finished model to a place given as metres to the right, up and ahead.
function stamp(b, kits, f) {
  const o = f(0, 0, 0)
  const x = add(f(1, 0, 0), o, -1),
    y = add(f(0, 1, 0), o, -1),
    z = add(f(0, 0, 1), o, -1)
  const turn = (p, m) => [p[0] * x[m] + p[1] * y[m] - p[2] * z[m]]
  for (const [name, kit] of Object.entries(kits)) {
    const to = b[name]
    const first = to.pos.length / 3
    for (let i = 0; i < kit.pos.length; i += 3) {
      const p = [kit.pos[i], kit.pos[i + 1], kit.pos[i + 2]],
        n = [kit.normals[i], kit.normals[i + 1], kit.normals[i + 2]]
      to.vertex(
        [o[0] + turn(p, 0)[0], o[1] + turn(p, 1)[0], o[2] + turn(p, 2)[0]],
        [turn(n, 0)[0], turn(n, 1)[0], turn(n, 2)[0]],
        [kit.rgb[i], kit.rgb[i + 1], kit.rgb[i + 2]],
        kit.uv[(i / 3) * 2],
        kit.uv[(i / 3) * 2 + 1],
      )
    }
    for (const i of kit.index) to.index.push(first + i)
  }
}

function station(b, from, to, fine) {
  // On the right the train itself is the edge, on the left columns and a crowd.
  for (let s = 2524.6; s < 2598; s += carLong) {
    if (s < from || s >= to) continue
    const kits = wagonKits()
    wagon(kits, { fine, body: 0x7d3022, sides: [-1], busy: 0.95, seed: Math.round(s) })
    const m = s + carLong / 2
    const p = point(m, route(m).w + 1.38, -0.62)
    const a = route(m).a
    const slope = route(m - 6).y - route(m + 6).y
    const c = Math.cos(a),
      d = Math.sin(a)
    stamp(b, kits, (i, h, j) => [p[0] + i * c + j * d, p[1] + h - (j * slope) / 12, p[2] + i * d - j * c])
  }
  // Yellow stones warn of the edge.
  sweep(b.tile, from, to, 1, [
    [-0.42, 0.006],
    [0.05, 0.006],
  ], { stride: fine ? 1.3 : 7, scale: 0.94, tint: hue(0xf0b52a, 0.95) })
  sweep(b.solid, from, to, 1, [
    [0.02, 0],
    [0.02, -1.4],
    [3, -1.4],
    [3, 3.2],
  ], { stride: 7, tint: hue(0x1b1a18) })
  const back = 3.5
  sweep(b.tile, from, to, -1, [
    [0, 0],
    [back, 0],
  ].reverse(), { stride: fine ? 1.5 : 7, scale: 2.4, tint: hue(0x8d8a80) })
  sweep(b.tile, from, to, -1, [
    [back, 0],
    [back, 0.34],
    [back, 1.4],
    [back, 3.5],
  ], { stride: fine ? 1.5 : 7, scale: 1.2, flat: true, tint: [hue(0x3c5a4a), hue(0xf2efe4), hue(0xf2efe4)] })
  frieze(b, from, to, -1, 1.4, 0.34, 'mosaic', back - 0.006)
  frieze(b, from, to, -1, 2.62, 0.3, 'mosaic', back - 0.006)
  // Flat ceiling with beams.
  sweep(b.tile, from, to, 1, [
    [3, 3.5],
    [0, 3.5],
    [(s) => -2 * route(s).w - back, (s) => route(s).y + 3.5],
  ], { stride: fine ? 1.5 : 7, scale: 2.4, tint: hue(0xcfcabb) })
  for (let s = Math.ceil(from / 4.4) * 4.4; s < to; s += 4.4) {
    const a = route(s).a
    const c = hue(0x3d7a62)
    const p = edge(s, -1, 0.17)
    const across = [Math.cos(a), 0, Math.sin(a)]
    bar(b.steel, up(p, -0.1), up(p, 3.5), across, 0.22, 0.22, c)
    if (fine) for (const [h, high] of [[0, 0.22], [3.05, 0.25]]) b.steel.block(up(p, h), [0.35, high, 0.35], a, c, 4.4)
    const [l, r] = [-(route(s).w + back + 1.6), route(s).w + 1.5].map((x) => point(s, x, 3.37))
    bar(b.steel, l, r, [0, 1, 0], 0.26, 0.2, hue(0x8f8a7c))
  }
  barrier(b, from, to, -1, { fine, every: 2 })
  crowds(b, from, to, -1, 0.55, { fine, rows: 2, thin: 0.12, turn: 0.62 })
  for (const s of stationLamps) if (s >= from && s < to) {
    tubeLamp(b, s, 3.36, fine)
    const p = edge(s, -1, 1.9, 3.36)
    b.glow.block(p, [0.1, 0.07, 1.25], route(s).a, [1, 0.96, 0.86])
  }
  if (!fine) return
  for (let s = Math.ceil(from / 6) * 6; s < to - 3; s += 6) {
    const i = Math.round(s / 6)
    if (i % 3 === 0) panel(b, 'HARBOR GATE', edge(s, -1, back - 0.02, 1.86), edge(s + 2.6, -1, back - 0.02, 1.86), 0.58, 0.9)
    else {
      const { u0, u1, v0, v1 } = poster(i)
      const [p, q] = [edge(s + 0.6, -1, back - 0.02, 0.5), edge(s + 1.35, -1, back - 0.02, 0.5)]
      b.print.face(p, q, up(q, 2.1), up(p, 2.1), [1, 1, 1], u0, v0, u1, v1)
    }
  }
}

// The tiles at the end of the station, with the arch of the tunnel in them.
function endWall(b, fine) {
  const s = service[0] - 0.02
  const { w } = route(s)
  const white = hue(0xf2efe4)
  const tiles = (x0, x1, h0, h1) => {
    const [n, m] = fine ? [Math.ceil((x1 - x0) / 1.2), 3] : [1, 1]
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const [a, c] = [i, i + 1].map((v) => x0 + ((x1 - x0) * v) / n),
          [d, e] = [j, j + 1].map((v) => h0 + ((h1 - h0) * v) / m)
        b.tile.face(point(s, a, d), point(s, c, d), point(s, c, e), point(s, a, e), white, a / 1.2, d / 1.2, c / 1.2, e / 1.2)
      }
  }
  tiles(-w - 3.6, -w, -0.1, 3.52)
  tiles(w, w + 3, -1.4, 3.52)
  archway(b, s, 2.3, 3.05, 3.52)
}
function serviceTunnel(b, from, to, fine) {
  const stride = fine ? 1.3 : 7
  for (const k of [-1, 1]) {
    sweep(b.stone, from, to, k, [
      [0, -0.3],
      [0, 0.8],
      [0, 1.7],
      [0, 2.3],
    ], { stride, scale: 3.4, tint: hue(0xe2dac6), shade: fine ? (s, j) => 0.78 + 0.32 * rnd(Math.floor(s / 1.3), j, k + 9) : undefined })
    // Lines of light show the way.
    sweep(b.glow, from, to, k, [
      [-0.008, 0.92],
      [-0.008, 0.965],
    ], { stride: 2, tint: k < 0 ? amberLight : blueLight })
    // Cables on brackets.
    for (const [i, h] of [1.52, 1.68, 1.84, 2.02].entries()) {
      if (k > 0 && i > 1) continue
      sweepTube(b, from, to, k, -0.035, h, i === 3 ? 0.06 : 0.028, [0x2b2d2f, 0x5a2f22, 0x25333d, 0x4a4c48][i], fine)
    }
    if (fine) for (let s = Math.ceil(from / 2.6) * 2.6; s < to; s += 2.6) b.solid.block(edge(s, k, -0.02, 1.46), [0.05, 0.64, 0.05], route(s).a, hue(0x3b3a36))
  }
  vault(b.brick, from, to, 2.3, 3.05, { stride: fine ? 1.3 : 7, scale: 1.05, tint: [1.25, 1.55, 1.42] })
  for (const [i, s] of serviceLamps.entries()) if (s >= from && s < to) {
    const k = i % 2 ? 1 : -1
    bulb(b.glow, edge(s, k, -0.06, 2.36), 0.095, bulbLight, fine)
    if (fine) for (const e of [-0.09, 0, 0.09]) b.gloss.tube([up(edge(s + e, k, 0, 2.36), 0.14), edge(s + e, k, -0.17, 2.36), up(edge(s + e, k, 0, 2.36), -0.14)], 0.008, hue(0x9a9c98), 3)
  }
  if (fine) for (const s of [2618, 2642]) if (s >= from && s < to) vapour(b, edge(s, 1, 0, 1.2), { size: 1, count: 5, seed: s, color: [0.4, 0.34, 0.28] })
}
function sweepTube(b, from, to, k, n, h, r, c, fine) {
  const count = Math.max(2, Math.round((to - from) / (fine ? 1.3 : 8)))
  b.solid.tube(
    Array.from({ length: count + 1 }, (_, i) => {
      const s = from + ((to - from) * i) / count
      return edge(s, k, n, h - 0.04 * Math.sin(((s * Math.PI) / 2.6) ** 1) ** 2)
    }),
    r,
    hue(c),
    fine ? 5 : 3,
  )
}

// The mouth of the tunnel in the wall below the street, and the street along the
// edge of the bluff with the harbour far below.
function bluff(b, fine) {
  const s = 2666
  const { a, w } = route(s)
  const f = site(point(s), a)
  const top = 21
  const rows = fine ? 5 : 2
  const stone = hue(0xa39a88, 0.85)
  for (const k of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const [x0, x1] = [w + i * 9, w + (i + 1) * 9].map((v) => v * k)
      for (let j = 0; j < rows; j++) {
        const [h0, h1] = [j, j + 1].map((v) => -1 + ((top + 1) * v) / rows)
        const q = [f(x0, h0, 0), f(x1, h0, 0), f(x1, h1, 0), f(x0, h1, 0)]
        b.stone.face(...(k > 0 ? [q[1], q[0], q[3], q[2]] : q), stone, x0 / 3, h0 / 3, x1 / 3, h1 / 3)
      }
    }
  // The arch of the mouth and the wall above it.
  for (let i = 0; i < 8; i++) {
    const [p, q] = [i, i + 1].map((j) => [Math.cos((j / 8) * Math.PI) * w, 2.3 + 0.75 * Math.sin((j / 8) * Math.PI) ** 0.8])
    b.stone.face(f(p[0], p[1], 0), f(q[0], q[1], 0), f(q[0], top, 0), f(p[0], top, 0), stone, p[0] / 3, p[1] / 3, q[0] / 3, top / 3)
  }
  b.stone.face(f(-37, top, 0), f(37, top, 0), f(37, top, -30), f(-37, top, -30), hue(0x6d675c))
}
const stores = []
for (let s = 2666.4, i = 0; s < 2724; i++) {
  const t = Math.min(2726, s + 13 + 3 * rnd(i, 4, 13))
  stores.push({ s, t: 2726 - t < 7 ? 2726 : t, k: -1, n: 0.05, foot: (d) => route(d).y - 0.5, top: route(s).y + 11 + 3 * rnd(i, 5, 13), seed: 700 + i, paint: bricks[[2, 0, 4, 6][i % 4]].map((v) => v * 0.9), lit: 0.55, size: [1.3, 2], pitch: 3.1, storey: 3.7, reach: 14, style: 1 })
  s = stores.at(-1).t
}
function street(b, from, to, fine) {
  deck(b.paving, from, to, { stride: fine ? 1 : 6, cols: fine ? 4 : 1, scale: 1.25, tint: hue(0xb9b2a6), shade: fine ? (s, j) => 0.8 + 0.32 * rnd(Math.floor(s / 0.8), j, 7) : undefined })
  // A parapet with an iron rail towards the harbour.
  sweep(b.stone, from, to, 1, [
    [0, -0.3],
    [0, 0.62],
    [0.42, 0.66],
    [0.42, -8],
    [1.2, -60],
  ], { stride: fine ? 1.5 : 6, tint: hue(0xb0a893, 0.85) })
  for (let s = Math.ceil(from / 1.5) * 1.5; s < to; s += 1.5) {
    b.gloss.block(edge(s, 1, 0.14, 0.6), [0.05, 0.62, 0.05], route(s).a, hue(0x2f3d3a))
    if (s + 1.5 <= to) for (const h of [0.9, 1.2]) b.gloss.tube([edge(s, 1, 0.14, h), edge(s + 1.5, 1, 0.14, h)], 0.03, hue(0x2f3d3a), fine ? 5 : 3)
  }
  for (const s of quayLamps) if (s >= from && s < to) {
    const p = edge(s, 1, 0.24, 0.6)
    b.gloss.tube([p, up(p, 0.5), up(p, 2.9)], [0.09, 0.06, 0.045], hue(0x2f3d3a), 7)
    b.glow.block(up(p, 2.9), [0.24, 0.36, 0.24], route(s).a, [1, 0.72, 0.38])
    b.gloss.block(up(p, 3.26), [0.34, 0.08, 0.34], route(s).a, hue(0x2f3d3a))
  }
  // Warehouses that still work at this hour.
  for (const s of doorLamps) if (s >= from && s < to) lampOn(b, s, -1, 3.1, fine, { light: bulbLight })
  for (const s of [2673, 2691.5, 2709]) if (s >= from && s < to) rollerDoor(b, s, -1, 0.03, 0, fine, true)
  if (from <= 2683 && to > 2683) wallSign(b, 'OYSTERS', 2683, -1, 3.15, 0.86, { n: 0.02 })
  if (from <= 2702 && to > 2702) hungSign(b, '|BALLROOM', 2702, -1, 3.2, 3.6, 0.6)
  sweep(b.glow, from, to, -1, [
    [-0.012, 0.5],
    [-0.012, 0.545],
  ], { stride: 1.5, tint: amberLight })
  if (!fine) return
  for (const s of [2681, 2700.4, 2718.6]) if (s >= from && s < to) door(b, s, -1, route(s).y, { n: 0.02, glow: s < 2700 })
  for (const [s, count] of [[2684.5, 4], [2703, 5], [2720.6, 4]]) if (s >= from && s < to) posters(b, s, -1, 0.05, count, Math.round(s))
}

export function* subway(b, start, end, fine) {
  const inside = (s) => s >= start && s < end
  const within = (a, c, draw) => {
    const [p, q] = [Math.max(start, a), Math.min(end, c)]
    if (q - p > 0.01) draw(p, q)
  }
  const floor = (p, q, tint, scale = 2.4) => deck(b.tile, p, q, { stride: fine ? 1 : 7, cols: fine ? 4 : 1, scale, tint, shade: fine ? (s, j) => 0.82 + 0.26 * rnd(Math.floor(s / 0.9), j, 5) : undefined })
  within(2430, 2502, (p, q) => floor(p, q, hue(0x86847a)))
  within(...descent, (p, q) => steps(b, b.stone, p, q, { fine, tint: hue(0xb9b4a8), nose: 0xe8b93a }))
  within(...platform, (p, q) => floor(p, q, hue(0x96948a)))
  within(...service, (p, q) => deck(b.asphalt, p, q, { stride: fine ? 1 : 7, cols: fine ? 3 : 1, scale: 2.2, tint: hue(0xd8cfbf) }))
  yield
  within(2432, 2522, (p, q) => {
    tiledWalls(b, p, q, fine)
    vault(b.tile, p, q, spring, 3.12, { stride: fine ? 1.3 : 7 })
  })
  for (const s of passageLamps) if (inside(s)) tubeLamp(b, s, crownOf(s) - 0.12, fine)
  yield
  within(...platform, (p, q) => station(b, p, q, fine))
  yield
  within(...service, (p, q) => serviceTunnel(b, p, q, fine))
  if (inside(service[0] - 1)) endWall(b, fine)
  yield
  if (inside(2666)) bluff(b, fine)
  within(...quay, (p, q) => street(b, p, q, fine))
  yield
  for (const h of stores) if (inside(h.s)) {
    wall(b, h, fine)
    yield
  }
  if (fine && inside(2700)) for (const s of [2684, 2702]) crates(b, edge(s, 1, 3), s, 0)
  within(2432, 2502, (p, q) => mark(b, p, q, 0.16, 0.02, 5, fine))
  within(2524, 2726, (p, q) => mark(b, p, q, 0.16, 0.02, 5, fine))
}
