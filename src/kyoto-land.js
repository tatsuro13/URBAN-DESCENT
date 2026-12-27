import { kyoto } from './courses/kyoto.js'
import { Descent } from './descent.js'
import { clamp, noise, profile, smooth } from './utils.js'

const { route, point, finishLine, jumps, gapAt, curve } = kyoto

// The lie of the land in true size: a wooded mountainside that rises on the left
// and falls away to the right, the old quarter on the slope below it, the basin
// with the city and the river that crosses under the last jump. All of it is
// plain arithmetic, so ground, lane, trees and houses agree about the heights.

const rough = (x, z, seed = 0) =>
  noise(x, z, seed) * 0.57 + noise(x * 2.1, z * 2.1, seed + 1) * 0.28 + noise(x * 4.3, z * 4.3, seed + 2) * 0.15
const round = (u, r) => Math.sqrt(u * u + r * r) - r
// The higher (or, with a negative k, the lower) of two surfaces, with a soft seam.
const over = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (a - b)) / k, 0, 1)
  return b + (a - b) * h + k * h * (1 - h)
}
// Several values at once along the way, eased in between.
const table = (rows) => {
  const columns = rows[0].slice(1).map((_, i) => profile(rows.map((row) => [row[0], row[i + 1]])))
  return (t) => columns.map((f) => f(t))
}

// The course always heads north (-Z), so every z has one place along it.
const back = 700
const line = []
{
  let s = 0
  const end = -route(finishLine + 40).z
  for (let z = -back; z <= end; z++) {
    if (z <= 0) line.push({ s: z, x: 0, y: 3 - 0.16 * z + 0.00004 * z * z })
    else {
      while (-route(s).z < z && s < finishLine + 43) s += 0.1
      const { x, y } = route(s)
      line.push({ s, x, y })
    }
  }
}
const steady = (key, reach) => {
  let sum = 0
  const at = (i) => line[clamp(i, 0, line.length - 1)][key]
  for (let i = -reach; i <= reach; i++) sum += at(i)
  return line.map((_, i) => {
    const mean = sum / (2 * reach + 1)
    sum += at(i + reach + 1) - at(i - reach)
    return mean
  })
}
const crestX = steady('x', 44),
  crestY = steady('y', 24)
const sample = (list, z) => {
  const k = clamp(back - z, 0, line.length - 1.001),
    i = Math.floor(k)
  return list[i] + (list[i + 1] - list[i]) * (k - i)
}
const places = line.map((p) => p.s)
// The nearest place on the course and how far to its right a point lies.
export function nearest(x, z) {
  let s = sample(places, z)
  for (let i = 0; i < 4; i++) {
    const p = route(s)
    s += clamp((x - p.x) * Math.sin(p.a) - (z - p.z) * Math.cos(p.a), -14, 14)
    s = Math.min(s, finishLine + 40)
  }
  const p = route(s)
  return { s, n: (x - p.x) * Math.cos(p.a) + (z - p.z) * Math.sin(p.a) }
}

// -------------------------------------------------------------------- river

