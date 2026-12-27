import { add, hue, lerp, up } from './kit.js'
import { cab, car } from './newyork-cars.js'
import { bulb } from './newyork-parts.js'
import { shine, tones } from './newyork-light.js'
import { amberLight, armLamp, blade, blueLight, board, bulbs, cone, crowds, deck, iron, mark, markLamps, pine, planks, steps, sweep, vapour } from './newyork-lane.js'
import { ad, coat, crown, door, drain, fireEscape, flank, flankLine, gangway, hungSign, lampOn, wall, wallSign } from './newyork-houses.js'
import { laundry } from './newyork-rooftop.js'
import { beside, curve, edge, gapAt, point, route, site, stair } from './newyork-plan.js'
import { poster, sign } from './newyork-signs.js'
import { lastRoof } from './newyork-roofs.js'
import { bar, on } from './newyork-steel.js'
import { rnd, smooth } from './utils.js'

// Behind the houses: a crooked slot between brick walls, down iron stairs, over
// a loading dock and through a backyard, out onto the platform above the street.
const from = 1128,
  to = 1586
const yard = [1412, 1464],
  dock = [1284, 1320],
  platform = [1584, 1606]
// Below the two jumps: from, to, how deep, and the height of the ground beside
// the lane at both ends.
const pits = [
  [1296, 1305, 1.7, 0.5],
  [1438, 1448, 2.9, -0.15],
]
const open = (s) => s >= yard[0] && s < yard[1]
// How far the walls stand back from the lane.
const back = (s) => 0.05 + 4.6 * smooth(yard[0] - 1, yard[0] + 3, s) * smooth(yard[1] + 1, yard[1] - 3, s) + 2.2 * smooth(dock[0], dock[0] + 2, s) * smooth(dock[1], dock[1] - 2, s)

