import { kyoto } from './courses/kyoto.js'
import { clamp, rnd, smooth } from './utils.js'
import { beside, brookLevel, edge, flown, nearest, yard } from './kyoto-land.js'

const { route, point, gapAt, gates } = kyoto

// How far the lane bulges out over the straight line between two corners at its edge.
export function bulge(k, a, b) {
  const p = edge(a, k),
    q = edge(b, k)
  const dx = q[0] - p[0],
    dz = q[2] - p[2]
  const l = Math.hypot(dx, dz)
  return (s) => {
    const e = edge(s, k)
    return (k * ((e[2] - p[2]) * dx - (e[0] - p[0]) * dz)) / l
  }
}
const furthest = (over, a, b) => Math.max(0, ...Array.from({ length: 11 }, (_, i) => over(a + ((b - a) * (i + 1)) / 12)))
// Nothing may hang lower than this above the lane.
export function headroom(s) {
  const jump = gapAt(s)
  const over = flown(s) + 2.2
  if (!jump) return Math.max(route(s).y + 2.62, over)
  const a = route(jump.lip - 0.01).y,
    b = route(jump.lip + jump.gap).y
  return Math.max(a + ((b - a) * (s - jump.lip)) / jump.gap + 3.3, over)
}

// Who stands where in the town, and every lamp of the evening. Houses, lantern
// light on the stones and the light on the rider's gloves all read from here.

// Behind the finish broad steps lead up to a last shrine above the roofs: where they
// begin, how far they run and rise, and how far its terraces reach to both sides. The bike
// comes to a stop up to 26 m behind the line. From there all of it has to be in the picture.
const { x: homeX, y: homeY, z: homeZ } = route(3131)
export const shrine = {
  s: 3131 + yard,
  x: homeX,
  y: homeY,
  z: homeZ - yard,
  run: 20,
  rise: 12.9,
  half: 3.3,
  wide: 34,
  deep: 48,
}
// Of each terrace: how far behind the first step, how high, and how far out lanterns stand
// on it. The ends of the lowest one lie under the grass.
export const terraces = [
  [3, 4.3, 28],
  [10, 8.6, 33],
  [17, 12.9, 33],
]
export const atShrine = (x, z, more = 0) => Math.abs(x - shrine.x) < shrine.wide + more && z < shrine.z + more && z > shrine.z - shrine.deep - more

// Four places where the long alley opens. Each lies where the rider looks before a bend:
// a stair to a temple gate that carries straight on, a front covered with lanterns, dyed
// cloth hung out to dry, and a small shrine in the last bend.
const forecourt = [2309, 2324]
export const glowing = [2350.4, 2363.6]
export const dyers = [2367, 2393]
export const niche = [2409, 2427.5]
// The shrine in that corner looks up the alley: metres to its right, above the ground, and
// in front of it.
export const wayshrine = (() => {
  const [s, n] = [niche[1] - 3.5, 2.75]
  const turn = route(2390).a + Math.PI - 0.22
  const [x, y, z] = beside(s, 1, n)
  return { s, n, turn, at: (i, h, l) => [x + Math.cos(turn) * i + Math.sin(turn) * l, y + h, z + Math.sin(turn) * i - Math.cos(turn) * l] }
})()
// The stair runs on in the line of the alley before it bends: metres to the right of its
// middle, above its foot, and ahead.
export const flight = (() => {
  const { x, z, a } = route(2290)
  const from = 29.4
  const [px, py, pz] = [x + Math.sin(a) * from, beside(2318.6, -1, 2)[1], z - Math.cos(a) * from]
  return { a, run: 6, rise: 2.56, steps: 16, half: 1.3, at: (u, h, t) => [px + Math.cos(a) * u + Math.sin(a) * t, py + h, pz + Math.sin(a) * u - Math.cos(a) * t] }
})()

// ------------------------------------------------------------------- houses