// It comes as a thread of light from under the sunset, crosses below the last jump, tumbles over a few
// weirs and leaves on the left. Along its middle: x, z, half width, level.
const bends = [
  [4900, -5100, 2, -539],
  [3500, -4260, 5, -541],
  [2640, -3560, 26, -542.5],
  [1880, -3400, 42, -544],
  [1260, -3060, 44, -545],
  [760, -2960, 34, -546],
  [400, -2838, 25, -547],
  [205, -2752, 20.5, -547.7],
  [95, -2721, 18.6, -548],
  [-8, -2714, 20, -549],
  [-84, -2748, 23, -553.4],
  [-128, -2830, 26, -557.8],
  [-150, -2950, 30, -558.8],
  [-262, -3160, 40, -559.6],
  [-640, -3420, 52, -560.4],
  [-1320, -3560, 60, -561.4],
  [-2200, -3900, 66, -562.6],
  [-3300, -4520, 70, -564],
  [-4700, -5000, 74, -566],
]
const course = []
for (let i = 1; i < bends.length - 2; i++) {
  const [a, b, c, d] = [bends[i - 1], bends[i], bends[i + 1], bends[i + 2]]
  for (let j = 0; j < 7; j++) {
    const t = j / 7
    course.push(
      [0, 1, 2, 3].map(
        (k) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
      ),
    )
  }
}
course.push(bends.at(-2))
export const riverLine = course
// Metres to the nearest shore, negative in the water, and the level there. The
// near bank is the one the town stands on.
const legs = course.slice(1).map(([bx, bz, bw, bl], i) => {
  const [ax, az, aw, al] = course[i]
  const dx = bx - ax,
    dz = bz - az
  return { ax, az, aw, al, dx, dz, dw: bw - aw, dl: bl - al, size: dx * dx + dz * dz }
})
export function shore(x, z) {
  let best = Infinity,
    leg = legs[0],
    along = 0
  for (const l of legs) {
    const px = x - l.ax,
      pz = z - l.az
    const f = (px * l.dx + pz * l.dz) / l.size
    const t = f < 0 ? 0 : f > 1 ? 1 : f
    const ex = px - t * l.dx,
      ez = pz - t * l.dz
    const d = Math.sqrt(ex * ex + ez * ez) - l.aw - l.dw * t
    if (d < best) {
      best = d
      leg = l
      along = t
    }
  }
  return {
    d: best,
    near: leg.dx * (z - leg.az) - leg.dz * (x - leg.ax) < 0,
    level: leg.al + leg.dl * along,
  }
}
export const riverLevel = -548
// The shallow stream under the dining decks. It runs down with the lane in steps:
// its middle lies to the left, and this is its level at a place along the lane.
export const brook = { from: 2652, to: 2984, side: -6.5, half: 11.5 }
const fall = profile([
  [2640, 3],
  [2690, 3.1],
  [2790, 3.4],
  [2892, 4.6],
  [2930, 7],
  [2976, 11.9],
])
export const steps = []
for (let s = 2658; s < 2976; s += s < 2890 ? 17 : 9) steps.push(s)
export const brookLevel = (s) => {
  // Flat water from one low weir to the next.
  let at = 2648
  for (const step of steps) if (s >= step) at = step
  const next = steps.find((step) => step > at) ?? 2984
  return Math.max(riverLevel, route(Math.min(next, 2976)).y - fall(next) - 0.02)
}

// ----------------------------------------------------------------- open land

