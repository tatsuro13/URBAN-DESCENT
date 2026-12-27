import { kyoto } from './courses/kyoto.js'
import { hue, up } from './kit.js'
import { noise, rnd } from './utils.js'
import { ascent, cloths, lanternWall, shrineCorner } from './kyoto-corners.js'
import { bent, beside, edge, foothold, gullies } from './kyoto-land.js'
import { boulder, kerb, lane, lay } from './kyoto-lane.js'
import { brushwood, crowd, frame, noren, railing, ropeLine, stonePosts, toro } from './kyoto-pieces.js'
import { tuftMaterial, Tufts } from './kyoto-plants.js'
import {
  fox,
  hall,
  ramp,
  shimenawa,
  sill,
  stream,
  terrace,
  torii,
  tunnel,
  wayside,
  within as gated,
} from './kyoto-shrine.js'
import { belfry, clayWall, deerScarer, drum, gallerySlice, garden, gatehouse, island, islands, mainHall, pagoda, stagePeople, stageSlice } from './kyoto-temple.js'
import { arcade, canal, fireWatch, hoops, lights, stalls, teaPlace, town, waterway } from './kyoto-town.js'
import { archBridge, deckSlice, finishGate, finishPeople, reeds, shallows, waterside } from './kyoto-river.js'
import { azaleas, fallen, framing, grove, overhang, trees, under } from './kyoto-woods.js'

const { route, gapAt, gates, sections, jumps, finishLine } = kyoto

// Puts one block of 40 m together: what stands along each edge, and everything that
// belongs to a certain place.

const posts = (b, s, k, fine) => stonePosts(b, s, s + 1, k, fine)
const fence = (b, s, k, fine) => (fine || s % 2 === 0) && brushwood(b, s, s + (fine ? 1 : 2), k, fine, 0.86 + 0.12 * rnd(s >> 4, k, 81))
// Every nine metres a stone lantern, but none in the posts and banners of a gate.
const lit = (s, k) => (s + (k > 0 ? 4 : 0)) % 9 === 0 && ![...gates, 59.4].some((g) => s > g - 2.3 && s < g + 0.7)
const lanterns = (from, to, k) => Array.from({ length: to - from }, (_, i) => from + i).filter((s) => lit(s, k)).map((s) => [s + 0.5, 0.5])
// Mossy stones and kerbs, now and then a lantern.
function stones(b, s, k, fine) {
  const r = (n) => rnd(s, k * 3 + n, 82)
  if (lit(s, k)) {
    const at = foothold(s + 0.5, k, 0.54, fine)
    at[1] = Math.max(at[1], route(s + 0.5).y - 0.05)
    toro(b, at, route(s).a, 1.12 + 0.2 * r(1), fine)
    if (fine) kerb(b, s, s + 1, k, 0.16, 0.12)
    return
  }
  if (r(2) > 0.62) {
    boulder(b, s + 0.5, k, 0, 0.32 + 0.24 * r(3), (s * 7 + k + 9) | 0, fine)
    if (fine && r(4) > 0.4) boulder(b, s + r(5), k, 0.5 + r(6), 0.18 + 0.22 * r(7), (s * 5 + k + 3) | 0, false)
  } else if (fine) kerb(b, s, s + 1, k, 0.24 + 0.12 * r(8), 0.24 + 0.1 * r(9))
  else if (s % 2 === 0) kerb(b, s, s + 2, k, 0.3, 0.3)
}
const rope = (b, s, k, fine) => s % 2 === 0 && ropeLine(b, s, s + 2, k, fine)
const rail = (b, s, k, fine) => railing(b, s, s + 1, k, fine, { every: 2, high: 0.94 })
const bamboo = (b, s, k, fine) => (s % 2 === 0) && hoops(b, s, s + 2, k, fine)
// A garden wall in short straight pieces, so that it follows the lane.
const garland = (from, to) => (b, s, k, fine) => (s - from) % 3 === 0 && clayWall(b, edge(s, k, 0.42), edge(Math.min(s + 3, to), k, 0.42), 2.05, fine, 0xe4dcc8, 0.36)
// Old kerb stones, none of them quite like its neighbour.
const low = (b, s, k, fine) => {
  if (!fine) return s % 2 === 0 && kerb(b, s, s + 2, k, 0.42, 0.34)
  const r = (n) => rnd(s, k + n * 3, 87)
  kerb(b, s + 0.015, s + 0.4 + 0.2 * r(1), k, 0.38 + 0.08 * r(2), 0.3 + 0.08 * r(3))
  kerb(b, s + 0.43 + 0.2 * r(1), s + 0.985, k, 0.38 + 0.08 * r(4), 0.3 + 0.08 * r(5), 0xcfc9ba)
}