// Where fronts stand right at the lane: from, to, on which side, in the narrow alley
// or not, how far they step back from a square or from the water, and how deep the first
// ones may be.
const fronts = [
  [1850, 1888, -1, false, 6.6],
  [2585, 2655, -1, false, 8.8],
  [2585, 2655, 1, false, 8.8],
  [2658, 2690, 1],
  [2690, 2978, 1, false, 5.2],
  // The other bank of the stream.
  [2662, 2924, -1, false, 23],
  [1746, 1850, -1],
  [1746, 1800, 1],
  [1816, 1850, 1],
  [1888, 2000, -1],
  [1888, 1950, 1],
  [1966, 2226, 1],
  [2058, 2226, -1],
  [2253, forecourt[0], -1, true],
  [forecourt[1], 2484, -1, true, 0, [3.3, 4.3, 6.6]],
  [2253, niche[0], 1, true],
  [niche[1], 2484, 1, true],
]
// Which of the four painted fronts make up a house, door last or first.
const styles = {
  dark: [
    [0, 2],
    [2, 0],
    [0, 0, 2],
    [0, 2, 0],
  ],
  pale: [
    [3, 0],
    [0, 3],
    [3, 0, 0],
    [0, 3, 3],
  ],
  red: [
    [1, 1],
    [1, 2],
    [2, 1],
    [1, 1, 1],
  ],
}
const houses = []
for (const [from, to, k, alley = false, back = 0, shallow = []] of fronts) {
  const plans = []
  let sum = 0
  for (let i = 0; sum < to - from - 2.6; i++) {
    const r = (n) => rnd(from + k * 7, i, 800 + n)
    const style = alley ? (r(1) < 0.42 ? 'red' : r(1) < 0.8 ? 'dark' : 'pale') : r(1) < 0.14 ? 'red' : r(1) < 0.66 ? 'dark' : 'pale'
    const choice = styles[style]
    // Along the flights of steps only narrow houses can keep a level floor.
    const at = Math.min(from + sum, to - 3)
    const steep = !back && route(at).y - route(at + 3).y > 1
    const bays = steep ? [choice[(r(2) * choice.length) | 0][r(10) < 0.5 ? 0 : 1]] : choice[(r(2) * choice.length) | 0]
    const wide = bays.length * (alley ? 2.15 : 2.35)
    plans.push({ style, bays, wide, r })
    sum += wide
  }
  const f = (to - from) / sum
  let s = from
  for (const [i, { style, bays, wide, r }] of plans.entries()) {
    const a = s,
      b = (s += wide * f)
    // On a slope the floor lies a little below the upper corner.
    const top = back ? Math.max(route(a).y, route(b).y) : route(a + 0.32 * (b - a)).y
    // The straight front must stay clear of the lane inside a bend.
    const chord = back ? 0 : furthest(bulge(k, a, b), a, b)
    const near = alley ? 0.3 : 0.34
    houses.push({
      k,
      a,
      b,
      i,
      alley,
      style,
      bays,
      // Floors are level, so each house stands a little deeper than the last one.
      floor: top + 0.05 + 0.1 * r(3),
      set: back || near + chord,
      // The foot of the house stands right at the edge of the lane.
      rim: near - 0.015,
      back,
      storey: (alley ? 2.72 : 2.8) + 0.12 * r(4),
      upper: (alley ? 1.9 : 1.75) + 0.35 * r(5),
      deep: shallow[i] ?? 8 + 4 * r(6),
      pitch: 0.42 + 0.05 * r(7),
      // How the house lights up: dark, a lamp somewhere inside, or a full room.
      lit: r(8) < (alley || back ? 0.12 : 0.25) ? 0 : r(8) < 0.5 ? 1 : 2,
      tint: 0.82 + 0.3 * r(9),
      seed: ((from * 31 + i * 7 + k) | 0) & 0xffff,
    })
  }
}
houses.sort((p, q) => p.a - q.a)
export const housesIn = (s0, s1) => houses.filter(({ a }) => a >= s0 && a < s1)
// Between fronts that stand right at the lane.
export const beneath = (s) => houses.some(({ a, b, back }) => !back && s > a && s < b)
// Close before a sign the small roofs do not reach over the lane.
export const before = (a, b) => gates.some((g) => a < g + 0.4 && b > g - 13)