// Bare brick in several colours, and brick under old paint: white, grey, green.
export const bricks = [
  [0.82, 0.8, 0.74],
  [1.05, 1.45, 1.3],
  [1.35, 2.35, 2.6],
  [0.66, 0.72, 0.7],
  [0.62, 1.42, 1.45],
  [1.2, 1.7, 1.6],
  [0.9, 1.75, 2.1],
]
// What the walls wear up to the height of a man.
const dados = [0x3e5a4c, 0x43605f, 0x988d75, 0x664038, 0x8a7350, 0x4b586a]
const houses = []
for (const k of [-1, 1]) {
  let s = from + (k > 0 ? 3 : 0),
    i = 0,
    before = null
  while (s < to - 0.1) {
    // Every house keeps its own dice, `s` moves on.
    const own = Math.round(s * 3)
    const r = (n) => rnd(own, k, n + 400)
    const long = 9 + 8 * r(1)
    const t = to - s - long < 6 ? to : s + long
    const y = route((s + t) / 2).y
    // Two tall houses make the mouth of the alley on the last roof.
    const first = i === 0
    const high = first ? (k < 0 ? 12.6 : 17.4) : s < 1150 ? 15 + 4 * r(2) : 13 + 17 * r(2) * (open(s) ? 0.7 : 1)
    houses.push({
      before,
      s,
      t,
      k,
      i: i++,
      seed: Math.round(s * 7) + k,
      n: back,
      deep: first ? (k < 0 ? 16 : 22) : 9,
      top: Math.round((y + high) * 2) / 2,
      // The walls reach down to the floor of the pits.
      foot: (d) => route(d).y - (pits.some(([lip, land]) => d > lip - 3.4 && d < land + 3.4) ? 3.4 : 0.45),
      // Neighbours never wear the same colour.
      paint: bricks[(i * 3 + (k > 0 ? 2 : 0) + ((r(3) * 2) | 0)) % bricks.length].map((v) => v * (0.72 + 0.3 * r(4))),
      style: 1,
      lit: 0.4 + 0.25 * r(5),
      size: r(6) < 0.3 ? [0.95, 1.5] : [1.2, 1.7],
      pitch: 2.4 + 0.8 * r(7),
      band: !first && r(23) < 0.55 && { high: 1.75 + 0.45 * r(24), paint: coat(dados[(r(25) * dados.length) | 0], 0.8 + 0.4 * r(26)) },
      r,
    })
    before = houses.at(-1)
    s = t
  }
}
// Wall lamps, mostly where the lane turns and where the stairs begin.
const lampPlaces = [1134, 1144, 1153, 1162, 1171, 1181, 1190, 1200, 1210, 1219, 1228, 1238, 1247, 1257, 1267, 1277, 1287, 1312, 1322, 1332, 1342, 1352, 1361, 1371, 1381, 1391, 1401, 1410, 1470, 1480, 1490, 1499, 1508, 1518, 1528, 1538, 1548, 1558, 1568, 1579]
const lamps = lampPlaces.map((s, i) => ({ s, k: i % 2 ? 1 : -1, h: 3.15 + 0.4 * rnd(s, 3), tone: rnd(s, 8) < 0.7 ? 'sodium' : 'bulb' }))
// Neon at the end of every straight, on the wall that faces the rider.
const neons = [
  ['BAR', 1190, 1, 'red', 1],
  ['BILLIARDS', 1257, -1, 'green', 0.8],
  ['ROOMS', 1330, 1, 'red', 1],
  ['LAUNDRY', 1390, 1, 'cyan', 0.8],
  ['LIQUORS', 1473, -1, 'red', 0.8],
  ['arrow', 1529, 1, 'sodium', 1],
  ['STAGE DOOR', 1562, -1, 'white', 0.8],
]
const hungs = [
  ['|JAZZ', 1206, -1, 'blue'],
  ['|HOTEL', 1275, 1, 'red'],
  ['|DANCE', 1346, -1, 'pink'],
  ['|STEAKS', 1405, -1, 'red'],
  ['|DINER', 1482, 1, 'cyan'],
  ['|TANGO', 1544, 1, 'gold'],
]
// Old advertisements at the height of the riders, on the outside of the bends: which
// one, from where, on which side and how wide.
const painted = [
  [1, 1196.4, -1, 4],
  [4, 1335.4, 1, 4],
  [3, 1395, 1, 4],
  [0, 1424.5, -1, 7],
  [4, 1451.5, 1, 6.4],
  [2, 1478.6, -1, 4],
  [5, 1535.6, 1, 4],
]
const above = (d) => (open(d) ? 3.1 : 0.86)
// Bridges of iron cross over the straights and before the stairs.
const crossings = [1147.4, 1212.6, 1280.4, 1348.6, 1407.6, 1486.8, 1546.2]
// What else the walls carry at that height: a door here and there, and rows of
// posters where there is still room.
for (const h of houses) {
  if (h.s < 1140) {
    h.clear = 2.5
    continue
  }
  const { s, t, k, r } = h
  const ads = painted.filter(([, d, side]) => side === k && d < t && d > s)
  const busy = ads.map(([, d, , wide]) => [d, d + wide])
  const room = (a, c) => a > s + 0.4 && c < t - 0.4 && busy.every(([p, q]) => c < p - 0.2 || a > q + 0.2)
  const d = s + 1.6 + r(14) * 3
  if (r(13) < 0.6 && !stair(d) && !stair(d + 1) && room(d, d + 1)) {
    h.door = d
    busy.push([d, d + 1])
  }
  if (r(19) < 0.62 && !(t > dock[0] && s < dock[1]))
    for (let count = 2 + ((r(20) * 4) | 0), n = 0; count > 1 && !h.posters; n++) {
      const long = count * 0.86,
        a = s + 0.6 + r(60 + n) * (t - s - 1.2 - long)
      if (room(a, a + long) && !stair(a)) h.posters = [a, count]
      else if (n % 6 === 5) count--
    }
  h.clear = h.door || h.posters ? 2.5 : 1.1
  h.blind = (q, w0, w1) => ads.some(([, d, , wide]) => q > d - 1.3 && q < d + wide + 1.3 && w0 < route(d).y + above(d) + wide / 1.5 + 0.2 && w1 > route(d).y + above(d) - 0.2)
}
// Iron stairs hang just above the heads of the riders, above all on the outside of
// a bend, where the wall faces them. Lamps and signs have been given their places
// before. The storeys of the house follow: every floor of the stairs lies at a row
// of window sills.
const taken = [
  ...lamps.map(({ s, k }) => [s - 0.5, s + 0.5, k]),
  ...neons.map(([name, s, k]) => [s - 0.2, s + sign(name).wide * 0.9, k]),
  ...hungs.map(([, s, k]) => [s - 0.7, s + 0.7, k]),
  ...painted.map(([, s, k, wide]) => [s, s + wide, k]),
  ...crossings.flatMap((s) => [-1, 1].map((k) => [s - 0.9, s + 0.9, k])),
]
const irons = [0x7d4230, 0x64786c, 0x85898a, 0x566066]
for (const h of houses) {
  if (h.s < 1140) continue
  const wide = 3.6
  let best = null
  for (let s = h.s + 0.7; s < h.t - wide - 0.6; s += 0.3) {
    if (gapAt(s) || gapAt(s + wide) || Math.abs(back(s) - back(s + wide)) > 0.12) continue
    if (taken.some(([a, c, k]) => k === h.k && a < s + wide + 0.2 && c > s - 0.2)) continue
    const bend = curve(s + wide / 2) * -h.k
    if (!best || bend > best.bend + 0.002) best = { s, bend }
  }
  if (!best || (best.bend < 0.011 && h.r(11) > 0.7)) continue
  const y = route(best.s).y,
    low = open(best.s) ? 2.9 : 3.15 + 0.4 * h.r(32)
  const floors = Math.max(2, Math.round((h.top - y - low) / 3.4))
  h.top = y + low + 3.4 * floors
  h.escape = {
    s: best.s,
    k: h.k,
    n: back(best.s),
    seed: h.seed,
    paint: irons[h.i % 4],
    levels: Array.from({ length: Math.min(floors, 4) }, (_, i) => y + low + 3.4 * i).reverse(),
  }
}
const vents = [1148, 1181, 1210, 1236, 1262, 1304, 1336, 1372, 1399, 1448, 1478, 1508, 1536, 1558]