const edges = [
  // from, to, what stands on the left, and on the right if it is something else
  [16, 58, posts],
  [58, 146, stones],
  [146, 170, stones],
  [186, 214, stones],
  [214, 290, stones],
  [446, 458, bamboo],
  [469, 490, bamboo],
  [644, 676, stones],
  [700, 730, stones],
  [856, 864, stones],
  [864, 1018, fence],
  [1027, 1116, fence],
  [1116, 1164, rail],
  [1164, 1188, fence],
  [1204, 1280, fence],
  [1287, 1386, bamboo],
  [1612, 1746, rope],
  [1800, 1816, null, garland(1800, 1816)],
  [1850, 1862, bamboo, low],
  [1872, 1888, bamboo, low],
  [1950, 1966, null, garland(1950, 1966)],
  [2000, 2020, garland(2000, 2020), null],
  [2036, 2058, garland(2036, 2058), null],
  [2585, 2620, bamboo],
  [2638, 2658, bamboo],
  [2658, 2690, bamboo, null],
  [3014, 3150, rope],
]
function* sides(b, start, fine) {
  for (let s = start; s < Math.min(start + 40, finishLine + 40); s++) {
    if (gapAt(s)) continue
    for (const k of [-1, 1]) {
      const at = edges.find(([a, e, l, r]) => s >= a && s < e && (k < 0 ? l : r === undefined ? l : r))
      const kind = at && (k < 0 ? at[2] : at[3] === undefined ? at[2] : at[3])
      if (kind) kind(b, s, k, fine)
      else if (gated(s)) sill(b, s, k, fine)
    }
    if (s % 4 === 0) yield
  }
}

// Names above the lane where a stretch begins, plain gates in between.
const names = ['OKUSHA', 'SENBON TORII', 'CHIKURIN', 'BUTAI', 'ISHIDATAMI', 'KAGAI', 'YUKA']
function* signals(b, start, fine) {
  for (const s of gates) {
    if (s < start || s >= start + 40) continue
    const at = sections.findIndex((q) => Math.abs(q.at - s) < 1)
    const name = at > 0 ? names[at] : 'KYOTO'
    const inTunnel = s > 2480 && s < 2585
    if (s === 1282) noren(b, 1280.6, name, fine, { wide: 1.7, low: 2.9 })
    else if (s === 1462) noren(b, s, name, fine, { wide: 2, low: 2.64 })
    // The street and the alley are announced in front of their first houses.
    else if (s === 1756) noren(b, 1745.2, name, fine, { wide: 1.75 })
    else if (s === 2254) noren(b, 2251.6, name, fine, { wide: 1.5 })
    // In the rows of gates the cloth hangs between two of them.
    else noren(b, s, name, fine, { posts: !inTunnel && !gated(s), pattern: at > 0 ? 0 : 2, ...(gated(s) && { wide: 0 }) })
    yield
  }
  yield
}