// -------------------------------------------------------------------- lamps

// kind, place along the lane, metres right of its middle, height above it, power,
// share of red paper.
export const lamps = []
const hang = (kind, s, x, h, power, red = 0) => lamps.push({ kind, s, x, h, power, red, at: point(s, x, h) })
// The same for a place away from the lane, `h` metres above the ground there.
const light = (kind, at, h, power, red = 0) => {
  const { s, n } = nearest(at[0], at[2])
  lamps.push({ kind, s, x: n, h, power, red, at })
}
for (const house of houses) {
  const { k, a, b, set, alley, seed, style, floor, lit, bays, back } = house
  const r = (n) => rnd(seed, n, 850)
  const wide = (b - a) / bays.length
  const door = bays.findIndex((bay) => bay === 2 || bay === 3)
  // A paper lantern hangs beside the door, in the alley often one at every pillar.
  const spots = alley
    ? bays.map((_, i) => a + wide * (i + 0.02) + 0.14).filter((_, i) => i === 0 || r(i) > 0.45)
    : [a + wide * (door < 0 ? 0.1 : door + (r(1) > 0.5 ? 0.06 : 0.94))]
  if (alley || back || r(2) > 0.3)
    for (const s of spots) {
      const h = floor + (alley ? 2.24 : 2.14) - route(s).y
      hang('paper', s, k * (route(s).w + set - 0.16), Math.max(h, 2.08), alley ? 1 : 1.15, r(3) > (!alley ? 0.86 : style === 'red' ? 0.8 : 0.45) ? 1 : 0)
    }
  // The first house of a row has lanterns on its side as well, under the small roof.
  if (house.i === 0 && !back && a !== niche[1])
    for (const [j, d] of (alley ? [0.62, 2.5, 5] : [0.7, 3.4]).filter((d) => d < house.deep).entries())
      hang('paper', a - 0.6, k * (route(a - 0.6).w + set + d), Math.max(2.15, floor + 2.2 - route(a - 0.6).y), alley ? 1.15 : 1, alley ? (j + (k > 0 ? 1 : 0)) % 2 : 0)
  // Light falls out through the paper of a lit house.
  if (lit) {
    const s = a + wide * ((door < 0 ? 0 : door) + 0.5)
    hang('none', s, k * (route(s).w + set * 0.4), 1.25, 0.42 * lit, 0)
  }
}
// Small lamps of wood and paper stand on the stones along the steps.
for (let s = 1770, i = 0; s < 2226; s += 4.6 + 2.2 * rnd(i, 3, 851), i++) {
  if (s > 2012 && s < 2040) continue
  if (s > 1854 && s < 1874) continue
  const k = i % 2 ? 1 : -1
  hang('andon', s, k * (route(s).w + 0.13), 0.24, 0.5)
}
// The tea stall, the temple wall and the bridge.
for (const [s, x, h, p] of [
  [1852.5, -2.6, 2.3, 1.3],
  [1878, -2.6, 2.3, 1.3],
  [1884, 2.1, 2.2, 1.1],
  [2003, -2.2, 2.3, 1.2],
  [2049, -2.3, 2.3, 1.2],
  [2229, -1.75, 1.5, 1.1],
  [2229, 1.75, 1.5, 1.1],
  [2247.5, -1.65, 1.5, 1.1],
  [2247.5, 1.65, 1.5, 1.1],
])
  hang(Math.abs(h - 1.5) < 0.01 ? 'post' : 'paper', s, x, h, p, 0)
