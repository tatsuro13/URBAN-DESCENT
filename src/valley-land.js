import { douro } from './courses/douro.js'
import { clamp, smooth } from './utils.js'

const { route, point, finishLine, jumps, gapAt, curve } = douro

// The shape of the valley in true size: the spur the course runs down, the side
// valleys, the river that bends around its foot and the hills across the water.
// Everything here is plain arithmetic, so the terrain, the trail and the trees
// agree about the ground.
export const waterLevel = -695.6

// Repeatable random numbers. `rnd` takes any few integers, so an object looks
// the same however often and in whatever order its block is built.
export function rnd(a, b = 0, c = 0) {
  let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1440662683)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
// Smooth gradient noise, about -1 to 1, one bump per unit.
const slopes = Array.from({ length: 16 }, (_, i) => [
  Math.cos((i * Math.PI) / 8),
  Math.sin((i * Math.PI) / 8),
])
export function noise(x, z, seed = 0) {
  const i = Math.floor(x),
    j = Math.floor(z)
  const u = x - i,
    v = z - j
  const p = u * u * u * (u * (u * 6 - 15) + 10),
    q = v * v * v * (v * (v * 6 - 15) + 10)
  const dot = (di, dj) => {
    const g = slopes[(rnd(i + di, j + dj, seed) * 16) | 0]
    return g[0] * (u - di) + g[1] * (v - dj)
  }
  const a = dot(0, 0),
    b = dot(1, 0),
    c = dot(0, 1),
    d = dot(1, 1)
  return (a + (b - a) * p + (c - a) * q + (a - b - c + d) * p * q) * 1.5
}
const rough = (x, z, seed = 0) =>
  noise(x, z, seed) * 0.57 +
  noise(x * 2.1, z * 2.1, seed + 1) * 0.28 +
  noise(x * 4.3, z * 4.3, seed + 2) * 0.15