// Slopes to the left of the lane by distance down the valley: up, how far that
// goes, the slope of the hill behind, how far that goes. Then the way it falls on
// the right: first slope, how far, then the slope below.
const flanks = table([
  [-700, 0.24, 260, 0.1, 420, 0.3, 200, 0.3],
  [0, 0.2, 240, 0.12, 400, 0.4, 170, 0.42],
  [280, 0.34, 240, 0.12, 400, 0.44, 180, 0.42],
  [760, 0.36, 250, 0.14, 420, 0.46, 200, 0.42],
  [1100, 0.3, 230, 0.16, 440, 0.36, 180, 0.4],
  [1300, 0.17, 170, 0.32, 420, 0.26, 150, 0.4],
  [1560, 0.05, 190, 0.42, 430, 0.12, 240, 0.34],
  [1900, 0.015, 230, 0.42, 430, 0.045, 330, 0.2],
  [2450, 0, 270, 0.4, 430, 0.02, 380, 0.12],
  [2760, 0, 300, 0.3, 420, 0, 400, 0.05],
])
// Hills around the basin: x, z, height above the plain, length and width of the
// ridge, direction.
const ridges = [
  [-1500, -2500, 330, 1500, 420, 0.24],
  [-2700, -3500, 420, 1700, 560, 0.42],
  [-3300, -1700, 460, 1400, 700, 0.1],
  [2150, -1250, 300, 1200, 520, -0.34],
  [3300, -1900, 420, 1300, 640, -0.5],
  [-1000, -900, 420, 1100, 420, 0.06],
  [1150, 260, 260, 900, 420, -0.12],
]
function mountains(x, z) {
  let y = -Infinity
  for (const [i, [cx, cz, high, long, wide, turn]] of ridges.entries()) {
    const dx = x - cx,
      dz = z - cz
    if (Math.abs(dx) > 1.9 * long || Math.abs(dz) > 1.9 * long) continue
    const u = (dx * Math.cos(turn) - dz * Math.sin(turn)) / wide,
      v = (dx * Math.sin(turn) + dz * Math.cos(turn)) / long
    const sway = 0.34 * noise(v * 3.1, i * 7.7, 31)
    // A long round back that keeps its height for a while and then runs out gently.
    const d = Math.hypot(u + sway, Math.max(0, Math.abs(v) - 0.4) * 1.5) / 1.12
    if (d >= 1) continue
    const top = high * (0.86 + 0.13 * noise(v * 3.2, i * 3.1, 33))
    const h = top * (1 - d * d) ** 1.7 * (0.92 + 0.15 * noise(x / 260, z / 260, 35 + i))
    y = Math.max(y, h)
  }
  return y
}
// The floor of the basin, a little above the river everywhere.
const plain = (x, z) =>
  -558.2 +
  9.5 * smooth(-60, 560, x - 0.1 * (z + 2800)) +
  2.4 * smooth(-2900, -2300, z) -
  0.0011 * Math.max(0, -x - 200) +
  1.4 * rough(x / 340, z / 340, 25)

// The maple valley below the great stage of the temple. It crosses under the jump
// and opens to the right.
const [stage] = jumps.filter((j) => j.gap === 50)
const vale = route(stage.lip + 27)
const cleft = (x, z) => {
  const u = (x - vale.x) * Math.cos(vale.a) + (z - vale.z) * Math.sin(vale.a)
  const v = (x - vale.x) * Math.sin(vale.a) - (z - vale.z) * Math.cos(vale.a)
  const wide = 52 + 0.1 * Math.max(0, u)
  const bow = v + 0.0009 * u * u * (u < 0 ? 1 : 0.35)
  const floor = -330 - 0.24 * u + 0.0002 * Math.max(0, u) ** 2 + 2 * noise(u / 23, 4.5, 27)
  return { y: floor + 21 * (round(bow / wide, 0.3) * 1.35) ** 1.15, near: smooth(-250, -120, u) * smooth(420, 240, u) }
}

const far = { d: 999, near: true, level: riverLevel }
let row = { z: NaN }
function across(z) {
  if (row.z !== z) row = { z, cx: sample(crestX, z), cy: sample(crestY, z), flank: flanks(-z) }
  return row
}
// Height of the open country, without the ground that was levelled for the lane.
export function hills(x, z, bank = z > -2360 && Math.abs(x) < 500 ? far : shore(x, z)) {
  const t = -z
  const { cx, cy, flank } = across(z)
  const u = x - cx
  const [up1, reach1, up2, reach2, down1, reach3, down2] = flank
  const base = plain(x, z)
  let y
  const past = smooth(2700, 2900, t)
  if (u < 0) {
    const d = -u
    y =
      cy +
      up1 * round(Math.min(d, 900), 9) +
      (up2 - up1) * round(Math.max(0, d - reach1), 50) -
      (up2 + 0.38) * round(Math.max(0, d - reach2), 70)
  } else y = cy - down1 * round(u, 9) - (down2 - down1) * round(Math.max(0, u - reach3), 60)
  y += rough(x / 70, z / 70) * Math.min(7, Math.abs(u) * 0.08) * smooth(2000, 1500, t)
  // Below the town the ground runs out into the plain.
  if (past > 0) y = y + (base - y) * past * smooth(40, 160, Math.abs(u))
  if (t > 1380 && t < 1500) {
    const { y: low, near } = cleft(x, z)
    const pull = near * smooth(1376, 1392, t) * smooth(1500, 1484, t)
    y += (Math.min(y, low) - y) * pull
  }
  y = over(y, base, t > 1500 ? 9 : 30)
  const high = mountains(x, z)
  if (high > 0) y = Math.max(y, base + high * smooth(150, 420, Math.hypot(u, Math.max(0, -t))))
  // Down to the water over the last strip of the bank, then its bed.
  if (bank.d < 90) {
    const beach = bank.level + 3.2 + Math.max(0, bank.d) * 0.06
    y += (Math.min(y, beach) - y) * smooth(90, 12, bank.d)
    if (bank.d > 0) y = Math.max(y, bank.level + 0.9)
    if (bank.d < 4) y = Math.min(y, bank.level + 1.4 + (bank.d - 4) * 0.5)
  } else y = Math.max(y, bank.level + 0.9)
  return y
}