// Both sides of the stair, the lanterns of the gate at its head, and the yard behind it.
// Light fades with the height above the lane, so the upper ones are stronger.
{
  const { at, run, rise, half } = flight
  for (const k of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const t = 0.35 + i * 1.75
      const h = rise * Math.min(1, t / run) + 0.42
      light('andon', at(k * (half + 0.17), h + 0.24, t), 0.24, 0.8 * Math.exp(0.42 * h))
    }
  for (const k of [-1, 1]) light('paper', at(k * 0.98, rise + 2.08, 7.2), 2.1, 3, 1)
  light('none', at(0, rise + 1, 9.6), 1, 5)
  light('none', at(-3.6, rise + 1, 10.4), 1, 3)
  for (const t of [-8.6, -4.6]) light('andon', at(-1.38, beside(2319 + t, -1, 0.8)[1] - at(0, 0, 0)[1] + 0.24, t), 0.24, 0.8)
}
// The front full of lanterns, and the corner with the shrine.
for (let i = 0; i < 6; i++) {
  const s = glowing[0] + ((glowing[1] - glowing[0]) * (i + 0.5)) / 6
  hang('none', s, route(s).w + 0.1, 3.2, 2.2, 0.25)
}
for (const k of [-1, 1]) light('post', wayshrine.at(k * 1.75, 1.35, 2.7), 1.35, 2, 0)
light('paper', wayshrine.at(0, 1.92, 2.55), 1.92, 1.8, 1)
light('none', wayshrine.at(0, 1, 0.9), 1, 2.4, 0.2)
for (const [s, n, p] of [
  [2423.6, 6.6, 1.2],
  [2412.5, 6.6, 1.3],
  [2417.6, 6.4, 0.7],
])
  hang('none', s, route(s).w + n, 1, p)
// Shades of white glass over the market street, between the stalls.
export const market = [2486, 2580]
for (let s = market[0] + 3, i = 0; s < market[1]; s += 5.1, i++) hang('bulb', s, 0, 3.35, 2.1, 0)
// Lines of lanterns over the square behind it.
for (const [s, n] of [
  [2589, 7],
  [2595, 8],
  [2601, 8],
  [2607, 8],
  [2613, 8],
  [2641, 8],
  [2647, 8],
  [2653, 7],
])
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1
    const low = Math.max(4.1, headroom(s) - route(s).y + 0.5)
    hang('line', s + 1.1 * u, u * 6.4, low + 1.1 * u * u, 1.05, i % 2)
  }
// Food stalls stand along the square, each with three lanterns under its awning, and
// lamps on posts show where the ramp leads.
export const stands = []
for (const [list, k] of [
  [[2593.5, 2598.2, 2603, 2607.8, 2612.6, 2643.6, 2648.4, 2653.2], -1],
  [[2592.6, 2597.4, 2602.2, 2607, 2611.8, 2642.8, 2647.6, 2652.4], 1],
])
  for (const [i, s] of list.entries()) {
    const n = 3.6 + 0.5 * rnd(i, k, 853)
    stands.push({ s, k, n, seed: i * 2 + (k > 0 ? 1 : 0) })
    for (const d of [-1.05, 0, 1.05]) hang('stand', s + d, k * (route(s + d).w + n - 0.42), 2.02, 0.62, (i + (k > 0 ? 1 : 0)) % 2)
  }