// The course always heads down the valley (-Z), so every z has one place along it.
const back = 900
const line = []
{
  let s = 0
  const end = -route(finishLine + 40).z
  for (let z = -back; z <= end; z++) {
    if (z <= 0) line.push({ s: z, x: 0, y: -0.12 * z - 0.00052 * z * z })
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
const crestX = steady('x', 46),
  crestY = steady('y', 26)
const sample = (list, z) => {
  const k = clamp(back - z, 0, line.length - 1.001),
    i = Math.floor(k)
  return list[i] + (list[i + 1] - list[i]) * (k - i)
}
const places = line.map((p) => p.s)
const along = (z) => sample(places, z)
// The nearest place on the course and how far to its right a point lies.
export function nearest(x, z) {
  let s = along(z)
  for (let i = 0; i < 4; i++) {
    const p = route(s)
    s += clamp((x - p.x) * Math.sin(p.a) - (z - p.z) * Math.cos(p.a), -14, 14)
    s = Math.min(s, finishLine + 40)
  }
  const p = route(s)
  return { s, n: (x - p.x) * Math.cos(p.a) + (z - p.z) * Math.sin(p.a) }
}
// Values given at a few places along the course, eased in between.
export function profile(rows) {
  return (s) => {
    let i = 1
    while (i < rows.length && s > rows[i][0]) i++
    if (i === rows.length) return rows.at(-1)[1]
    const [a, x] = rows[i - 1],
      [b, y] = rows[i]
    return x + (y - x) * smooth(a, b, s)
  }
}

// How the spur falls away on both sides, by distance down the valley:
// width of its rounded back, first slope, how far that reaches, then the slope
// to the river.
const flanks = [
  [-900, 14, 0.5, 200, 0.4],
  [0, 9, 0.62, 170, 0.44],
  [560, 10, 0.62, 170, 0.44],
  [700, 34, 0.3, 200, 0.5],
  [1130, 44, 0.24, 180, 0.52],
  [1400, 52, 0.27, 190, 0.5],
  [1850, 48, 0.3, 170, 0.5],
  [2300, 46, 0.26, 150, 0.5],
  [2560, 70, 0.14, 220, 0.34],
  [2760, 90, 0.05, 260, 0.2],
]
const round = (u, r) => Math.sqrt(u * u + r * r) - r
function fall(u, z) {
  let i = 1
  while (i < flanks.length - 1 && -z > flanks[i][0]) i++
  const a = flanks[i - 1],
    b = flanks[i]
  const f = smooth(a[0], b[0], -z)
  const [r, slope, reach, steep] = [1, 2, 3, 4].map((k) => a[k] + (b[k] - a[k]) * f)
  return slope * round(u, r) + (steep - slope) * round(Math.max(0, u - reach), 70)
}

// The river comes down on the right, bends around the foot of the spur below
// the quay and leaves on the left. Points along its middle with half its width.
const bends = [
  [4600, -300, 130],
  [3500, -760, 140],
  [2550, -1230, 150],
  [1840, -1660, 160],
  [1330, -2170, 175],
  [760, -2640, 195],
  [40, -2931, 207],
  [-620, -2790, 195],
  [-1080, -2300, 175],
  [-1420, -1770, 160],
  [-2050, -1380, 150],
  [-3000, -1220, 140],
  [-4600, -1390, 130],
]
const course = []
for (let i = 1; i < bends.length - 2; i++) {
  const [a, b, c, d] = [bends[i - 1], bends[i], bends[i + 1], bends[i + 2]]
  for (let j = 0; j < 9; j++) {
    const t = j / 9
    course.push(
      [0, 1, 2].map(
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
// Metres to the nearest shore, negative in the water. `near` tells the bank of
// the spur from the far one.
export function shore(x, z) {
  let best = Infinity,
    near = true
  for (let i = 1; i < course.length; i++) {
    const [ax, az, aw] = course[i - 1],
      [bx, bz, bw] = course[i]
    const dx = bx - ax,
      dz = bz - az
    const size = Math.hypot(dx, dz)
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (size * size), 0, 1)
    const d = Math.hypot(x - ax - t * dx, z - az - t * dz) - (aw + (bw - aw) * t)
    if (d < best) {
      best = d
      near = dx * (z - az) - dz * (x - ax) < 0
    }
  }
  return { d: best, near }
}

// The saddle under the plank bridge, in metres below its deck, by place along
// the course and by distance down the valley.
export const saddle = (s) => 13 * smooth(671, 688, s) * smooth(741, 724, s)
const dip = (z) => 13 * smooth(605, 622, -z) * smooth(674, 657, -z)

// The line along the river, straight where the course jumps across it.
// They lie far enough from the lip to be seen between the handlebars at takeoff.
const crossing = jumps.at(-1)
export const middle = route(crossing.lip + 36)
export const railLevel = route(crossing.lip + crossing.gap).y - 3.7
export const railLine = (x) => {
  const far = Math.max(0, Math.abs(x) - 230)
  return middle.z + (x - middle.x) * Math.tan(middle.a) + far * far * (x < 0 ? 0.00062 : 0.0003)
}

const over = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (a - b)) / k, 0, 1)
  return b + (a - b) * h + k * h * (1 - h)
}
// Ridges beyond the side valleys. Their tops stand out of the mist as islands.
const ridge = (x, z, at, sway, phase, top, end, slope) => {
  const crest = at + sway * Math.sin(z / 290 + phase)
  const height =
    top + 34 * noise(z / 210, at) - 0.5 * round(Math.max(0, end - z), 120) - 0.2 * Math.max(0, z - 500)
  return height - slope * round(Math.abs(x - crest), 42)
}
// Sharp crests with smooth hollows between them, 0 to 1.
const crests = (x, z, seed) =>
  1 - 1.05 * Math.abs(noise(x, z, seed)) - 0.4 * Math.abs(noise(x * 2.3 + 7, z * 1.7, seed + 1))
// Height of the open country, without the ground that was levelled for the trail.
// The river is out of reach of the trail above the olive grove, which saves
// looking for its bank there.
const dry = { d: 999, near: true }
export function hills(x, z, bank = z > -2300 && Math.abs(x) < 400 ? dry : shore(x, z)) {
  const u = Math.abs(x - sample(crestX, z))
  const spur = sample(crestY, z) - dip(z) - fall(u, z) + rough(x / 85, z / 85) * Math.min(8, u * 0.09)
  let y
  if (bank.near) {
    // The side valleys run out into the river plain beside the foot of the spur.
    const plain = sample(crestY, z) - 42 + 16 * noise(x / 150, z / 150, 19)
    const floor = Math.min(-630 + 160 * smooth(-1500, 100, z) + 70 * crests(x / 420, z / 420, 5), plain)
    y = over(spur, floor, 60)
    if (z > -1500) {
      y = over(y, ridge(x, z, -930, 90, 0.4, -212, -620, 0.52), 50)
      y = over(y, ridge(x, z, 1060, 120, 2.2, -176, -560, 0.5), 50)
      y = over(y, ridge(x, z, -2250, 160, 1.1, -268, -500, 0.42), 60)
      y = over(y, ridge(x, z, 2480, 170, 3.4, -240, -420, 0.42), 60)
    }
  } else {
    // Spurs and hollows step up from the water to the plateau across the river.
    // Seen from inside the bend they fan out, so their crests lead to the water.
    const turn = Math.atan2(x, -z - 1350),
      away = Math.hypot(x, z + 1350)
    const bow = 0.35 * noise(x / 900, z / 900, 17)
    const size = 350 + 90 * noise(x / 900, z / 900, 21)
    const climb = 1 - Math.exp(-((Math.max(0, bank.d) / 420) ** 1.15))
    y =
      waterLevel +
      3 +
      size * climb * (0.3 + 0.72 * crests(turn * 3.1 + bow, away / 1500, 11)) +
      9 * rough(x / 150, z / 150, 7) * climb
  }
  // Down to the water over the last strip of the bank, then its bed.
  const beach = waterLevel + 2.6 + Math.max(0, bank.d) * (bank.near ? 0.34 : 0.8)
  if (bank.d < 160) y = y + (Math.min(y, beach) - y) * smooth(160, 30, bank.d)
  // Land behind the shore stays dry. The sheet of water ends just under the bank,
  // so ground below its level further out would open a hole beside the river.
  if (bank.d > 0) y = Math.max(y, waterLevel + 2.6 + Math.min(2.4, bank.d * 0.04))
  if (bank.d < 6) y = Math.min(y, waterLevel + 2.6 + (bank.d - 6) * 0.75)
  // The railway follows the bank in cuttings and on low embankments.
  const track = Math.max(0, Math.abs(z - railLine(x)) - 7)
  if (track < 60 && Math.abs(x) < 900) y = clamp(y, railLevel - track * 0.7, railLevel + track * 0.95)
  return Math.max(y, waterLevel - 9)
}

// Half width of the ground that is level with the lane, then how far it takes
// to meet the open slope.
const shelf = profile([
  [0, 3],
  [90, 4],
  [104, 13],
  [150, 13],
  [190, 3],
  [330, 5],
  [380, 3],
  [510, 7],
  [560, 9],
  [600, 7],
  [650, 2],
  [760, 3],
  [930, 8],
  [980, 4],
  [1160, 9],
  [1220, 5],
  [1380, 7],
  [1404, 14],
  [1590, 14],
  [1620, 6],
  [1790, 8],
  [1880, 9],
  [1990, 8],
  [2060, 6],
  [2320, 8],
  [2420, 6],
  [2510, 5],
  [2640, 9],
  [2700, 5],
  [2850, 9],
  [2940, 14],
  [2965, 44],
])
const level = (s, n) => {
  const { w } = route(s)
  // The station yard is level from one end to the other. A bank of earth closes
  // it on the left behind the tracks.
  const yard = s > crossing.lip && s < crossing.lip + crossing.gap
  const bank = yard && n < 0 ? smooth(crossing.gap - 12, crossing.gap - 1, s - crossing.lip) : 0
  const flat = w + (yard ? 42 - 24 * bank : shelf(s))
  return smooth(flat, flat + 10 + 0.5 * shelf(s), Math.abs(n))
}
// The ground everywhere, with the trail set into it.
export function ground(x, z, bank) {
  const open = hills(x, z, bank)
  if (Math.abs(x) > 190 || z > 60) return open
  const { s, n } = nearest(x, z)
  if (s > 3004 || Math.abs(n) > 70) return open
  const base = bed(Math.max(0, s))
  return base + (open - base) * level(Math.max(0, s), n)
}

// Top of the mist: a sea that fills the side valleys and laps over the shoulder
// of the spur, where the forest grows. It leaves the river open.
const puffs = (x, z, seed) => 1 - 1.6 * Math.abs(noise(x, z, seed))
export function mistTop(x, z) {
  const away = Math.hypot(x, z + 260)
  const swell =
    15 * noise(x / 520, z / 420, 61) + 13 * puffs(x / 190, z / 150, 63) + 5 * puffs(x / 83, z / 70, 64)
  const sea = -190 - 0.1 * Math.max(0, away - 420) + swell
  const cap = sample(crestY, z) + 13 + 0.3 * swell
  const near = smooth(420, 190, Math.abs(x - sample(crestX, z)))
  const top = Math.max(-452, sea)
  return z > -640 ? top : top + (Math.min(top, cap) - top) * near * smooth(-640, -700, z)
}

// What lies under each jump, in metres below its landing: lower yards, a cleft,
// rows of vines, a farm road, a street, the railway.
const depths = {
  150: 2.5,
  338: 3.1,
  540: 4.2,
  946: 1.05,
  1176: 1.7,
  1420: 1.75,
  1490: 1.75,
  1560: 1.8,
  1830: 5.2,
  2004: 1.5,
  2452: 4.4,
  2790: 3.7,
}
export const floorOf = (jump) => route(jump.lip + jump.gap).y - depths[jump.lip]
// Most of them cut right across the spur. These close again beside the lane:
// from how many metres on, and where the ground is level once more.
const hollows = { 150: [9, 18], 338: [6, 14], 946: [8, 15], 1176: [5, 13], 2004: [6.6, 6.75] }
function pit(jump, s, n) {
  const low = floorOf(jump),
    hollow = hollows[jump.lip]
  if (!hollow || n <= hollow[0]) return low
  const from = bed(jump.lip - 0.01),
    to = bed(jump.lip + jump.gap)
  return low + (from + ((to - from) * (s - jump.lip)) / jump.gap - low) * smooth(...hollow, n)
}
// Height of the ground beside the lane. Kickers stand on it, gaps drop below it.
export function bed(s) {
  const jump = gapAt(s)
  if (jump) return floorOf(jump)
  const y = route(s).y - saddle(s)
  const kicker = jumps.find((j) => s >= j.lip - 6 && s < j.lip)
  return kicker ? y - kicker.rise * ((s - kicker.lip + 6) / 6) ** 2 : y
}
// Inside a tight bend the rows of ground would cross each other, so they are
// drawn in to stay short of its centre.
export function reach(s, k) {
  let sharp = 0.004
  for (let d = -6; d <= 6; d += 2) sharp = Math.max(sharp, k * curve(s + d))
  return 0.86 / sharp
}
export const drawn = (n, room) => n / (1 + n / room)
// How far from the lane its ground meets the open country, and how far away the
// centre of a bend is. Tight bends are filled up to there.
export const seam = 45
export const centre = (s, k) => reach(s, k) / 0.86
export const closed = (s, k) => centre(s, k) < seam

// A point beside the lane: k is -1 on the left and 1 on the right, d counts
// metres from the edge.
export const edge = (s, k, d = 0, h = 0) => point(s, k * (route(s).w + d), h)

// Terraced slopes: the walls beside the lane follow the lie of the land.
const terraced = (s) =>
  Math.max(
    smooth(1226, 1238, s) * smooth(1794, 1786, s),
    smooth(1890, 1898, s) * smooth(2060, 2050, s),
    smooth(2516, 2526, s) * smooth(2684, 2676, s),
  )
// The three fields in a row lie level on the left and open to the river on the
// right.
export const fields = (s) => s >= 1396 && s < 1604
const climbs = new Map()
// Height of one terrace step on a side, positive uphill.
export function step(s, k) {
  if (fields(s)) return k > 0 ? -2.1 : 0
  const key = Math.round(s) * k
  if (!climbs.has(key)) {
    let sum = 0
    for (const d of [-5, 0, 5]) {
      const [x, , z] = edge(Math.round(s) + d, k, 14)
      sum += hills(x, z) - route(Math.round(s) + d).y
    }
    climbs.set(key, clamp((sum / 3 / 14) * 6.6, -2.8, 2.8))
  }
  return climbs.get(key)
}
// Top of the dry-stone wall beside the lane, above the ground of the lane.
export const wallTop = (s, k) => clamp(1.15 * step(s, k), 0.62, 2.5)

// Height above the bed at n metres beside the lane, before it meets the slope.
function shaped(s, k, n) {
  const t = terraced(s)
  if (t < 0.01) return 0
  const r = step(s, k)
  if (r === 0) return n < 13.5 ? 0 : -1.6
  const tiers = n < 0.3 ? 0 : n < 6.7 ? 1 : n < 13.5 ? 2 : 3
  const first = r > 0 ? smooth(0.62, 0.9, 1.15 * r) * wallTop(s, k) : n < 1 ? 0 : r
  return t * (tiers === 0 ? 0 : first + (tiers - 1) * r)
}
// A point of the ground beside the lane.
export function beside(s, k, n, h = 0) {
  const { w } = route(s)
  const p = point(s, k * (w + drawn(n, reach(s, k))))
  // Where the lane crosses a roof, the yards lie a storey lower.
  const roof = s >= 2435 && s < 2452 && n > 0.3 ? 5 : 0
  const jump = gapAt(s)
  const base = (jump ? pit(jump, s, n) : bed(s)) + shaped(s, k, n) - roof
  const t = terraced(s) > 0.5 ? smooth(14, 40, n) : level(s, k * (w + n))
  const open = t > 0 ? hills(p[0], p[2]) : base
  const bumps = n > 0.4 ? noise(p[0] / 1.7, p[2] / 1.7, 3) * 0.09 * Math.min(1, n / 2) : 0
  p[1] = base + (open - base) * t + bumps + h
  return p
}

// Columns of ground beside the lane, in metres from its edge. Two pairs stand
// close together: that is where terraces step up or down.
export const columns = [0, 0.35, 1.2, 2.6, 4.6, 6.6, 6.75, 9, 11.4, 13.4, 13.55, 17, 22, 29, 38, 48]
// The last column dips below the open country. Whatever stands further out than
// the one before it has no ground under its feet.
export const brink = columns.at(-2)
// The foot of a tree. The ground is drawn straight from column to column and from
// row to row, so beside a step it can lie well below the place `beside` gives.
export function foothold(s, k, n, fine) {
  n = Math.min(n, brink)
  const p = beside(s, k, n)
  const j = Math.max(
    1,
    columns.findIndex((c) => c >= n),
  )
  const [a, b] = [columns[j - 1], columns[j]]
  const stride = fine ? 1 : 4
  const from = Math.floor(s / stride) * stride
  // Rows end at the lip of a jump and begin again in the pit below it.
  const row = (at) => {
    const t = gapAt(at) === gapAt(s) ? at : s
    const low = beside(t, k, a)[1]
    return low + ((beside(t, k, b)[1] - low) * (n - a)) / (b - a)
  }
  const y = row(from) + ((row(from + stride) - row(from)) * (s - from)) / stride
  // Trunks reach a little way into the ground, which takes care of small bumps.
  p[1] = Math.min(p[1], y + 0.1)
  return p
}
// The same for a tree on the plan of a building, given by its place on the map.
export function lowered([x, y, z], fine) {
  const { s, n } = nearest(x, z)
  const k = n < 0 ? -1 : 1,
    d = Math.abs(n) - route(s).w
  return [x, Math.min(y, foothold(s, k, d / (1 - d / reach(s, k)), fine)[1]), z]
}
