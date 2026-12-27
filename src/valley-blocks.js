import { douro } from './courses/douro.js'
import { hue, up } from './kit.js'
import { noise, rnd } from './utils.js'
import { church, farmRoad, tank } from './valley-farm.js'
import { beside, edge, fields, floorOf, foothold } from './valley-land.js'
import { tuftMaterial, Tufts, vineRow, vinesAcross } from './valley-plants.js'
import { railway } from './valley-rail.js'
import { bale, barrier, finish, lodges, olive, pier, pierHead, quay } from './valley-river.js'
import {
  boards,
  bunting,
  chapel,
  crowd,
  fallenOak,
  gate,
  mills,
  plankBridge,
  rail,
  roots,
  stoneCross,
  thicket,
  whiteWall,
  windmill,
  woodland,
} from './valley-sights.js'
import { heather, summit } from './valley-summit.js'
import { dryWall, lane, lay, manner, rubble, stones, tor } from './valley-trail.js'
import { vault, village } from './valley-village.js'

const { route, gapAt, wood, stair, plaza, tunnel, gates, finishLine, jumps, sections, bridge } = douro

// Great rocks beside the ridge, placed by hand where they frame a view: how far
// along, on which side, metres from the edge and size.
const tors = [
  [26, -1, 1.6, 1.9],
  [47, 1, 2.6, 1.3],
  [70, -1, 1.1, 1.5],
  [206, 1, 0.9, 1.7],
  [228, -1, 1.2, 2.3],
  [248, 1, 1.6, 1.4],
  [316, 1, 2.2, 2.4],
  [356, -1, 3.4, 1.8],
  [412, -1, 0.9, 2.2],
  [424, 1, 1.5, 1.5],
  [466, 1, 1.3, 2.1],
  [500, -1, 2.6, 1.6],
  [620, 1, 1.1, 2],
  [636, -1, 1.4, 1.7],
  [660, 1, 1.4, 1.5],
]
// What stands along each edge, from where to where.
const ramp = (b, s, k, fine) => rail(b, s, s + 1, k, fine, { every: 2 })
const yard = (b, s, k, fine) => whiteWall(b, s, s + 1, k, fine)
const wall = (b, s, k, fine) => (fine || s % 4 === 0) && dryWall(b, s, s + (fine ? 1 : 4), k, fine)
const rocks = (b, s, k, fine) => stones(b, s, k, fine)
const trees = (b, s, k, fine) => woodland(b, s, k, fine, stones)
const bank = (b, s, k, fine) =>
  (fine || s % 4 === 0) && dryWall(b, s, s + (fine ? 1 : 4), k, fine, { top: () => 0.62, mat: 'schist' })