// Neon mixes with the lamps, or the bricks would drown in one colour.
const soft = (tone, k) => tones[tone].map((v) => v + (1 - v) * k)
// The outside of every bend carries a line of light, so do both sides of the stairs.
const guides = []
for (let s = from + 14; s < to - 2; s++) {
  if (open(s) || (s >= dock[0] && s < dock[1])) continue
  const bend = curve(s + 0.5)
  for (const k of [-1, 1]) if (stair(s) || (Math.abs(bend) > 0.011 && k === -Math.sign(bend))) guides.push([s, k])
}

export function alleyLamps() {
  mouthLamps()
  for (const { escape } of houses) if (escape) shine(edge(escape.s + 1.9, escape.k, escape.n - 0.45, escape.levels.at(-1) + 2.25 - route(escape.s + 1.9).y), 'bulb', 9, 8.5, 1.3)
  for (const [s, k] of guides) if (s % 3 === 0) shine(edge(s, k, -0.12, 0.5), k < 0 ? 'gold' : 'blue', 0.55, 4, 0.5)
  // Large and soft, with a little light between them, so that the walls do not
  // flash by at the speed of the race.
  for (const [i, { s, k, h, tone }] of lamps.entries()) {
    shine(edge(s, k, back(s) - 0.42, h - 0.15), tone, 19, 11, 1.7)
    const next = lamps[i + 1]
    if (next && next.s - s < 14) shine(edge((s + next.s) / 2, k, -0.4, 2.6), tone, 9, 10, 1.7)
  }
  for (const [, s, k, tone, power] of neons) for (const d of [0.4, 1.6, 2.8]) shine(edge(s + d, k, back(s) - 0.5, 3.1), soft(tone, 0.32), 2.7 * power, 8, 1.2)
  for (const [, s, k, tone] of hungs) for (const h of [3.6, 5]) shine(edge(s, k, -0.5, h), soft(tone, 0.32), 3.4, 8.5, 1.3)
  for (const s of crossings) {
    shine(point(s, 0, 3.05), 'bulb', 13, 8.5, 1.2)
    shine(point(s - 1.6, 0, 4.6), 'bulb', 7, 6, 1)
  }
  for (const [, s, k, wide] of painted) shine(edge(s + wide / 2, k, back(s) - 1, above(s) + wide / 1.5 + 0.5), 'bulb', open(s) ? 26 : 9, open(s) ? 12 : 8, 1.4)
  markLamps(from + 14, yard[0], 0.2)
  markLamps(yard[1], platform[1] - 1, 0.2)
  for (let i = 0; i < 9; i++) shine(point(yard[0] + 3 + i * 5.6, 0, 3.7), 'bulb', 17, 14, 1.8)
  for (const s of [1290, 1300, 1311]) shine(edge(s, 1, 1.6, 3.4), 'bulb', 7, 10, 0.9)
  for (const [lip, land] of pits) for (const k of [-1, 1]) shine(edge((lip + land) / 2, k, 1.6, -0.6), 'bulb', 8, 9, 1.2)
  for (const s of [1588, 1597, 1604]) shine(edge(s, 1, 0.2, 3), 'sodium', 6, 11, 0.9)
}