// Groves of old trees around the temples and the palace, broad and flat patches in the
// plain, 0 to 1.
export function groveAt(x, z) {
  const u = noise(x / 520, z / 330, 41) + 0.35 * noise(x / 190, z / 140, 42)
  return smooth(0.2, 0.34, u)
}
// Woods, town and plain, 0 to 1 each.
export function cover(x, z, y, bank = far) {
  const t = -z
  const u = x - sample(crestX, z)
  const base = plain(x, z)
  const hill = smooth(14, 40, y - base)
  const quarter = smooth(1548, 1580, t) * smooth(-232, -196, u) * smooth(470, 400, u) * smooth(2790, 2730, t)
  const wood = hill * (1 - quarter)
  // To the right of the old quarter the plain reaches further up the valley.
  const suburb = smooth(430, 620, u) * smooth(1480, 1640, t)
  const city = Math.max(quarter, (1 - hill) * Math.max(suburb, smooth(2380, 2560, t))) * smooth(4, 20, bank.d)
  return [wood, city]
}

// ----------------------------------------------------------- beside the lane

// Flat ground beside the lane, then a bank up or down, on the left and on the
// right: width of the shelf, height of the bank, how wide the bank is.
const left = table([
  [0, 6, 0, 3],
  [14, 6, 0, 3],
  [22, 10, 0.4, 3],
  [52, 9, 0.6, 3],
  [66, 1.4, 1.5, 2.4],
  [146, 1.2, 1.7, 2.4],
  [160, 6, 0.8, 3],
  [206, 6, 0.8, 3],
  [222, 1.2, 1.6, 2.4],
  [286, 0.9, 1.3, 2.2],
  [440, 0.9, 1.4, 2.2],
  [452, 6, 0.8, 3],
  [482, 6, 0.8, 3],
  [496, 0.9, 1.5, 2.2],
  [640, 0.9, 1.4, 2.2],
  [656, 5, 1.2, 3],
  [716, 5, 1.2, 3],
  [734, 0.9, 1.5, 2.2],
  [852, 0.9, 1.4, 2.2],
  [872, 1.6, 0.5, 3],
  [1002, 1.6, 0.4, 3],
  [1012, 5, 0.4, 3],
  [1040, 5, 0.4, 3],
  [1054, 1.6, 0.6, 3],
  [1240, 1.6, 0.6, 3],
  [1276, 9, 0, 3],
  [1290, 26, 0, 3],
  [1378, 24, 0, 3],
  [1390, 4, 1.4, 3],
  [1452, 4, 1.4, 3],
  [1466, 2, 0, 6],
  [1560, 2, 0, 6],
  [1614, 5, 0.5, 5],
  [1700, 6, 0.6, 5],
  [1740, 10, 0, 4],
  [2650, 13, 0, 4],
  [2690, 18, 0.4, 5],
  [2976, 18, 0.4, 5],
  [3014, 6, -0.8, 6],
  [3150, 14, 0, 6],
])
const right = table([
  [0, 5, -0.4, 3],
  [14, 5, -0.4, 3],
  [22, 9, -0.8, 3],
  [50, 8, -0.8, 3],
  [66, 1.2, 0.5, 1.6],
  [146, 1.2, 0.5, 1.6],
  [160, 6, -0.5, 3],
  [206, 6, -0.5, 3],
  [222, 1.2, 0.4, 1.6],
  [286, 1, -0.7, 2],
  [440, 1, -0.7, 2],
  [452, 6, -0.6, 3],
  [482, 6, -0.6, 3],
  [496, 1, -0.7, 2],
  [640, 1, -0.7, 2],
  [656, 5, -0.8, 3],
  [716, 5, -0.8, 3],
  [734, 1, -0.7, 2],
  [852, 1, -0.6, 2],
  [872, 1.8, -0.4, 3],
  [1002, 1.8, -0.4, 3],
  [1012, 5, -0.4, 3],
  [1040, 5, -0.4, 3],
  [1054, 1.8, -0.4, 3],
  [1240, 1.8, -0.4, 3],
  [1276, 9, 0, 3],
  [1290, 24, 0, 3],
  [1378, 22, 0, 3],
  [1390, 3, -1, 3],
  [1452, 3, -1, 3],
  [1466, 2, 0, 6],
  [1560, 2, 0, 6],
  [1614, 5, -0.4, 5],
  [1700, 6, -0.4, 5],
  [1740, 10, 0, 4],
  [2650, 13, 0, 4],
  [2690, 12, 0, 4],
  [2976, 12, 0, 4],
  [3014, 6, -0.8, 6],
  [3150, 14, 0, 6],
])
const verge = (s, k) => (k < 0 ? left : right)(s)