for (let s = 2608.4; s < 2620; s += 2.8) for (const k of [-1, 1]) hang('post', s, k * (route(s).w + 0.3), 1.1, 0.75)
// From the square down to the first deck.
for (let s = 2658.5, i = 0; s < 2690; s += 4.1, i++) hang('andon', s, (i % 2 ? 1 : -1) * (route(s).w + 0.16), 0.24, 0.75)
// Lamps along the canal, on both walls and to both sides of the bridge.
for (const s of [2230.2, 2246]) for (let x = 5; x < 33; x += 4.6) for (const k of [-1, 1]) {
  const foot = beside(s < 2238 ? s - 0.8 : s + 0.9, k, x - route(s).w)[1]
  hang('garden', s, k * x, foot + 0.3 - route(s).y, 0.95)
}
// The dining decks: lanterns on both railings, all the way to the last edge.
export const decks = [2690, 2976]
for (let s = decks[0] + 1.2, i = 0; s < decks[1] - 1; s += 3.3, i++) {
  if (kyoto.gapAt(s) || kyoto.gapAt(s + 0.6) || kyoto.gapAt(s - 0.6)) continue
  for (const k of [-1, 1]) hang('deck', s, k * (route(s).w + 0.16), 1.62, 0.95, (i + (k > 0 ? 1 : 0)) % 3 === 0 ? 1 : 0)
}
// The lines of lanterns along the outer rims light the tables, and in the gaps between
// the decks lanterns float on the stream.
for (let s = decks[0], i = 0; s < 2900; s += 6.6, i++)
  for (const k of [-1, 1]) hang('none', s + 3.3, k * (route(s + 3.3).w + (k > 0 ? 3.4 : 3.9)), 1.5, 0.85, (i % 3) * 0.3)
for (const [from, to] of [
  [2772, 2786],
  [2844, 2858],
])
  for (let i = 0; i < 9; i++) {
    const s = from + 1 + ((to - from - 2) * (i + 0.5)) / 9
    const x = -1.2 + 5.6 * (rnd(i, from, 854) - 0.5)
    hang('float', s, x, brookLevel(s) + 0.02 - route(s).y, 1.1, i % 4 === 1 ? 1 : 0)
  }
// Down on the bank they stand on sticks and lead to the finish and beyond.
for (let i = 0; i < 18; i++) {
  const even = 3017 + i * 7.4
  const s = gates.some((g) => Math.abs(g - even) < 1.2) ? even - 1.5 : even
  for (const k of [-1, 1]) hang('stick', s, k * (route(s).w + 0.2), 1.15, 1.05, i % 2)
}
// And dozens more are scattered over the slope behind the river, for whoever comes
// flying towards it.
for (let i = 0; i < 84; i++) {
  const r = (n) => rnd(i, n, 852)
  const k = i % 2 ? 1 : -1
  const s = i < 26 ? 3015.4 : 3017 + 66 * r(1) ** 1.2
  const n = i < 26 ? 0.8 + i * 0.98 : 1.6 + 28 * r(2) ** 0.9
  const foot = beside(s, k, n)[1]
  hang('garden', s, k * (route(s).w + n), foot + 0.24 - route(s).y, 0.8, 0)
}
// The last shrine: lamps on both sides of its steps, along every terrace and under the
// eaves of the hall. All of them are built together with it.
{
  const { s, x, y, z, run, rise, half, wide } = shrine
  const glow = (i, h, l, power, red = 0) => lamps.push({ kind: 'none', s: s + l, x: i, h, power, red, at: [x + i, y + h, z - l] })
  for (const k of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      glow(k * (half + 0.3), 0.95, 0.8 + j * 2.6, 1)
      glow(k * 1.3, 0.95, 2.1 + j * 2.6, 0.6)
    }
    for (const [l, , last] of terraces) for (let i = half + 2.4; i < last; i += 3.4) glow(k * i, 0.9, l + 0.6, 0.95)
  }
  for (let i = 0; i < 7; i++) {
    glow((i - 3) * 2.1, 2.3, 26.2, 1.6, i % 2)
    glow((i - 3) * 2.1, 3, 28.2, 1.3, 0)
  }
  void run, rise
}
for (const x of [-1.5, 0, 1.5]) hang('none', 3014.6, x, 0.5, 0.75)
lamps.sort((p, q) => p.s - q.s)
export const lampsIn = (s0, s1) => lamps.filter(({ s }) => s >= s0 && s < s1)