// Vines grow in rows on every terrace beside the lane. Those next to it hold on
// to posts: that is the edge on the level fields.
const rows = [1.5, 3.3, 5.2, 8.2, 10, 11.9, 15, 17, 19.3, 21.6]
const level = [0.36, 2.2, 4, 5.8, 7.6, 9.4, 11.2, 12.9, 15, 17, 19.3]
function vineyard(b, s, k, fine, from = 0) {
  if (!fine && s % 4) return
  const t = s + (fine ? 1 : 4)
  const field = fields(s) && k < 0
  const seed = Math.floor(s / 31)
  for (const [i, n] of (field ? level : rows).entries()) {
    if (n < from || (fine && n > 14 && s % 2)) continue
    const tone = 0.86 + 0.24 * rnd(seed, i, k + 5)
    vineRow(b, s, fine && n > 14 ? s + 2 : t, k, n, { tint: tone }, fine && n < 7)
  }
  if (!fine) return
  if (field && s % 3 === 0) {
    const p = edge(s, k, 0.2, -0.3)
    b.solid.tube([p, up(p, 1.75)], [0.055, 0.045], hue(0x8a7458), 6)
  }
}
const borders = [
  [0, 16, ramp],
  [16, 94, rocks],
  [94, 150, yard],
  [164, 184, yard],
  [184, 516, rocks],
  [516, 540, bank],
  [564, 606, bank],
  [606, 670, rocks],
  [
    670,
    742,
    (b, s, k, fine) => {
      if (k > 0) plankBridge(b, s, s + 1, fine)
      // The forest climbs the slope the bridge leads to, clear of its ropes.
      if (s >= 712) thicket(b, s, k, fine, 1)
    },
  ],
  [742, 1226, trees],
  [1226, 1396, wall],
  [1396, 1604, (b, s, k, fine) => k > 0 && wall(b, s, k, fine)],
  [1604, 2056, wall],
  [2056, 2062, bank],
  [2312, 2320, bank],
  [2320, 2346, (b, s, k, fine) => barrier(b, s, s + 1, k, fine)],
  [2346, 2349, bank],
  [2434, 2452, bank],
  [2470, 2514, bank],
  [2514, 2690, wall],
  [2690, 2790, (b, s, k, fine) => barrier(b, s, s + 1, k, fine)],
  [
    2842,
    2960,
    (b, s, k, fine) => {
      rail(b, s, s + 1, k, fine, { every: 4, high: 0.72 })
      if (s % 4 === 2) bale(b, s, k)
    },
  ],
  [2960, 3006, (b, s, k, fine) => barrier(b, s, s + 1, k, fine)],
  [3006, 3240, pier],
]
// Olive trees stand in loose rows on the last slopes: metres from the edge.
const groves = [3.7, 9.4, 15, 21, 28, 36]
function grove(b, s, k, fine) {
  for (const [i, n] of groves.entries()) {
    if ((s + i * 3 + (k > 0 ? 2 : 0)) % 7) continue
    if ((s > 2836 && n < 5) || (s < 2514 && n < 8)) continue
    if (rnd(s, k, 160 + i) > 0.8) continue
    olive(
      b,
      foothold(s + 2 * rnd(s, k, 170 + i), k, n + 2.4 * (rnd(s, k, 180 + i) - 0.3), fine),
      s * 7 + i + k,
      fine && i < 4,
    )
  }
}

// Grass, ferns and heather around the trail, in drifts.
function meadow(grass, s, k) {
  const r = (i, j) => rnd(s, k, 200 + i * 7 + j)
  // The slope at the far end of the plank bridge faces the rider, so it is overgrown.
  const wild = s < 700 ? 1 : s < 750 ? 0.75 : s < 1226 ? 0.3 : s < 2060 ? 0.35 : s < 2516 ? 0 : 0.9
  for (let i = 0; i < 15; i++) {
    const n = 0.22 + 10 * r(i, 1) ** 1.8
    const p = beside(s + r(i, 2), k, n)
    const drift = 0.62 + 0.75 * noise(p[0] / 4.5, p[2] / 4.5, 91)
    if (r(i, 3) > drift * wild) continue
    const size = (0.4 + 0.45 * r(i, 4)) * (0.75 + 0.5 * Math.min(1, n))
    grass.straw.add(p, size, hue(s < 1226 ? 0xd9ab56 : 0xd8b765, 0.55 + 0.6 * r(i, 5)), r(i, 6) * 6.3)
  }
  if (s < 730 && r(0, 41) < 0.55) {
    const p = beside(s + r(0, 42), k, 1.4 + 9 * r(0, 43))
    grass.heath.add(
      p,
      0.4 + 0.6 * r(0, 44),
      hue(r(0, 45) < 0.4 ? 0x8a5a68 : 0x6d7038, 0.6 + 0.35 * r(0, 46)),
      r(0, 47) * 6.3,
    )
  }
  if (s >= 706 && s < 1226)
    for (let i = 0; i < 4; i++) {
      const n = 0.7 + 8 * r(i, 51) ** 1.4
      if (r(i, 52) > 0.75) continue
      grass.fern.add(
        beside(s + r(i, 53), k, n),
        0.5 + 0.5 * r(i, 54),
        hue(0x74904a, 0.6 + 0.4 * r(i, 55)),
        r(i, 56) * 6.3,
      )
    }
}