// The ground lies deeper than the lane under bridges, the gallery and the great
// stage: metres from the boards down to it.
const lift = profile([
  [0, 0.3],
  [13, 0.25],
  [16, 0],
  [1112, 0],
  [1116, 0.6],
  [1124, 9],
  [1132, 13],
  [1148, 13],
  [1156, 9],
  [1163.5, 0.6],
  [1166, 0],
  [1384, 0],
  [1388, 0.45],
  [1452, 0.7],
  [1464, 1.2],
  [1480, 4],
  [1510, 9.4],
  [1540, 15],
  [1562, 20],
  [1563, 0],
  [2228, 0],
  [2230, 3.3],
  [2246, 3.3],
  [2248, 0],
  [2682, 0],
])
// Where the lane leaves the ground. Everywhere else nothing lies under it.
export const raised = [
  [0, 16],
  [1112, 1166],
  [1384, 1562],
  [2228, 2248],
  [2684, 2976],
]
export const clearance = (s) => {
  if (s >= 2690 && s < 2976) return Math.max(0.3, route(s).y - brookLevel(s) + 0.5)
  if (s >= 2684 && s < 2690) return smooth(2684, 2690, s) * 3
  return lift(s)
}
// What lies under each jump, in metres below its landing.
const depths = {
  170: 2.4,
  458: 2.2,
  676: 9,
  1018: 1.7,
  1188: 3.2,
  1562: 15,
  1862: 1.7,
  2020: 2.6,
  2620: 3,
  2772: 3.6,
  2844: 3.9,
  2976: 6.2,
}
export const floorOf = (jump) => route(jump.lip + jump.gap).y - depths[jump.lip]
// Some of them close again beside the lane: from how many metres on, and where the
// ground is level once more.
const hollows = { 170: [4, 9], 1018: [5, 9], 1862: [4.5, 4.7], 2020: [7, 7.2] }
// The floor below a jump at a place along it: a flat pit, or a valley.
function pit(jump, s, n, k) {
  const landing = jump.lip + jump.gap
  if (jump.lip === stage.lip) {
    const f = (s - jump.lip) / jump.gap
    const y = route(stage.lip).y
    return y - 20 - 11 * Math.sin(Math.PI * Math.min(1, f * 1.12)) ** 0.8 + 4.3 * smooth(0.7, 1, f) - 0.1 * k * n
  }
  const low = floorOf(jump)
  const hollow = hollows[jump.lip]
  if (!hollow || n <= hollow[0]) {
    // Water runs down to the right through the ravines.
    const tilt = jump.lip === 676 || jump.lip === 458 || jump.lip === 1188 ? 0.16 * k * Math.min(n, 30) : 0
    return low - tilt
  }
  const from = bed(jump.lip - 0.01),
    to = bed(landing)
  return low + (from + ((to - from) * (s - jump.lip)) / jump.gap - low) * smooth(...hollow, n)
}
// Brooks have cut their beds across the lane: where, half as wide as, how deep.
export const gullies = [
  { mid: 463.6, half: 2, deep: 0.8 },
  { mid: 688.5, half: 3.2, deep: 1 },
  { mid: 1140, half: 2.8, deep: 0.9 },
  { mid: 1196.4, half: 2.4, deep: 0.8 },
]
// The middle of a bed, x metres to the right of the lane.
export const bent = ({ mid }, x) => mid + 1.3 * (Math.sin(x * 0.12 + mid) - Math.sin(mid))
function gully(s, x) {
  const at = gullies.find(({ mid }) => Math.abs(s - mid) < 9)
  if (!at) return 0
  return at.deep * smooth(at.half + 1.7, at.half - 0.5, Math.abs(s - bent(at, x))) * smooth(44, 28, Math.abs(x))
}
// Height of the ground under the lane. Kickers stand on it, gaps drop below it.
export function bed(s) {
  const jump = gapAt(s)
  if (jump) return pit(jump, s, 0, 1) - gully(s, 0)
  const y = route(s).y - clearance(s) - gully(s, 0)
  const kicker = jumps.find((j) => s >= j.lip - 6 && s < j.lip)
  return kicker && kicker !== stage ? y - kicker.rise * ((s - kicker.lip + 6) / 6) ** 2 : y
}