// How strongly the lamps right beside the rider light his hands, and from which side.
export function beamAt(s) {
  let l = 0,
    r = 0
  // Few enough to look at them all, close together enough to find the first quickly.
  let lo = 0,
    hi = lamps.length
  while (lo < hi) {
    const m = (lo + hi) >> 1
    if (lamps[m].s < s - 3) lo = m + 1
    else hi = m
  }
  for (let i = lo; i < lamps.length && lamps[i].s < s + 5; i++) {
    const p = lamps[i]
    const near = p.power * smooth(4.2, 0.4, Math.abs(p.s - s - 0.7)) * smooth(7, 3, Math.abs(p.x))
    if (p.x < -0.1) l = Math.max(l, near)
    else if (p.x > 0.1) r = Math.max(r, near)
    else {
      l = Math.max(l, near * 0.6)
      r = Math.max(r, near * 0.6)
    }
  }
  return { side: (r - l) / Math.max(0.3, r + l), power: clamp(Math.max(l, r), 0, 1.6) }
}

// --------------------------------------------------- light on ground and walls

// A map of all lamp light from above: on the ground, on whatever stands at the
// height of the lamps, how red it is, and how high the lane lies there.
export const plot = { x: 16, z: -1500, wide: 190, long: 1414 + yard, step: 0.7 }
const levelled = (z) => -350 + 0.155 * (z + 1500)
export async function lightMap(pause) {
  const w = Math.ceil(plot.wide / plot.step),
    h = Math.ceil(plot.long / plot.step)
  const data = new Float32Array(w * h * 4)
  const reach = 7
  for (const { at, power, red, h: high } of lamps) {
    await pause()
    const [x, , z] = at
    const i0 = Math.max(0, Math.floor((x - reach - plot.x) / plot.step)),
      i1 = Math.min(w - 1, Math.ceil((x + reach - plot.x) / plot.step))
    const j0 = Math.max(0, Math.floor((plot.z - z - reach) / plot.step)),
      j1 = Math.min(h - 1, Math.ceil((plot.z - z + reach) / plot.step))
    const up = Math.max(0.55, high)
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const dx = plot.x + (i + 0.5) * plot.step - x,
          dz = plot.z - (j + 0.5) * plot.step - z
        const r2 = dx * dx + dz * dz
        const rim = smooth(reach, reach * 0.45, Math.sqrt(r2))
        if (!rim) continue
        const o = (j * w + i) * 4
        const ground = (power * rim * up * 1.9) / (up * up + r2) ** 1.5,
          wall = (power * rim * 0.62) / (0.42 + r2)
        data[o] += ground
        data[o + 1] += wall
        data[o + 2] += red * (ground + wall)
      }
  }
  // The height of the lane is only needed where there is light, on a coarse grid.
  const cell = 6
  const cw = Math.ceil(w / cell) + 1,
    ch = Math.ceil(h / cell) + 1
  const level = new Float32Array(cw * ch)
  for (let j = 0; j < ch; j++) {
    await pause()
    for (let i = 0; i < cw; i++) {
      const x = plot.x + i * cell * plot.step,
        z = plot.z - j * cell * plot.step
      const y = z < shrine.z && atShrine(x, z, 5) ? shrine.y + shrine.rise * clamp((shrine.z - z) / shrine.run, 0, 1) : route(Math.max(0, nearest(x, z).s)).y
      level[j * cw + i] = y - levelled(z)
    }
  }
  for (let j = 0; j < h; j++) {
    await pause()
    for (let i = 0; i < w; i++) {
      const o = (j * w + i) * 4
      const all = data[o] + data[o + 1]
      if (all) data[o + 2] /= all
      const u = (i + 0.5) / cell,
        v = (j + 0.5) / cell
      const a = Math.floor(u),
        b = Math.floor(v)
      const p = u - a,
        q = v - b
      const n = b * cw + a
      data[o + 3] = (level[n] * (1 - p) + level[n + 1] * p) * (1 - q) + (level[n + cw] * (1 - p) + level[n + cw + 1] * p) * q
    }
  }
  return { data, w, h }
}
