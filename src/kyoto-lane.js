import { kyoto } from './courses/kyoto.js'
import { hue, lerp, up } from './kit.js'
import { clamp, noise, profile, rnd, smooth } from './utils.js'
import {
  bed,
  beside,
  centre,
  clearance,
  columns,
  edge,
  floorOf,
  hills,
  nearest,
  raised,
  seam,
  yard,
} from './kyoto-land.js'

const { route, point, stair, steps, wood, gapAt, jumps, finishLine } = kyoto

// The lane itself, its steps, the ground on both sides and the pits under the
// jumps.

// The last column of ground lies further out and dips below the open country. Inside
// a tight bend the rows meet in the middle instead, or a hole would stay open there.
function outer(s, k) {
  const p = point(s, k * Math.min(centre(s, k), seam))
  const rim = Math.abs(nearest(p[0], p[2]).n) > seam - 3
  p[1] = hills(p[0], p[2]) - (rim ? 5 : 0)
  return p
}
const within = (s, ranges) => ranges.some(([a, b]) => s >= a && s < b)

// How much of the ground is trodden path, 2 and more is raked white gravel, and how
// much bare rock shows, next to the lane and further away from it.
const trodden = profile([
  [0, 0.4],
  [58, 0.35],
  [64, 0.12],
  [282, 0.12],
  [300, 0.34],
  [846, 0.34],
  [866, 0.62],
  [1270, 0.62],
  [1384, 0.2],
  [1612, 0.1],
  [1730, 0.14],
  [1744, 0.95],
  [2660, 0.95],
  [3000, 0.12],
])
const rocky = profile([
  [0, 0.1],
  [60, 0.3],
  [270, 0.3],
  [290, 0.12],
  [640, 0.12],
  [660, 0.7],
  [710, 0.7],
  [740, 0.12],
  [1100, 0.1],
  [1118, 0.8],
  [1170, 0.8],
  [1186, 0.7],
  [1206, 0.5],
  [1240, 0.1],
  [2640, 0.1],
  [2686, 1],
  [2960, 1],
  [3010, 0.3],
  [3040, 0],
])
// Fallen leaves, thickest under the stage of the temple.
const drifts = profile([
  [0, 0.12],
  [58, 0.2],
  [280, 0.24],
  [320, 0.34],
  [850, 0.38],
  [890, 0.02],
  [1270, 0.02],
  [1300, 0.12],
  [1390, 0.42],
  [1470, 0.4],
  [1566, 0.86],
  [1690, 0.8],
  [1746, 0.16],
  [2640, 0],
  [3010, 0.04],
  [3040, 0.26],
])
const white = [
  [15.5, 59, 8.6],
  [1286.5, 1382, 21],
]
const gravel = (s, n) => {
  const yard = white.find(([a, b]) => s >= a && s < b)
  return yard && n < yard[2] ? (s > 1000 ? 3 + n : 2) : 0
}
const shades = [
  [0, 0xd9d2b4],
  [840, 0xd6cdae],
  [880, 0xcfcba0],
  [1260, 0xcfcba0],
  [1300, 0xe2d8c2],
  [1600, 0xd6c8ae],
  [1740, 0xc4bcae],
  [2660, 0xb4b0aa],
  [3000, 0xb2b8a4],
]
const soils = [0, 1, 2].map((c) => profile(shades.map(([s, hex]) => [s, hue(hex)[c]])))
const soil = (s, k = 1) => soils.map((f) => f(s) * k)

// Granite slabs from the shrine to the end of the gates, in the garden of the temple
// and in the town.
const paved = (s) =>
  within(s, [
    [15, 861],
    [1281, 1388],
    [1734, 2690],
  ])