// Everything that has one place of its own.
const places = [
  [0, (b, fine) => hall(b, fine)],
  [4, (b, fine) => ramp(b, fine)],
  [
    54,
    function* (b, fine) {
      for (const k of [-1, 1]) {
        const p = beside(54, k, 1.15)
        fox(b, p, route(54).a + Math.PI + k * 0.35, 1.05, fine)
        toro(b, beside(43.8, k, 1.1), route(43.8).a, 1.5, fine)
        toro(b, beside(34, k, 1.1), route(34).a, 1.5, fine)
        toro(b, beside(23, k, 1.1), route(23).a, 1.5, fine)
      }
      yield
      crowd(b, 27, 43, -1, 0.7, fine, { rows: 1, gap: 2.4, but: [[34, 0.6]] })
      crowd(b, 24, 43, 1, 0.7, fine, { rows: 1, gap: 3, but: [[34, 0.6]] })
    },
  ],
  [17, function* (b, fine) {
    // The great gate at the foot of the ramp, with its rope.
    const s = 18.2
    const { w } = route(s)
    torii(b, s, { high: 4.9, thick: 0.235, wide: 0.95, tint: hue(0xdf4316), great: true, out: 0.24 }, fine)
    yield
    shimenawa(b, (u, h) => kyoto.point(s - 0.32, u * (w + 0.26), 3.9 + h), 0.21, fine)
    yield
  }],
  [46, (b, fine) => terrace(b, fine)],
  [58.6, function* (b, fine) { torii(b, 59.4, { high: 4.5, thick: 0.2, wide: 0.75, tint: hue(0xd94a26), great: true, out: 0.2 }, fine); yield }],
  [152, function* (b, fine) { crowd(b, 150, 166, -1, 0.7, fine, { gap: 1.6, but: lanterns(150, 168, -1) }); yield }],
  [188, function* (b, fine) { crowd(b, 188, 204, -1, 0.7, fine, { gap: 1.6, but: lanterns(186, 206, -1) }); yield }],
  [458, (b, fine) => stream(b, 463, -26, 28, fine)],
  [472, (b, fine) => wayside(b, 477.5, -1, fine)],
  [676, function* (b, fine) { yield* stream(b, 688, -21, 30, fine); yield* falls(b, fine) }],
  [1018, function* (b, fine) { yield* logs(b, fine) }],
  [1136, function* (b, fine) { yield* stream(b, 1140, -30, 32, fine, 21.6); yield* trestles(b, fine) }],
  [1188, (b, fine) => stream(b, 1196, -26, 28, fine)],
  [1284, (b, fine) => gatehouse(b, fine)],
  [1328, (b, fine) => belfry(b, 1330, -1, 10.4, fine)],
  [1341, function* (b, fine) { deerScarer(b, 1341.5, 1, 2.5, fine); yield }],
  [1467, function* (b, fine) { drum(b, 1468.6, -1, fine); yield }],
  [1490, (b, fine) => mainHall(b, fine)],
  [1861, function* (b, fine) {
    teaPlace(b, 1856, -1, 2.2, fine)
    yield
    teaPlace(b, 1879, -1, 2.4, fine)
    yield
    teaPlace(b, 1884, -1, 4.4, fine, false)
  }],
  [2044, (b, fine) => fireWatch(b, 2044, -1, 1.7, fine)],
  [canal[0], (b, fine) => waterway(b, fine)],
  [2312, (b, fine) => ascent(b, fine)],
  [2350, (b, fine) => lanternWall(b, fine)],
  [2370, (b, fine) => cloths(b, fine)],
  [2412, (b, fine) => shrineCorner(b, fine)],
  [2610, function* (b, fine) {
    for (const k of [-1, 1]) {
      crowd(b, 2592, 2616, k, 0.7, fine, { rows: 2, gap: 1.2 })
      crowd(b, 2640, 2654, k, 0.7, fine, { rows: 1, gap: 1.6 })
    }
    yield
  }],
  [2964, (b, fine) => archBridge(b, fine)],
  [finishLine, (b, fine) => finishGate(b, fine)],
]
// Water falls from a cliff on the left of the ravine: broken layers of rock, a cleft
// in the middle that the fall has cut, and boulders at its foot.
function* falls(b, fine) {
  const s = bent(gullies[1], -19)
  const { a } = route(s)
  const foot = beside(s, -1, 16.4)
  const f = frame(foot, a)
  const high = 11.5
  // `l` runs along the cliff, `h` upwards. The result says how far it steps back.
  const back = (l, h) => {
    const layer = Math.floor(h / 1.5 + 0.35 * Math.sin(l * 0.5))
    const cut = 1.3 * Math.exp(-((l / 1.5) ** 2))
    return -1.5 - 0.17 * h - cut - 0.75 * rnd(Math.floor(l / 2.1 + layer * 0.37), layer, 86) - 0.5 * noise(l / 2.4, h / 1.8, 87)
  }
  const cols = fine ? 30 : 10,
    lines = fine ? 16 : 5
  const crest = (l) => high * (1 - 0.055 * Math.abs(l) ** 1.12) + 0.9 * noise(l / 3.1, 3, 88)
  const rows = Array.from({ length: lines + 1 }, (_, i) =>
    Array.from({ length: cols + 1 }, (_, j) => {
      const l = -11 + (22 * j) / cols
      const h = -1 + (crest(l) + 1) * (i / lines)
      return f(back(l, Math.max(0, h)), h, l)
    }),
  )
  // Broken faces instead of smooth ones, wet and dark beside the water.
  for (let i = 0; i < lines; i++)
    for (let j = 0; j < cols; j++) {
      const l = -11 + (22 * (j + 0.5)) / cols
      const t = i / lines
      const k = (1.1 + 0.7 * t) * (1 - 0.5 * Math.exp(-((l / 2) ** 2))) * (0.66 + 0.62 * rnd(i, j, 89))
      const c = hue(rnd(i, j, 90) < 0.3 ? 0x9a9c7c : 0xb0aa98, k)
      b.stone.face(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j], c, 0, 0, 0, 0, c.map((v) => v * 0.7))
    }
  yield
  // The top of the cliff runs back into the slope.
  const top = rows.at(-1)
  b.earth.sheet([top, top.map((p, j) => { const l = -11 + (22 * j) / cols; const q = f(back(l, 9) - 7, 0, l); q[1] = Math.max(p[1] - 0.6, beside(s + l, -1, 16.4 + 9)[1] - 0.3); return q })], (i) => [hue(0xc9c4a4, 0.8), -0.4, 0.05], true)
  yield
  for (let i = 0; i < (fine ? 22 : 7); i++) {
    const r = (n) => rnd(i, n, 83)
    const l = (r(2) - 0.5) * 21
    if (Math.abs(l) < 1.1) continue
    const size = 0.5 + 1.1 * r(4) ** 1.6
    const out = -0.9 + 2.3 * r(1)
    b.stone.rock(...f(out, size * 0.2 - 0.2, l), [size, size * 0.75, size * 1.1], r(5) * 6, i, hue(0xb6b3a4, 0.5 + 0.34 * r(6)), fine)
    if (i % 6 === 0) yield
  }
  // Several veils beside and before one another, that break over a ledge half way
  // down and fan out below.
  for (const [at, out, w, k, end] of [
    [0, 0.1, 1.15, 0.72, 0],
    [0.12, 0.3, 0.8, 1.05, 0],
    [-1, 0.5, 0.7, 0.9, 0.47],
    [0.95, 0.42, 0.85, 0.95, 0.43],
    [0, 0.75, 1.3, 1, 0.5],
  ]) {
    const n = fine ? 12 : 5
    const veil = Array.from({ length: n + 1 }, (_, i) => {
      const t = end + (1 - end) * (i / n)
      const h = high * (1 - t) - 0.05
      const step = t < 0.45 ? 0.3 * Math.sqrt(t / 0.45) : 0.42 + 0.5 * Math.sqrt((t - 0.45) / 0.55)
      const wide = w * (t < 0.45 ? 0.66 + 0.5 * t : 0.95 + 0.7 * (t - 0.45))
      const drift = at * (t < 0.45 ? 0.75 : 0.75 + 0.8 * (t - 0.45))
      return [-1, -0.33, 0.33, 1].map((u) => f(-5 + 0.17 * high * t + step + out, h, drift + u * wide))
    })
    // Veils that begin half way down come out of the spray and not out of an edge.
    b.falls.sheet(
      veil,
      (i, j) => {
        const t = end + (1 - end) * (i / n)
        return [[k, 0.35 + 0.65 * t, j % 3 && (i || !end) ? 1 : 0], at * 2 + (j / 1.5 - 1) * w, high * t + out * 3]
      },
      true,
    )
  }
  yield
}
// Posts under the plank bridge.
function* trestles(b, fine) {
  for (let s = 1120; s < 1162; s += 5) {
    const y = route(s).y
    for (const k of [-1, 1]) {
      const top = edge(s, k, 0.06, -0.1)
      const g = beside(s, k, 0.4)[1]
      if (y - g < 1) continue
      const foot = edge(s, k, 0.06 + (y - g) * 0.1, g - y - 0.4)
      b.timber.tube([foot, top], [0.17, 0.14], [hue(0x4a3a2c, 0.6), hue(0x6d543e)], fine ? 7 : 4, 0.8, (y - g) / 1.9)
    }
    yield
  }
}
// A stack of cut bamboo lies across the path.
function* logs(b, fine) {
  const s0 = 1022
  const y = beside(1022.5, 1, 0.2)[1]
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 9 - row * 2; i++) {
      const s = s0 + (i - (8 - row * 2) / 2) * 0.36
      const r = (n) => rnd(row * 10 + i, n, 85)
      const f = (x) => {
        const p = kyoto.point(s + 0.12 * r(1) + x * 0.02 * (r(2) - 0.5), x)
        p[1] = y + 0.14 + row * 0.3
        return p
      }
      b.cane.tube([f(-3.4 - r(3)), f(3.4 + r(4))], 0.14, hue(r(5) > 0.5 ? 0xdfe6b2 : 0xd9cc92, 0.9), fine ? 9 : 5, 1, 9, r(6))
      if (fine) for (const x of [-3.4 - r(3), 3.4 + r(4)]) b.solid.ball(...f(x), 0.11, 0.11, 0.11, 0x2c2a1a)
    }
  yield
  for (const x of [-2.2, 2.2])
    for (const d of [-1.75, 1.75]) {
      const p = kyoto.point(s0 + d, x)
      p[1] = y - 0.3
      b.timber.tube([p, up(p, 1.7)], 0.06, hue(0x6d5236), 5)
    }
}