// The fronts of the first two houses, towards the last roof: an old advertisement
// under three lamps on the left, windows, a fire escape and neon on the right.
const mouth = houses.filter((h) => !h.before).map((h) => ({ ...h, floor: lastRoof(edge(h.s, h.k)[2]), line: flankLine(h, lastRoof(edge(h.s, h.k)[2])) }))
const onWall = ({ line: { p, q } }, d, y, out = 0) => {
  const long = Math.hypot(q[0] - p[0], q[2] - p[2])
  const [i, j] = [(q[0] - p[0]) / long, (q[2] - p[2]) / long]
  return [p[0] + i * d - j * out, y, p[2] + j * d + i * out]
}
const spots = [4.4, 8, 11.6]
function mouthLamps() {
  const [left, right] = mouth
  for (const d of spots) shine(onWall(left, d, left.top - 1.5, 1.5), 'bulb', 30, 13, 1.7)
  for (const d of [4, 9, 14]) shine(onWall(left, d, left.floor + 2.4, 2.2), 'sodium', 9, 10, 1.6)
  shine(onWall(right, 2.3, right.floor + 4.4, 1), 'gold', 9, 9, 1.2)
  shine(onWall(right, 1.3, right.floor + 8, 2.6), soft('red', 0.3), 11, 11, 1.4)
  for (const d of [6.4, 13, 19]) shine(onWall(right, d, right.floor + 3.6, 1.3), 'sodium', 15, 12, 1.5)
  for (const h of [6, 9.4]) shine(onWall(right, 10.7, right.floor + h, 2.4), 'bulb', 12, 9, 1.4)
}
function mouthFronts(b, fine) {
  const [left, right] = mouth
  flank(b, left, left.floor - 1, fine, { clear: 99 })
  ad(b, left, 1, 2.9, left.floor + 3.2, 10.2)
  for (const d of spots) armLamp(b, onWall(left, d, left.top - 1.2), add(onWall(left, 0, 0, 1.25), onWall(left, 0, 0), -1), { fine, size: 1.9 })
  flank(b, right, right.floor - 1, fine, { lit: 0.56, clear: 2.4, blind: (d) => d < 4.6 })
  const levels = []
  for (let y = right.top - 3.4; y > right.floor + 2.9; y -= 3.4) levels.push(y)
  fireEscape(b, { line: right.line, s: 8.7, levels, wide: 4, out: 1.05, paint: irons[0], seed: 5 }, fine)
  // A tube arrow points into the alley.
  const { u0, u1, v0, v1 } = sign('arrow')
  const [p, q] = [onWall(right, 0.5, right.floor + 3.7, 0.08), onWall(right, 4.4, right.floor + 3.7, 0.08)]
  b.signs.face(p, q, up(q, 1.3), up(p, 1.3), [1, 1, 1], u1, v0, u0, v1)
  blade(b, '|HOTEL', onWall(right, 0.9, right.floor + 5.6, 0.1), add(onWall(right, 0, 0, 1.45), onWall(right, 0, 0), -1), 8.6)
  for (const h of [0.6, 7.8]) b.solid.tube([onWall(right, 0.9, right.floor + 5.6 + h), onWall(right, 0.9, right.floor + 5.6 + h, 0.8)], 0.04, hue(iron), 4)
  for (const d of [6.4, 13, 19]) armLamp(b, onWall(right, d, right.floor + 3.9), add(onWall(right, 0, 0, 0.9), onWall(right, 0, 0), -1), { fine, size: 1.5, light: [1, 0.66, 0.3] })
}

// A vent in a wall: slats in an iron frame, stained by its own steam.
function vent(b, s, k, n) {
  const f = beside(s, k, n)
  const { a } = route(s)
  const c = hue(0x6e7672, 0.55)
  b.solid.block(f(k * 0.02, 1.42, 0), [0.03, 0.6, 0.66], a, hue(0x0c0b0a))
  for (const j of [-0.33, 0.33]) b.gloss.block(f(0, 1.4, j), [0.1, 0.64, 0.05], a, c)
  for (const h of [1.38, 2.02]) b.gloss.block(f(0, h, 0), [0.1, 0.05, 0.7], a, c)
  for (let i = 0; i < 6; i++) {
    const h = 1.47 + i * 0.092
    const [p, q] = [f(-k * 0.045, h, -0.31), f(-k * 0.045, h, 0.31)]
    const [r, o] = [f(k * 0.015, h + 0.07, 0.31), f(k * 0.015, h + 0.07, -0.31)]
    b.gloss.face(p, q, r, o, c, 0, 0, 1, 1, c.map((v) => v * 0.6))
  }
}

// What stands about in a yard.
function bins(b, s, k, n, seed) {
  for (let i = 0; i < 2 + (seed % 2); i++) {
    const d = s + i * 0.62
    if (gapAt(d - 0.35) || gapAt(d + 0.35)) continue
    const p = edge(d, k, n + 0.25 + 0.2 * rnd(seed, i))
    const c = hue(0x5f676b, 0.62 + 0.3 * rnd(seed, i, 2))
    // Two hoops around the can, and a lid with a handle.
    const line = [[0, 0.23], [0.2, 0.24], [0.22, 0.256], [0.24, 0.242], [0.46, 0.252], [0.48, 0.268], [0.5, 0.254], [0.7, 0.265], [0.71, 0.29], [0.75, 0.29], [0.77, 0.25], [0.83, 0.03]]
    b.gloss.tube(line.map(([h]) => up(p, h)), line.map(([, r]) => r), line.map(([h]) => c.map((v) => v * (h > 0.7 ? 1.25 : 0.8 + 0.5 * h))), 11)
    b.gloss.tube([-0.07, -0.05, 0.05, 0.07].map((x, j) => [p[0] + x, p[1] + (j % 3 ? 0.88 : 0.81), p[2]]), 0.011, c, 4)
  }
}
export function crates(b, [x, y, z], seed, count = 4) {
  for (let i = 0; i < count; i++) {
    const r = (n) => rnd(seed, i, n)
    const w = 0.6 + 0.25 * r(1)
    b.timber.block([x + (r(2) - 0.5) * 0.9, y + (i > 1 ? 0.62 : 0), z + (r(3) - 0.5) * 1.3], [w, 0.6, w * 1.2], r(4) * 0.6, hue(pine, 0.55 + 0.3 * r(5)), 1.2)
  }
}