// Where the paving reaches beyond the edge: from, to, metres on the left and right.
const aprons = [
  [1850, 1887, 6, 3],
  [2226, 2253, 6, 6],
  [2309, 2324, 8.4, 0],
  [2409, 2427.5, 0, 8.4],
  [2577, 2652, 8.4, 8.4],
  [2652, 2657, 0, 8.4],
]
const apron = (s, k) => {
  const at = aprons.find(([a, b]) => s >= a && s < b)
  return at ? at[k < 0 ? 2 : 3] : 0
}

// The course in slices. Gaps cut the ground, so a slice never spans a lip.
function* slices(start, end, stride, cutsAt = []) {
  const cuts = [start]
  const marks = [...jumps.flatMap(({ lip, gap }) => [lip, lip + gap]), ...cutsAt].sort((a, b) => a - b)
  for (const c of marks) if (c > start && c < end) cuts.push(c)
  cuts.push(end)
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i]
    if (b - a < 0.01) continue
    const count = Math.max(1, Math.round((b - a) / stride))
    // Look just inside the slice, where the ground of this side of the lip is.
    yield Array.from({ length: count + 1 }, (_, j) => clamp(a + ((b - a) * j) / count, a + 0.001, b - 0.001))
  }
}

const light = [0, 2, 4, 6, 8, 9, 10, 11, 12, 13]
export function* lay(b, start, fine) {
  const list = fine ? columns : light.map((i) => columns[i])
  const last = list.length - 1
  for (const row of slices(start, Math.min(start + 40, finishLine + 39), fine ? 1 : 4, [...aprons, ...raised].flatMap(([a, b]) => [a, b]))) {
    const jump = gapAt(row[0])
    for (const k of [-1, 1]) {
      yield
      const rows = row.map((s) => list.map((n, j) => (j < last ? beside(s, k, n) : outer(s, k))))
      const mid = row[row.length >> 1]
      const stop = jump ? 0 : list.findLastIndex((n) => n <= apron(mid, k))
      if (stop > 0)
        b.paving.sheet(
          rows.map((points) => points.slice(0, stop + 1).map((p) => up(p, 0.004))),
          (i, j) => [hue(0xf0ebe0, 0.74 + 0.2 * smooth(0, 1.4, list[j])), (k * list[j] + route(row[i]).w * k) / 2.3, row[i] / 2.3],
          k < 0,
        )
      const first = Math.max(0, stop)
      if (first < last)
        b.earth.sheet(
          rows.map((points) => points.slice(first)),
          (i, m) => {
            const j = m + first
            const s = row[i],
              n = list[j]
            const t = Math.min(1, n / 1.5)
            const steep = Math.abs(rows[i][j][1] - rows[i][Math.max(0, j - 1)][1]) / Math.max(0.3, n - list[Math.max(0, j - 1)])
            const bare =
              rocky(s) * (0.55 + 0.5 * noise(rows[i][j][0] / 6, rows[i][j][2] / 6, 8)) * (0.5 + 0.5 * t) + smooth(0.95, 1.7, steep) * 0.6
            const raked = jump ? 0 : gravel(s, n)
            // Shade gathers at the foot of whatever stands beside the lane.
            return [soil(s, (jump?.lip === 1562 ? 1.35 : 1) * (0.72 + 0.28 * t)), raked ? 0 : bare > 0.34 ? Math.min(1, bare) : -drifts(s), raked || (jump ? 0.1 : trodden(s) * (1 - 0.7 * t))]
          },
          k < 0,
        )
      // The back wall of the pit under a lip and under a landing.
      for (const [s, end] of [
        [row[0], 0],
        [row.at(-1), 1],
      ]) {
        const other = end ? s + 0.004 : s - 0.004
        if (!jump || gapAt(other) === jump) continue
        const foot = list.map((n) => beside(s, k, n))
        const high = list.map((n, j) => beside(other, k, n)[1] - foot[j][1])
        // Each column has its own height in the picture of the stones, or they would be
        // drawn out where the wall runs into the ground.
        for (let from = 0, to = 0; from < last - 2; from = to + 1) {
          while (from < last - 2 && high[from] < 0.12 && high[from + 1] < 0.12) from++
          to = from
          while (to < last - 2 && (high[to] >= 0.12 || high[to + 1] >= 0.12)) to++
          if (to === from) continue
          const run = list.slice(from, to + 1).map((n, j) => [foot[from + j], Math.max(0, high[from + j]), n])
          b.wall.sheet(
            [run.map(([p]) => up(p, -0.2)), run.map(([p, h]) => up(p, h + 0.02))],
            (i, j) => [hue(0xffffff, i ? 1.1 : 0.6), run[j][2] / 2.6, i ? (run[j][1] + 0.22) / 2.6 : 0],
            k < 0,
          )
        }
      }
    }
    // Open ground crosses under the jumps, the bridges and the stage.
    const mid = row[row.length >> 1]
    if (jump || raised.some(([a, b]) => mid > a && mid < b)) {
      const across = [-1, -0.4, 0.4, 1]
      // At both ends the boards come down to the ground. It stays a hand's breadth or two
      // below them there, or it would show through.
      const sunk = (s) => (jump ? 0 : Math.max(0, 0.3 - clearance(s)))
      b.earth.sheet(
        row.map((s) => across.map((u) => up(point(s, u * route(s).w), bed(s) - route(s).y - sunk(s)))),
        (i) => [soil(row[i], jump?.lip === 1562 ? 1.35 : 0.7), rocky(row[i]) > 0.3 ? rocky(row[i]) : -drifts(row[i]), 0.1],
      )
      for (const [s, end] of jump
        ? [
            [row[0], 0],
            [row.at(-1), 1],
          ]
        : []) {
        // A block may begin or end in the middle of a jump.
        if (gapAt(end ? s + 0.004 : s - 0.004) === jump) continue
        const { w, y } = route(s)
        const under = clearance(end ? s + 0.01 : s - 0.01)
        const top = (end ? y : y - jump.rise) - Math.max(0, under)
        const low = Math.min(floorOf(jump), bed(s))
        if (top - low < 0.1) continue
        const a = point(s, -w, low - y),
          d = point(s, w, low - y)
        b.wall.face(a, d, up(d, top - low - 0.03), up(a, top - low - 0.03), hue(0xffffff, 1.1), 0, 0, (2 * w) / 2.6, (top - low) / 2.6, hue(0xffffff, 0.55))
      }
    }
  }
}