// Scenery of 40 m of the course. `fine` adds what only counts close by. The
// work is cut into short pieces, so that riding on never has to wait for it.
export function* block(b, start, fine, group) {
  const end = Math.min(start + 40, finishLine + 40)
  const here = (s) => s >= start && s < start + 40
  yield* lay(b, start, fine)
  yield
  lane(b, start, fine)
  yield
  const grass = fine && { straw: new Tufts('straw'), fern: new Tufts('fern'), heath: new Tufts('heath') }
  if (here(0)) {
    yield* summit(b, fine)
    if (fine) heather(grass)
  }
  for (let s = start; s < end; s++) {
    const jump = gapAt(s)
    const border = borders.find(([from, to]) => s >= from && s < to)?.[2]
    for (const k of [-1, 1]) {
      if (!jump) border?.(b, s, k, fine)
      if ((!jump || jump.lip === 2004) && s >= 1234 && s < 2056 && !(s >= 1786 && s < 1892))
        vineyard(b, s, k, fine, jump ? 8 : 0)
      if (
        fine &&
        s < 2960 &&
        !(s >= 684 && s < 706) &&
        !(s >= 98 && s < 184) &&
        !(s >= 2058 && s < 2512) &&
        !(jump && s > 2780)
      )
        meadow(grass, s, k)
      if (fine && !jump && plaza(s) && !(s > 2430 && s < 2456) && s % 3 === 0 && !gapAt(s + 2))
        crowd(b, s, k, 1.1)
      if ((s >= 2478 && s < 2784) || (s >= 2848 && s < 2956)) grove(b, s, k, fine)
    }
    if (tunnel(s)) vault(b, s, fine)
    if (wood(s) && !jump && !bridge(s) && s < 3000) boards(b, s, s + 1, fine)
    if (fine && stair(s) && manner(s) === 'roots') roots(b, s)
    if (s % 4 === 3) yield
  }
  for (const [s, k, n, size] of tors) if (here(s)) tor(b, s, k, n, size, s, fine)
  for (const mill of mills) if (here(mill.s)) windmill(b, mill, fine)
  if (here(116)) {
    const { a } = route(116)
    chapel(b, beside(116, -1, 4.4), a - Math.PI / 2 - 0.12, fine)
    stoneCross(b, beside(133, 1, 5.2), route(133).a)
  }
  if (fine)
    for (const s of [98, 104, 128, 138, 146, 172])
      if (here(s)) bunting(b, edge(s, -1, 0.3, 3.4), edge(s, 1, 0.3, 3.5), 0.55, s)
  for (const jump of jumps) {
    if (!here(jump.lip)) continue
    if (jump.lip < 1200) rubble(b, jump, fine)
    if (jump.lip === 946) fallenOak(b, jump, fine)
    // Between the terraces the riders fly over rows of vines.
    if (jump.lip >= 1420 && jump.lip <= 1560)
      for (let s = jump.lip + 2; s < jump.lip + jump.gap - 1; s += 2.2) {
        const floor = (at, x) => (x > route(at).w + 0.8 ? beside(at, 1, x - route(at).w)[1] : floorOf(jump))
        vinesAcross(
          b,
          s,
          -route(s).w - 13,
          route(s).w + 0.5,
          floor,
          0.85 + 0.25 * rnd(jump.lip, Math.round(s)),
        )
      }
  }
  village(b, start, fine)
  if (here(1830)) farmRoad(b, gapAt(1830), fine)
  if (here(2004)) tank(b, gapAt(2004), fine)
  if (here(2092)) church(b, fine)
  // Kept until the rider has landed behind the station.
  if (here(2826)) railway(b, fine)
  if (here(2982)) lodges(b)
  if (here(3006)) quay(b, fine)
  if (here(finishLine)) finish(b, fine)
  if (here(finishLine) && fine) pierHead(b)
  for (const s of gates)
    if (here(s)) gate(b, s, sections.find(({ at }) => at === s)?.name.toUpperCase() ?? 'VALE DO DOURO', fine)
  yield
  if (!fine) return
  for (const tufts of Object.values(grass)) yield tufts.mesh(tuftMaterial(), group)
}