// The floor of a pit and its two ends, from wall to wall.
function pit(b, [lip, land, deep, ground], fine) {
  const y = route(land).y - deep
  sweep(b.asphalt, lip, land, 1, [
    [(s) => -2 * route(s).w - back(s) - 0.2, () => y],
    [(s) => -route(s).w, () => y],
    [(s) => back(s) + 0.2, () => y],
  ], { stride: fine ? 1.6 : 5, tint: hue(0xd9cdb8), over: true })
  for (const s of [lip, land]) {
    const { w } = route(s)
    const wide = w + back(s) + 0.2
    // Under the ramp the wall reaches the planks, beside it the ground.
    for (const [x0, x1, h] of [
      [-wide, -w, ground],
      [-w, w, -0.03],
      [w, wide, ground],
    ]) {
      const [p, q] = s === lip ? [point(s, x1), point(s, x0)] : [point(s, x0), point(s, x1)]
      b.brick.face([p[0], y, p[2]], [q[0], y, q[2]], up(q, h), up(p, h), [1.1, 1.4, 1.3], x0, 0, x1, (p[1] + h - y) / 1.05)
    }
  }
}
function yardThings(b, from, to, fine) {
  // A plank fence at the edge on both sides, a shed under the jump.
  for (const k of [-1, 1]) {
    for (let s = Math.max(from, yard[0] + 1); s < Math.min(to, yard[1] - 1); s += fine ? 0.2 : 2) {
      if (gapAt(s) || gapAt(s + (fine ? 0.2 : 2))) continue
      const r = rnd(Math.round(s * 5), k)
      const high = 1.15 + 0.12 * r
      const p = edge(s, k, 0.012 + 0.02 * r),
        q = edge(s + (fine ? 0.185 : 2), k, 0.012 + 0.02 * r)
      const f = k < 0 ? [p, q] : [q, p]
      b.timber.face(up(f[0], -0.2), up(f[1], -0.2), up(f[1], high), up(f[0], high), hue(pine, 0.42 + 0.3 * r), r, r * 3, r + 0.1, r * 3 + 0.8)
    }
  }
  // Ground of the yard, a little below the ramps.
  for (const k of [-1, 1])
    sweep(b.asphalt, from, to, k, [
      [(s) => back(s) + 0.1, (s) => route(s).y - 0.16],
      [0, (s) => route(s).y - 0.16],
    ].reverse(), { stride: fine ? 2 : 8, tint: hue(0xd9cdb8), over: false })
  // Strings of bulbs from wall to wall, higher over the jump, laundry above them.
  for (let i = 0; i < 9; i++) {
    const s = yard[0] + 3 + i * 5.6
    if (s < from || s >= to) continue
    const flip = i % 2 ? 2.4 : -2.4,
      high = s > pits[1][0] - 3 && s < pits[1][1] + 3 ? 5.6 : 4.55
    const p = edge(s - flip, -1, back(s) - 0.1, high + (i % 3) * 0.35),
      q = edge(s + flip, 1, back(s) - 0.1, high + ((i + 1) % 3) * 0.35)
    bulbs(b, p, q, { dip: 0.75, gap: 0.5, fine })
    if (i % 2 && fine) laundry(b, edge(s + 2, -1, back(s) - 0.1, 5), edge(s + 3, 1, back(s) - 0.1, 5), i * 11, fine, 2.2, false)
  }
  for (const k of [-1, 1])
    for (const [a, c] of [
      [yard[0] + 4, 1436],
      [1450, yard[1] - 5],
    ]) {
      const [p, q] = [Math.max(a, from), Math.min(c, to)]
      if (q > p) crowds(b, p, q, k, 0.45, { fine, rows: 2, thin: 0.25, h: -0.16 })
    }
  const [lip, land] = pits[1]
  if (lip < from || lip >= to) return
  pit(b, pits[1], fine)
  const y = route(land).y
  // The shed: a tarred roof just below the flight.
  const f = beside(1443, 1, -route(1443).w)
  const base = y - 2.9
  for (const [i, j, u, v] of [
    [-2.4, -4.6, 2.4, -4.6],
    [2.4, -4.6, 2.4, 4.6],
    [2.4, 4.6, -2.4, 4.6],
    [-2.4, 4.6, -2.4, -4.6],
  ]) {
    const [p, q] = [f(i, 0, j), f(u, 0, v)]
    b.timber.face([p[0], base, p[2]], [q[0], base, q[2]], [q[0], y - 0.75, q[2]], [p[0], y - 0.75, p[2]], hue(pine, 0.45), 0, 0, 3, 1.4)
  }
  const roofAt = (i, j, h) => {
    const p = f(i, 0, j)
    return [p[0], y + h, p[2]]
  }
  b.roof.face(roofAt(-2.7, -4.9, -0.8), roofAt(0, -4.9, -0.35), roofAt(0, 4.9, -0.35), roofAt(-2.7, 4.9, -0.8), hue(0x8a8780), 0, 0, 1.2, 4)
  b.roof.face(roofAt(0, -4.9, -0.35), roofAt(2.7, -4.9, -0.8), roofAt(2.7, 4.9, -0.8), roofAt(0, 4.9, -0.35), hue(0x8a8780), 0, 0, 1.2, 4)
}