let tuftOf = null
export const plants = (lampsOn) => (tuftOf = tuftMaterial(lampsOn))
export function* block(b, start, fine, group) {
  yield* lay(b, start, fine)
  lane(b, start, fine)
  yield
  yield* sides(b, start, fine)
  yield* tunnel(b, start, fine)
  yield* signals(b, start, fine)
  for (const [s, build] of places)
    if (s >= start && s < start + 40) {
      yield
      yield* build(b, fine)
    }
  yield* trees(b, start, fine)
  yield* framing(b, start, fine)
  yield* azaleas(b, start, fine)
  yield* grove(b, start, fine)
  for (const at of islands) if (at[0] >= start && at[0] < start + 40) island(b, at, fine)
  // Garden walls on both sides of the gravel.
  for (let s = Math.max(1290, start); s < Math.min(1384, start + 40); s += 5)
    for (const k of [-1, 1]) garden(b, s, Math.min(1384, s + 5), k, fine)
  // Where the gravel ends lies a double row of stones.
  if (start <= 1384 && start + 40 > 1384)
    for (const k of [-1, 1])
      for (let n = 0.5; n < 18; n += 0.92) {
        const r = (m) => rnd(Math.round(n * 9), k + m * 3, 88)
        const p = foothold(1384.1, k, n, fine)
        b.stone.block([p[0], p[1] - 0.1, p[2]], [0.86, 0.3 + 0.05 * r(1), 0.4 + 0.08 * r(2)], route(1384).a, hue(0xd6cfc0, 0.85 + 0.25 * r(3)))
      }
  // The little square in the old street is closed by a garden wall on its right.
  for (let s = 1846; s < 1892; s += 4)
    if (s >= start && s < start + 40) clayWall(b, beside(s, 1, 6.7), beside(Math.min(1892, s + 4), 1, 6.7), 1.95, fine, 0xe4dcc8)
  yield
  yield* gallerySlice(b, start, fine)
  yield* stageSlice(b, start, fine)
  if (start < 1562 && start + 40 > 1472) stagePeople(b, start, fine)
  yield
  yield* town(b, start, fine)
  lights(b, start, fine)
  yield
  yield* arcade(b, start, fine)
  yield* stalls(b, start, fine)
  yield* waterside(b, start, fine)
  yield* shallows(b, start, fine)
  yield* deckSlice(b, start, fine)
  finishPeople(b, start, fine)
  for (const j of jumps) {
    if ((j.lip >= 1500 && j.lip < 1600) || j.lip > 2700) continue
    // Rails lead away from the landing. They belong to its own block, because the one of
    // the lip is taken away while somebody is still in the air.
    const land = j.lip + j.gap
    if (fine && land >= start && land < start + 40) for (const k of [-1, 1]) railing(b, land + 0.1, land + 5.8, k, fine, { high: 0.72, every: 1.9, thick: 0.8 })
    // The sides of every kicker are boarded up.
    if (j.lip < start || j.lip >= start + 40) continue
    for (const k of [-1, 1]) {
      for (let s = j.lip - 6; s < j.lip; s += 1.5) {
        const [p, q] = [edge(s, k, 0, 0.02), edge(s + 1.5, k, 0, 0.02)]
        const g = [beside(Math.min(s, j.lip - 0.01), k, 0.1)[1] - 0.3, beside(Math.min(s + 1.5, j.lip - 0.01), k, 0.1)[1] - 0.3]
        b.timber.face([p[0], g[0], p[2]], [q[0], g[1], q[2]], q, p, hue(0x6d543f, 0.8), 0, 0, 1.5, 0.3)
      }
      if (fine && j.lip < 1750) railing(b, j.lip - 5.8, j.lip - 0.1, k, fine, { high: 0.72, every: 1.9, thick: 0.8 })
    }
    yield
  }
  if (!fine) return
  yield* fallen(b, start)
  const tufts = { fern: new Tufts('fern'), sasa: new Tufts('sasa'), susuki: new Tufts('susuki') }
  under(tufts, start)
  overhang(tufts, start)
  reeds(tufts, start)
  yield
  if (!group) return
  for (const kind of Object.values(tufts)) {
    const mesh = kind.mesh(tuftOf, group)
    if (mesh) yield mesh
  }
}
export { pagoda }