// Inside a tight bend the rows of ground would cross each other, so they are
// drawn in to stay short of its centre.
function reach(s, k) {
  let sharp = 0.004
  for (let d = -6; d <= 6; d += 2) sharp = Math.max(sharp, k * curve(s + d))
  return 0.86 / sharp
}
const drawn = (n, room) => n / (1 + n / room)
// How far from the lane its ground meets the open country, and how far away the
// centre of a bend is. Tight bends are filled up to there.
export const seam = 44
export const centre = (s, k) => reach(s, k) / 0.86
export const closed = (s, k) => centre(s, k) < seam

// A point at the edge of the lane: k is -1 on the left and 1 on the right, d
// counts metres outwards.
export const edge = (s, k, d = 0, h = 0) => point(s, k * (route(s).w + d), h)

// A point of the ground beside the lane.
export function beside(s, k, n, h = 0) {
  const { w } = route(s)
  const p = point(s, k * (w + drawn(n, reach(s, k))))
  const jump = gapAt(s)
  const base = jump ? pit(jump, s, n, k) : bed(s) + gully(s, 0)
  const [shelf, bank, wide] = verge(s, k)
  const deep = clearance(s) > 1.5
  const local = deep || jump ? 0 : bank * smooth(shelf, shelf + wide, n)
  const t = deep ? smooth(5, 26, n) : jump ? smooth(9, 26, n) : smooth(shelf + 1.5, shelf + (s > 2990 ? 34 : 15), n)
  let y = base + local
  if (s > brook.from && s < brook.to && !(jump && jump.lip === 2620)) y = bankside(s, k, w + n, y)
  if (t > 0) y += (hills(p[0], p[2]) - y) * t
  y -= gully(s, k * (w + n))
  const bumps = n > 0.4 && !(s > 1740 && s < 3000) ? noise(p[0] / 1.7, p[2] / 1.7, 3) * 0.1 * Math.min(1, n / 2) : 0
  p[1] = y + bumps + h
  return p
}
// The bed of the stream, a stone embankment on the right of the decks and a grassy
// bank on the left.
function bankside(s, k, x, y) {
  const water = brookLevel(s)
  const u = k * x - brook.side
  // On the left the bed is dug as far as the wall of the quay, on the right it comes slowly.
  const into = smooth(brook.from, brook.from + (k < 0 ? 7 : 16), s)
  const street = route(Math.min(s, 2690)).y
  const wall = Math.max(water + 2.6, route(s).y - 0.6)
  let g
  if (u > brook.half + 0.01) g = s < 2690 ? Math.max(wall, street - 0.2) : wall
  else if (u > -brook.half) g = water - 0.5
  else g = water - 0.5 + smooth(-brook.half, -brook.half - 7, u) * 3.4
  return y + (g - y) * into
}