function loadingDock(b, fine) {
  // Concrete platforms at the edge.
  for (const k of [-1, 1]) {
    sweep(b.stone, dock[0], dock[1], k, [
      [0, -0.4],
      [0, 0.5],
      [3, 0.5],
    ], { stride: fine ? 1.5 : 6, tint: hue(0xa9a69c, 0.8) })
    if (fine) for (let s = dock[0] + 1; s < dock[1] - 1; s += 1.5) if (!gapAt(s) && !gapAt(s + 1.5)) board(b, s, s + 1.5, k, { n: -0.008, h: 0.31, high: 0.18, name: 'hazard', back: false })
  }
  pit(b, pits[0], fine)
  // The cab waits below the jump, across the way.
  const turn = route(1300).a + Math.PI / 2
  const spot = point(1300.5, 0)
  spot[1] = route(1305).y - 1.7
  car(b, site(spot, turn), cab, 5, { fine, taxi: true, lights: 1, turn })
  if (fine) for (const [s, k] of [[1288, -1], [1309, -1], [1314, 1], [1289, 1]]) crates(b, edge(s, k, 1.3, 0.5), s, 5)
  for (const s of [1286.5, 1291.5, 1308, 1313]) for (const k of [-1, 1]) rollerDoor(b, s, k, back(s + 1.5) - 0.02, 0.5, fine, rnd(s, k, 9) < 0.5)
}
// What shows below a door that is pulled up a little: a lit floor and the back of
// a store, crates and somebody's legs dark against it. `out` points to the lane.
function store(b, p, q, out, seed, fine) {
  if (!fine) return b.glow.face(p, q, up(q, 0.7), up(p, 0.7), [0.3, 0.18, 0.08])
  const quad = (kit, [t0, t1], [y0, y1], d, c, low) => {
    const at = (t, y) => add(up(lerp(p, q, t), y), out, d)
    kit.face(at(t0, y0), at(t1, y0), at(t1, y1), at(t0, y1), c, 0, 0, 1, 1, low)
  }
  quad(b.glow, [0, 1], [0, 0.16], 0, [0.4, 0.25, 0.11], [0.62, 0.41, 0.19])
  quad(b.glow, [0, 1], [0.16, 0.7], 0, [0.13, 0.075, 0.03], [0.34, 0.21, 0.09])
  const dark = [0.03, 0.022, 0.016]
  const at = 0.12 + 0.3 * rnd(seed, 31)
  quad(b.solid, [at, at + 0.17], [0.08, 0.52], 0.01, dark)
  quad(b.solid, [at + 0.12, at + 0.32], [0.05, 0.31], 0.014, dark)
  for (const d of [0, 0.055]) quad(b.solid, [at + 0.42 + d, at + 0.455 + d], [0.05, 0.7], 0.01, dark)
}
// A roller door in a wall, pulled up a little where light falls out below it.
export function rollerDoor(b, s, k, n, h, fine, lit) {
  const [p, q] = k < 0 ? [edge(s, k, n, h), edge(s + 3.2, k, n, h)] : [edge(s + 3.2, k, n, h), edge(s, k, n, h)]
  const foot = lit ? 0.7 : 0,
    paint = hue([0x6f7c78, 0x5a6d66, 0x7a6a58][Math.floor(rnd(Math.round(s), k, 62) * 3)])
  // Ribbed steel, one sheet above the other.
  const sheets = fine ? Math.round((2.7 - foot) / 0.62) : 1
  for (let i = 0; i < sheets; i++) {
    const [y, z] = [i, i + 1].map((j) => foot + ((2.7 - foot) * j) / sheets)
    b.steel.face(up(p, y), up(q, y), up(q, z), up(p, z), paint, ...on('flutes', s + i * 1.3, s + i * 1.3 + 3.2))
  }
  if (lit) store(b, p, q, add(edge(s + 1.6, k, n - 1, h), edge(s + 1.6, k, n, h), -1), Math.round(s), fine)
  if (!fine) return
  bar(b.steel, up(p, foot + 0.05), up(q, foot + 0.05), [0, 1, 0], 0.13, 0.05, hue(0xb0a48c), { name: 'flange', start: s })
  for (const e of [p, q]) b.solid.block(e, [0.1, 2.8, 0.1], route(s).a, hue(iron))
  b.solid.block(up(lerp(p, q, 0.5), 2.7), [0.16, 0.24, 3.4], route(s).a, hue(iron))
}
// Sheets that somebody has pasted up in a row, on old paper: a white one would
// flash right beside the rider.
export function posters(b, first, k, n, count, seed) {
  // Every sheet of a row is a different one.
  const step = rnd(seed, 25) < 0.5 ? 1 : 5
  for (let i = 0; i < count; i++) {
    const d = first + i * 0.86
    if (stair(d)) break
    const { u0, u1, v0, v1 } = poster(Math.floor(rnd(seed, 22) * 6) + i * step)
    const h = 0.78 + 0.05 * rnd(seed, 23 + i)
    const place = (s) => edge(s, k, (typeof n === 'function' ? n(s) : n) - 0.062, h)
    const [e, f] = k < 0 ? [place(d), place(d + 0.78)] : [place(d + 0.78), place(d)]
    // Some have hung there for years, some were pasted up last night.
    const old = rnd(seed, 40 + i)
    b.print.face(e, f, up(f, 1.5), up(e, 1.5), [0.52 + 0.28 * old, 0.5 + 0.24 * old, 0.5 + 0.1 * rnd(seed, 50 + i)], u0, v0, u1, v0 + (v1 - v0) * 0.98)
  }
}