// The lane ends with the course. From there on it runs level to the last shrine, and so does
// the ground on both sides, which goes in under the terraces.
export function* courtyard(b, foot) {
  const s = finishLine + 38.999
  const { a } = route(s)
  const on = ([x, y, z], d) => [x + Math.sin(a) * d, y, z - Math.cos(a) * d]
  const parts = Math.ceil(yard / 3)
  const strides = Array.from({ length: parts + 1 }, (_, i) => (yard * i) / parts)
  const verge = columns.map((n) => Math.min(1, n / 1.5))
  for (const k of [-1, 1]) {
    const row = columns.map((n, j) => (j < columns.length - 1 ? beside(s, k, n) : outer(s, k)))
    b.earth.sheet(
      strides.map((d) => row.map((p) => on(p, d))),
      (i, j) => [soil(s, 0.72 + 0.28 * verge[j]), -drifts(s), trodden(s) * (1 - 0.7 * verge[j])],
      k < 0,
    )
    yield
  }
  const last = finishLine + 40
  const across = ribs.map((u) => point(last, u * route(last).w))
  const long = foot - last
  const off = ribs.map(Math.abs)
  const worn = (u) => soil(last, 1.02 - 0.2 * smooth(0.62, 1, u) - 0.06 * smooth(0.3, 0, u))
  b.earth.sheet(
    [0, 0.33, 0.67, 1].map((t) => across.map((p) => on(p, t * long))),
    (i, j) => [worn(off[j]), -0.6 * drifts(last) * smooth(0.25, 0.9, off[j]), 0.72 + 0.28 * smooth(1, 0.4, off[j])],
  )
  yield
}