// Columns of ground beside the lane, in metres from its edge.
export const columns = [0, 0.3, 0.9, 1.7, 2.8, 4.2, 6, 8.4, 11.6, 15.6, 20.6, 27, 35, 47]
// Whatever stands further out than this has the open country under its feet.
const brink = columns.at(-2)
// The ground as it is drawn, straight from column to column and from row to row.
export function surface(s, k, n, fine = true) {
  n = Math.min(n, brink)
  const p = beside(s, k, n)
  const j = Math.max(
    1,
    columns.findIndex((c) => c >= n),
  )
  const [a, b] = [columns[j - 1], columns[j]]
  const stride = fine ? 1 : 4
  const from = Math.floor(s / stride) * stride
  const row = (at) => {
    const t = gapAt(at) === gapAt(s) ? at : s
    const low = beside(t, k, a)[1]
    return low + ((beside(t, k, b)[1] - low) * (n - a)) / (b - a)
  }
  p[1] = row(from) + ((row(from + stride) - row(from)) * (s - from)) / stride
  return p
}
// The foot of a tree, which must not stand above the drawn ground.
export function foothold(s, k, n, fine = true) {
  const p = beside(s, k, Math.min(n, brink))
  p[1] = Math.min(p[1], surface(s, k, n, fine)[1] + 0.05)
  return p
}
// Behind the last metre of the lane its hollow goes on like this, up to the shrine.
export const yard = 30
// Height of the finished ground anywhere, for trees and houses on the open land.
export function ground(x, z) {
  const open = hills(x, z)
  if (z > 60 || z < -2880 - yard) return open
  const { s, n } = nearest(x, z)
  if (Math.abs(n) > seam + 4) return open
  const k = n < 0 ? -1 : 1
  return beside(Math.max(0, s), k, Math.max(0, Math.abs(n) - route(Math.max(0, s)).w))[1]
}

// Riders fly far beyond the end of a gap. A clean ride tells how fast they come to every
// lip, and a slightly faster jump from there how high the wheels are above each place, so
// that nothing hangs or leans into the way.
const flights = new Map()
{
  const go = (race, on) => {
    for (let i = 0; i < 40000 && !race.failure && !race.player.finish && on(race.player); i++) {
      const { s, v, x } = race.player
      const tight = clamp((1.42 - route(s).w) / 0.83, 0, 1)
      race.tick(1 / 120, { pedal: true, drag: (0.155 * curve(s + 1.5) * v - 0.52 * x) / (1 - 0.65 * tight) })
    }
  }
  const pace = []
  go(new Descent(undefined, true, 0, { course: kyoto }), ({ s, v }) => {
    if (s > jumps[pace.length].lip - 14) pace.push(v * 1.05)
    return pace.length < jumps.length
  })
  for (const [i, v] of pace.entries()) {
    const race = new Descent(undefined, true, 0, { course: kyoto })
    race.restartAt(jumps[i].lip - 14)
    race.player.v = v
    let up = false
    go(race, ({ s, y, flight }) => {
      if (flight) flights.set(Math.round(s * 2), y)
      up ||= flight
      return flight || !up
    })
  }
}
export const flown = (s) => flights.get(Math.round(s * 2)) ?? -1e9