function loadingPlatform(b, p, q, fine) {
  // Out of the houses: an iron platform at the height of the second floor.
  planks(b, p, q, { fine, tint: 0x9d8465 })
  for (const k of [-1, 1]) {
    sweep(b.gloss, p, q, k, [
      [0, -0.5],
      [0, 0.34],
      [0.12, 0.34],
      [0.12, -0.5],
    ], { stride: 3, tint: hue(0x4d5a58) })
    for (let s = Math.ceil(p / 2) * 2; s < q; s += 2) {
      b.gloss.block(edge(s, k, 0.05, 0.3), [0.05, 0.85, 0.05], route(s).a, hue(0x4d5a58))
      if (s + 2 <= q) for (const h of [0.72, 1.14]) b.gloss.tube([edge(s, k, 0.05, h), edge(s + 2, k, 0.05, h)], 0.026, hue(0x5f6f6c), 5)
      if (Math.round(s) % 6 === 0) b.solid.block(edge(s, k, 0.2, -9), [0.24, 8.8, 0.24], route(s).a, hue(iron))
    }
    crowds(b, p, q - 1, k, 0.3, { fine, rows: 1, thin: 0.3, turn: 0.62 })
    sweep(b.timber, p, q, k, [
      [0.12, -0.05],
      [1.6, -0.05],
      [1.6, -0.4],
    ], { stride: 4, tint: hue(pine, 0.6) })
  }
  for (const s of [1588, 1597, 1604]) if (s >= p && s < q) {
    const e = edge(s, 1, 0.3)
    b.solid.tube([e, up(e, 3.2)], 0.04, hue(iron), 5)
    bulb(b.glow, up(e, 3.2), 0.12, [1, 0.7, 0.36], fine)
  }
}