const ribs = [-1, -0.8, -0.5, -0.18, 0.18, 0.5, 0.8, 1]
const farRibs = [-1, 0, 1]
// Boards that have a builder of their own, see kyoto-temple.js and kyoto-river.js.
const special = (s) => (s >= 1386 && s < 1562) || (s >= 2690 && s < 2976)
export function lane(b, start, fine) {
  const end = Math.min(start + 40, finishLine + 40)
  const marks = [16, 861, 1282, 1386, 1734, 2690, 2976]
  for (const row of slices(start, end, fine ? 0.5 : 4, [...marks, ...steps.flat()])) {
    if (gapAt(row[0])) continue
    // Split where the surface changes, then lay each run in one sheet.
    let from = 0
    const kindAt = (i) => floorKind((row[i] + row[i + 1]) / 2, fine)
    for (let i = 1; i < row.length; i++) {
      if (i < row.length - 1 && kindAt(i) === kindAt(from)) continue
      surface(b, row.slice(from, i + 1), kindAt(from), fine)
      from = i
    }
  }
  if (fine) treads(b, start)
}
function floorKind(s, fine) {
  if (special(s)) return 'none'
  if (wood(s)) return 'wood'
  if (stair(s) && fine) return 'steps'
  return paved(s) ? 'slabs' : 'earth'
}
function surface(b, row, kind, fine) {
  if (kind === 'steps' || kind === 'none') return
  const list = fine ? ribs : farRibs
  const rows = row.map((s) => list.map((u) => point(s, u * route(s).w)))
  if (kind === 'earth') {
    b.earth.sheet(rows, (i, j) => {
      const s = row[i],
        u = Math.abs(list[j])
      // Two worn lines, a slightly rougher middle and soft edges.
      const worn = 1.02 - 0.2 * smooth(0.62, 1, u) - 0.06 * smooth(0.3, 0, u)
      // The wide slope below the stage: a trodden strip between moss and fallen leaves.
      if (s > 1600 && s < 1735) {
        const x = Math.abs(list[j]) * route(s).w
        const path = smooth(2.1, 1, x)
        return [soil(s, 1.12 - 0.1 * smooth(0.4, 0, u)), -1.05 * drifts(s) * (1 - path), 0.16 + 0.9 * path]
      }
      return [soil(s, worn), -0.6 * drifts(s) * smooth(0.25, 0.9, u), s > 3000 ? 0.72 + 0.28 * smooth(1, 0.4, u) : 0.8 + 0.2 * smooth(1, 0.4, u)]
    })
    return
  }
  const slabs = kind === 'slabs'
  if (slabs) {
    b.paving.sheet(rows, (i, j) => {
      const u = Math.abs(list[j])
      const s = row[i]
      // Feet have polished the middle, moss darkens the rims.
      return [hue(0xf4efe4, 1.02 - 0.3 * smooth(0.7, 1, u)), (list[j] * route(s).w) / 2.3, s / 2.3]
    })
    return
  }
  // Boards lie across the lane.
  b.timber.sheet(rows, (i, j) => {
    const u = Math.abs(list[j])
    const s = row[i]
    return [plank(s, 1 - 0.28 * smooth(0.7, 1, u)), s / 0.9, (list[j] * route(s).w) / 1.9]
  })
  if (fine) seams(b, row[0], row.at(-1), 0.26)
}
// Wood of the ramps: darker and older on the mountain than in the town, and darkest under
// the roof of the hall.
const plank = (s, k) => {
  const own = (0.85 + 0.3 * rnd(Math.floor(s / 0.26), 7, 8)) * (0.5 + 0.5 * smooth(1, 4, s))
  return lerp(hue(0x8a6a4c, k), hue(0x6d543f, k), smooth(200, 1700, s)).map((v) => v * own)
}
// Dark joints between the boards.
function seams(b, from, to, every, h = 0.004, tint = 0x120c09) {
  for (let s = Math.ceil(from / every) * every; s < to; s += every) {
    const w = route(s).w
    b.solid.face(point(s, -w, h), point(s, w, h), point(s + 0.02, w, h), point(s + 0.02, -w, h), hue(tint))
  }
}