export function* alley(b, start, end, fine) {
  const within = (a, c, draw) => {
    const [p, q] = [Math.max(start, a), Math.min(end, c)]
    if (q - p > 0.01) draw(p, q)
  }
  // --- ground
  const paved = (p, q) =>
    deck(b.asphalt, p, q, { stride: fine ? 1 : 5, cols: fine ? 3 : 1, tint: hue(0xe6dcc8), scale: 2, shade: fine ? (s, j) => 0.82 + 0.28 * rnd(Math.floor(s / 1.7), j, 4) - (j === 1 ? 0.12 : 0) : undefined })
  for (const [a, c, kind] of [
    [1140, 1150],
    [1150, 1178, 's'],
    [1178, 1216],
    [1216, 1242, 's'],
    [1242, 1290],
    [1290, 1296, 'w'],
    [1305, 1311, 'w'],
    [1311, 1350],
    [1350, 1376, 's'],
    [1376, 1432],
    [1432, 1438, 'w'],
    [1448, 1454, 'w'],
    [1454, 1490],
    [1490, 1514, 's'],
    [1514, 1584],
  ])
    within(a, c, (p, q) => (kind === 's' ? steps(b, b.solid, p, q, { fine, tint: hue(0x6f7272, 0.8), nose: 0xe8b04a }) : kind === 'w' ? planks(b, p, q, { fine }) : paved(p, q)))
  yield
  // --- houses
  for (const h of houses) {
    if (h.t <= start || h.s >= end) continue
    // A house belongs to the block it begins in.
    if (h.s < start && start > 1129) continue
    wall(b, h, fine)
    if (fine) yield
    crown(b, h, fine)
    // Where a house rises above the one before, its side shows.
    if (h.before && h.top - h.before.top > 1.8) flank(b, h, h.before.top - 0.8, fine)
    // A plinth of worn concrete exactly at the edge.
    if (!open(h.s) || !fine)
      sweep(b.stone, h.s, h.t, h.k, [
        [(d) => Math.max(0, back(d) - 0.05), (d) => route(d).y - 0.4],
        [(d) => Math.max(0, back(d) - 0.05), (d) => route(d).y + 0.62],
        [(d) => back(d), (d) => route(d).y + 0.67],
      ], { stride: fine ? 1.4 : 6, tint: hue(0xc4bca8, 0.74), shade: (d) => 0.8 + 0.3 * rnd(Math.floor(d / 1.4), h.k) })
    if (!fine) continue
    const { r } = h
    if (h.s > 1140) {
      const y = route((h.s + h.t) / 2).y
      if (h.escape) {
        fireEscape(b, h.escape, fine)
        const { s, levels } = h.escape
        const lamp = (n) => {
          const p = edge(s + 1.9, h.k, n)
          return [p[0], levels.at(-1) + 2.3, p[2]]
        }
        armLamp(b, lamp(h.escape.n), add(lamp(h.escape.n - 0.4), lamp(h.escape.n), -1), { fine })
      }
      drain(b, h.s + 0.35, h.k, y - 2, h.top - 1, { n: back(h.s) + 0.03 })
      if (h.door) door(b, h.door, h.k, route(h.door).y - 0.05, { n: back(h.door) - 0.03, glow: r(15) < 0.6, tint: [0x4c5a4e, 0x6b3a2c, 0x3b4650][(r(16) * 3) | 0] })
      if (h.posters) posters(b, h.posters[0], h.k, back, h.posters[1], h.seed)
      // Cables and pipes along the wall, around every bend with it.
      for (const [q, high, thick] of [
        [17, 2.75, 0.035],
        [18, 3, 0.022],
      ]) {
        if (r(q) > 0.7) continue
        const n = Math.ceil((h.t - h.s) / 1.6)
        const at = (i) => h.s + ((h.t - h.s - 0.1) * i) / n
        b.solid.tube(Array.from({ length: n + 1 }, (_, i) => edge(at(i), h.k, back(at(i)) - thick, high - 0.05 * Math.sin(i * 1.4) ** 2)), thick, hue(0x3c3f40), 5)
      }
    }
    yield
  }
  if (start <= from && end > from) mouthFronts(b, fine)
  yield
  for (const [i, s, k, wide] of painted) if (s >= start && s < end) ad(b, { k, n: back }, i, s, route(s).y + above(s), wide)
  for (const [i, s] of crossings.entries()) if (s >= start && s < end) gangway(b, s, { half: route(s).w + back(s), high: 3.36, paint: irons[(i * 3 + 1) % 4], seed: Math.round(s) }, fine)
  yield
  for (const { s, k, h, tone } of lamps) if (s >= start && s < end) {
    lampOn(b, s, k, h, fine, { n: back(s), light: tone === 'sodium' ? [1, 0.66, 0.3] : [1, 0.86, 0.6] })
    if (fine) cone(b, add(edge(s, k, back(s) - 0.4, h - 0.1), [0, 0, 0]), 2.6, 1.15, tone === 'sodium' ? [1, 0.6, 0.27] : [1, 0.8, 0.55], 0.12)
  }
  for (const [name, s, k] of neons) if (s >= start && s < end) wallSign(b, name, s, k, 2.75, name === 'arrow' ? 0.9 : 0.78, { n: back(s) })
  for (const [name, s, k] of hungs) if (s >= start && s < end) hungSign(b, name, s, k, 3.1, 3.4, 0.56, { n: back(s) })
  yield
  for (const s of vents) if (s >= start && s < end) {
    const k = rnd(s, 3) < 0.5 ? -1 : 1
    const n = back(s)
    if (fine) {
      vent(b, s, k, n)
      if (open(s) || rnd(s, 5) < 0.5) bins(b, s + 1.2, k, Math.max(n - 0.7, 0.1), s)
    }
    vapour(b, edge(s, k, n - 0.06, 1.6), { size: 1.25, count: fine ? 7 : 3, seed: s, color: [0.36, 0.27, 0.2] })
  }
  yield
  within(...yard, (p, q) => yardThings(b, p, q, fine))
  yield
  if (start <= dock[0] && end > dock[0]) loadingDock(b, fine)
  yield
  within(...platform, (p, q) => loadingPlatform(b, p, q, fine))
  // Laundry high above the slot.
  if (fine) for (let s = Math.ceil(start / 17) * 17; s < end; s += 17) if (s > 1165 && s < 1570 && !open(s)) laundry(b, edge(s, -1, 0.05, 5.4), edge(s + 0.6, 1, 0.05, 5.6), s, fine, 2.2, false)
  for (const [s, k] of guides) if (s >= start && s < end)
    sweep(b.glow, s, s + 1.001, k, [
      [(d) => Math.max(0, back(d) - 0.058), 0.5],
      [(d) => Math.max(0, back(d) - 0.058), 0.545],
    ], { stride: 1, tint: k < 0 ? amberLight : blueLight })
  within(from + 14, yard[0], (p, q) => mark(b, p, q, 0.2, 0.03, 5, fine))
  within(yard[1], platform[1] - 1, (p, q) => mark(b, p, q, 0.2, 0.03, 5, fine))
}