// Stone steps, and in the bamboo steps of logs with trodden earth behind them.
const flights = steps.map(([from, to]) => {
  const logs = from > 1000 && from < 1200
  const count = Math.round((to - from) * (logs ? 2 : 3))
  return { logs, from, to, count, long: (to - from) / count }
})
const treadRibs = [-1, -0.62, -0.2, 0.22, 0.6, 1]
function treads(b, start) {
  for (const { logs, from, to, count, long } of flights) {
    if (to <= start || from >= start + 40) continue
    for (let i = 0; i < count; i++) {
      const s = from + i * long,
        t = s + long
      if (s < start || s >= start + 40) continue
      const y = route(s).y,
        next = route(t).y
      const w = route(s).w
      const at = (u, d, h) => {
        const p = point(d, u * route(d).w)
        p[1] = h
        return p
      }
      const tone = 0.86 + 0.24 * rnd(i, from, 44)
      const shift = rnd(i, from, 45)
      const top = logs ? b.earth : b.paving
      // Worn hollow in the middle, where everybody walks.
      const worn = (u) => (logs ? 0 : -0.012 * (1 - u * u))
      const rows = [treadRibs.map((u) => at(u, s, y + worn(u) * 0.3)), treadRibs.map((u) => at(u, t - 0.03, y + worn(u))), treadRibs.map((u) => at(u, t, y - 0.02 + worn(u)))]
      top.sheet(rows, (r, j) => {
        const u = treadRibs[j]
        const k = tone * [0.62, 1.02, 1.12][r] * (1 - 0.2 * Math.abs(u) ** 3)
        return logs
          ? [soil(s, k), 0, 0.9]
          : [hue(0xf4efe4, k), (u * w) / 2.3 + shift, (s - from) / 2.3 + shift * 3 + [0, 0.13, 0.144][r]]
      })
      if (logs) {
        const c = hue(0x9a7a54, tone)
        b.bark.tube([-1.06, -0.4, 0.3, 1.06].map((u) => up(at(u, t - 0.05, y), -0.085)), 0.105, c, 7, 1, 0.8, shift)
      } else {
        const foot = [rows[2], treadRibs.map((u) => at(u, t + 0.004, next - 0.01))]
        b.stone.sheet(foot, (r) => [hue(0xe4ddd0, tone * (r ? 0.4 : 0.82)), 0, 0])
      }
    }
  }
}

// ------------------------------------------------------------- small stonework

// Cheek stones that hold the ends of the steps, and a kerb wherever it is needed.
export function kerb(b, s, t, k, high = 0.14, wide = 0.26, tint = 0xe6dfd0) {
  const foot = [edge(s, k, 0), edge(t, k, 0), edge(t, k, wide), edge(s, k, wide)].map((p) => up(p, -0.25))
  b.stone.slab(k < 0 ? foot : [foot[1], foot[0], foot[3], foot[2]], high + 0.25, hue(tint, 0.9 + 0.16 * rnd(Math.round(s * 5), k, 46)))
}
// A boulder at the lane or in the moss.
export function boulder(b, s, k, n, size, seed, fine = true, tint = 0xded8c8) {
  const p = beside(s, k, n + size * 0.86)
  const { a } = route(s)
  b.stone.rock(
    p[0],
    p[1] + size * 0.26,
    p[2],
    [size * (0.86 + 0.24 * rnd(seed, 1, 47)), size * (0.6 + 0.3 * rnd(seed, 2, 47)), size * (0.95 + 0.5 * rnd(seed, 3, 47))],
    a + (rnd(seed, 4, 47) - 0.5) * 0.8,
    seed,
    hue(tint, 0.82 + 0.3 * rnd(seed, 5, 47)),
    fine,
  )
}
