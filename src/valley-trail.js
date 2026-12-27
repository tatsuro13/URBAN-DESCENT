import { douro } from './courses/douro.js'
import { clamp, noise, profile, rnd, smooth } from './utils.js'
import { hue, lerp, up } from './kit.js'
import { lampLight } from './valley-air.js'
import { bed, beside, centre, columns, edge, floorOf, hills, nearest, saddle, seam, step, wallTop } from './valley-land.js'

const { route, point, stair, steps, wood, tunnel, gapAt, curve, jumps, finishLine } = douro

// The last column of ground lies further out and dips below the open country. Inside
// a tight bend the rows meet in the middle instead, or a hole would stay open there.
function outer(s, k) {
  const p = point(s, k * Math.min(centre(s, k), seam))
  const rim = Math.abs(nearest(p[0], p[2]).n) > seam - 3
  p[1] = hills(p[0], p[2]) - (rim ? 6 : 0)
  return p
}
const within = (s, ranges) => ranges.some(([a, b]) => s >= a && s < b)

// What the lane and its verges are made of: share of bare rock and of trodden
// trail, and a tint. Each stretch has its own ground.
const rocky = profile([
  [0, 0.3],
  [60, 0.75],
  [90, 0.4],
  [212, 0.35],
  [420, 0.62],
  [500, 0.35],
  [640, 0.6],
  [752, 0.05],
  [1232, 0],
  [2510, 0],
  [2700, 0.1],
  [2960, 0],
])
const trodden = profile([
  [0, 0],
  [18, 0.8],
  [752, 0.8],
  [780, 0.62],
  [1200, 0.62],
  [1240, 0.95],
  [2060, 0.95],
  [2510, 0.8],
  [2690, 0.8],
  [2838, 0.8],
  [2850, 0.12],
  [2940, 0.12],
  [2960, 0.55],
])
// The station yard is all gravel.
const gravel = (s) => (s > 2790 && s < 2842 ? 1 : 0)
const shade = [
  [0, 0xf4e6cc],
  [700, 0xf0e2cc],
  [760, 0xc4ad8c],
  [1200, 0xc4ad8c],
  [1240, 0xf3dcc0],
  [2060, 0xeed6b8],
  [2520, 0xe8d8b8],
  [2960, 0xe6d6ba],
]
const soils = [0, 1, 2].map((c) => profile(shade.map(([s, hex]) => [s, hue(hex)[c]])))
const verges = [
  [8, 0x9b8a66],
  [26, 0xffe9bd],
  [700, 0xf2dfb4],
  [760, 0xb0ab74],
  [1210, 0xb0ab74],
  [1240, 0xf6d9a4],
  [2060, 0xefd2a0],
  [2520, 0xe4dcae],
  [2960, 0xdcd8a4],
]
const banks = [0, 1, 2].map((c) => profile(verges.map(([s, hex]) => [s, hue(hex)[c]])))
const soil = (s, k = 1) => soils.map((f) => f(s) * k)
const verge = (s, k = 1) => banks.map((f) => f(s) * k)

// Paved with setts: the chapel yard, the village and the quay.
const paved = (s) =>
  within(s, [
    [94, 180],
    [2064, 2520],
    [2958, 3010],
  ])

// How far the paving reaches beyond the edge, where people gather.
const aprons = [
  [96, 182, 4.6],
  [2314, 2347, 9],
  [2470, 2512, 4.6],
  [2958, 3010, 50],
]
const apron = (s) => aprons.find(([a, b]) => s >= a && s < b)?.[2] ?? 0

// The course in slices. Gaps cut the ground, so a slice never spans a lip.
function* slices(start, end, stride) {
  const cuts = [start]
  for (const { lip, gap } of jumps) for (const c of [lip, lip + gap]) if (c > start && c < end) cuts.push(c)
  cuts.push(end)
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i]
    const count = Math.max(1, Math.round((b - a) / stride))
    // Look just inside the slice, where the ground of this side of the lip is.
    yield Array.from({ length: count + 1 }, (_, j) => clamp(a + ((b - a) * j) / count, a + 0.001, b - 0.001))
  }
}

export function* lay(b, start, fine, end = Math.min(start + 40, 3006)) {
  for (const row of slices(start, end, fine ? 1 : 4)) {
    const jump = gapAt(row[0])
    for (const k of [-1, 1]) {
      yield
      const rows = row.map((s) =>
        columns.map((n, j) => (j < columns.length - 1 ? beside(s, k, n) : outer(s, k))),
      )
      const stop = jump ? 0 : columns.findLastIndex((n) => n <= apron(row[1]))
      if (stop > 0)
        b.cobble.sheet(
          rows.map((points) => points.slice(0, stop + 1)),
          (i, j) => [hue(0xe8dccb, 0.7 + 0.2 * smooth(0, 2, columns[j])), columns[j] / 2.3, row[i] / 2.3],
          k < 0,
        )
      const first = Math.max(0, stop)
      if (first < columns.length - 1)
        b.earth.sheet(
          rows.map((points) => points.slice(first)),
          (i, m) => {
            const j = m + first
            const s = row[i],
              n = columns[j]
            const t = Math.min(1, n / 1.6)
            const c = lerp(soil(s, 0.9), verge(s), t)
            const steep =
              Math.abs(rows[i][j][1] - rows[i][Math.max(0, j - 1)][1]) /
              Math.max(0.3, n - columns[Math.max(0, j - 1)])
            const rock =
              rocky(s) * (0.55 + 0.5 * noise(rows[i][j][0] / 6, rows[i][j][2] / 6, 8)) * (0.4 + 0.6 * t) +
              smooth(0.9, 1.6, steep) * 0.6
            return [
              c,
              clamp(rock, 0, 1),
              Math.max(
                gravel(s),
                (jump ? 0.5 : trodden(s)) * (1 - t) +
                  smooth(1226, 1240, s) * smooth(2064, 2050, s) * 0.42 * t,
              ),
            ]
          },
          k < 0,
        )
      // The back wall of the pit under a lip and under a landing. It turns its back
      // to the sun, so the bright ground has to light it.
      for (const [s, end] of [
        [row[0], 0],
        [row.at(-1), 1],
      ]) {
        const other = end ? s + 0.004 : s - 0.004
        if (!jump || gapAt(other) === jump) continue
        const top = columns.map((n) => beside(other, k, n))
        const foot = columns.map((n) => beside(s, k, n))
        for (let j = 1; j < columns.length - 2; j++) {
          if (top[j][1] - foot[j][1] < 0.12 && top[j - 1][1] - foot[j - 1][1] < 0.12) continue
          const u = columns[j - 1],
            v = columns[j]
          b.schist.face(
            up(foot[j - 1], -0.2),
            up(foot[j], -0.2),
            up(top[j], 0.02),
            up(top[j - 1], 0.02),
            hue(pitTint(jump.lip), 1.5 * pale(jump.lip)),
            u / 2.6,
            0,
            v / 2.6,
            (top[j][1] - foot[j][1]) / 2.6,
            hue(pitTint(jump.lip), 0.9 * pale(jump.lip)),
          )
        }
      }
    }
    // Open ground crosses under the jumps and under the plank bridge.
    if (jump || saddle(row[1]) > 0.05) {
      const across = [-1, -0.4, 0.4, 1]
      b.earth.sheet(
        row.map((s) => across.map((u) => up(point(s, u * route(s).w), bed(s) - route(s).y))),
        (i) => [soil(row[i], gravel(row[i]) ? 0.9 : 0.72), rocky(row[i]), Math.max(gravel(row[i]), 0.4)],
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
        const top = end ? y : y - jump.rise
        const low = floorOf(jump)
        const a = point(s, -w, low - y),
          d = point(s, w, low - y)
        b.schist.face(
          a,
          d,
          up(d, top - low - 0.05),
          up(a, top - low - 0.05),
          hue(pitTint(jump.lip), 1.35 * pale(jump.lip)),
          0,
          0,
          (2 * w) / 2.6,
          (top - low) / 2.6,
          hue(pitTint(jump.lip), 0.75 * pale(jump.lip)),
        )
      }
    }
  }
}
// Damp and mossy in the forest, pale granite on the ridge, or from the top of the mountain
// the first pit would look like a trench.
const pitTint = (lip) => (lip > 1200 ? 0xffffff : lip > 700 ? 0xa3a27c : 0xe6d6bc)
const pale = (lip) => (lip < 700 ? 1.8 : 1)

export const ribs = [-1, -0.8, -0.5, -0.18, 0.18, 0.5, 0.8, 1]
// The ramp at the top is dark with dew.
export const aged = (s) => 0.55 + 0.45 * smooth(6, 40, s)
export function lane(b, start, fine) {
  const end = Math.min(start + 40, finishLine + 40)
  for (const row of slices(start, end, fine ? 0.5 : 4)) {
    if (gapAt(row[0])) continue
    // Split where the surface changes, then lay each run in one sheet.
    let from = 0
    const kindAt = (i) => floorKind((row[i] + row[i + 1]) / 2, fine)
    for (let i = 1; i < row.length; i++) {
      if (i < row.length - 1 && kindAt(i) === kindAt(from)) continue
      surface(b, row.slice(from, i + 1), kindAt(from))
      from = i
    }
  }
  if (fine) treads(b, start)
}
function floorKind(s, fine) {
  if (s >= 3006 || wood(s)) return 'wood'
  if (stair(s) && fine && manner(s) !== 'roots') return 'steps'
  if (stair(s) && manner(s) === 'ledge') return 'ledge'
  return paved(s) ? 'setts' : 'earth'
}
function surface(b, row, kind) {
  if (kind === 'steps') return
  const rows = row.map((s) => ribs.map((u) => point(s, u * route(s).w)))
  if (kind === 'earth' || kind === 'ledge') {
    const bare = kind === 'ledge' ? 1 : 0
    b.earth.sheet(rows, (i, j) => {
      const s = row[i],
        u = Math.abs(ribs[j])
      // Two worn wheel lines, a slightly rougher middle and soft edges.
      const worn = 1.02 - 0.2 * smooth(0.62, 1, u) - 0.06 * smooth(0.3, 0, u)
      return [
        soil(s, worn),
        Math.max(bare, rocky(s) * (0.6 + 0.6 * noise(rows[i][j][0] / 5, rows[i][j][2] / 5, 8))),
        trodden(s) + 0.35 * smooth(1, 0.4, u),
      ]
    })
    return
  }
  const setts = kind === 'setts'
  const scale = setts ? 2.3 : 2.6
  b[setts ? 'cobble' : 'timber'].sheet(rows, (i, j) => {
    const u = Math.abs(ribs[j])
    const s = row[i]
    const c = tunnel(s)
      ? lampLight(s, 0.85)
      : setts
        ? hue(0xe8dccb, 0.98 - 0.3 * smooth(0.55, 1, u))
        : hue(s < 3006 ? 0xe4d6c4 : 0xb4c2d6, (0.98 - 0.28 * smooth(0.7, 1, u)) * aged(s))
    return [c, (ribs[j] * route(s).w) / scale, s / scale]
  })
}

// Four ways down a steep place: ledges in the granite, roots that hold the soil
// of the forest, slabs of schist beside the terraces and the village stairs.
export const manner = (s) => (s < 700 ? 'ledge' : s < 1200 ? 'roots' : s < 1800 ? 'slab' : 'stair')
const flights = steps
  .filter(([from]) => manner(from) !== 'roots')
  .map(([from, to]) => {
    const kind = manner(from)
    const cuts = [from]
    while (to - cuts.at(-1) > 0.9)
      cuts.push(
        cuts.at(-1) +
          (kind === 'stair'
            ? 1 / 3
            : (kind === 'slab' ? 0.34 : 0.36) + (kind === 'slab' ? 0.12 : 0.3) * rnd(from, cuts.length, 40)),
      )
    while (to - cuts.at(-1) > 0.5) cuts.push(cuts.at(-1) + (to - cuts.at(-1)) / 2)
    cuts.push(to)
    return { kind, cuts }
  })
const looks = {
  ledge: ['rock', 0xf3ead9, 'rock'],
  slab: ['rock', 0xb59c80, 'schist'],
  stair: ['rock', 0xe6dac6, 'rock'],
}
const treadRibs = [-1, -0.62, -0.2, 0.22, 0.6, 1]
function treads(b, start) {
  for (const { kind, cuts } of flights) {
    if (cuts.at(-1) <= start || cuts[0] >= start + 40) continue
    const [top, tint, front] = looks[kind]
    // Cut edges run a little askew in the rock and straight in the village.
    const line = (i, u) => {
      if (kind === 'stair' || i === 0 || i === cuts.length - 1) return cuts[i]
      return cuts[i] + 0.1 * (rnd(i, 42) - 0.5) * 2 * u + 0.05 * noise(u * 1.9 + i * 3.7, cuts[0], 43)
    }
    for (let i = 0; i < cuts.length - 1; i++) {
      if (cuts[i] < start || cuts[i] >= start + 40) continue
      const y = route(cuts[i]).y,
        next = route(cuts[i + 1]).y
      const at = (j, u, back, h) => {
        const s = line(j, u) - back
        const p = point(s, u * route(s).w)
        p[1] = h
        return p
      }
      const tone = 0.86 + 0.24 * rnd(i, cuts[0], 44)
      const wide = kind === 'stair' ? 0.035 : 0.05
      const rows = [
        treadRibs.map((u) => at(i, u, 0, y)),
        treadRibs.map((u) => at(i + 1, u, wide, y)),
        treadRibs.map((u) => at(i + 1, u, 0, y - wide * 0.55)),
      ]
      b[top].sheet(rows, (r, j) => [
        hue(tint, tone * [0.66, 1, 1.16][r] * (1 - 0.16 * Math.abs(treadRibs[j]))),
        0,
        0,
      ])
      const foot = [rows[2], treadRibs.map((u) => at(i + 1, u, -0.004, next))]
      b[front].sheet(foot, (r, j) => [
        hue(tint, tone * (r ? 0.42 : 0.8)),
        (treadRibs[j] * route(cuts[i]).w) / 2.6,
        r ? 0 : (y - next) / 2.6,
      ])
      for (const m of [0, 5])
        b[top].face(
          rows[0][m],
          up(rows[2][m], next - rows[2][m][1]),
          rows[2][m],
          rows[1][m],
          hue(tint, tone * 0.7),
        )
    }
  }
}

// ------------------------------------------------------------------ edges

const granite = 0xf2e9db
// Stones along the lane: mostly knee-high, now and then up to the handlebar.
export function stones(b, s, k, fine, { tall = 1, tint = granite, moss = 0 } = {}) {
  const r = (n) => rnd(s, k, n)
  const mid = r(1) > 0.8
  // Inside a bend they crowd together and pass close to the rider's knee.
  const high =
    ((mid ? 0.72 + 0.5 * r(2) : 0.3 + 0.3 * r(2)) * tall) / (1 + 14 * Math.max(0, k * curve(s + 0.5)))
  const deep = high * (0.7 + 0.35 * r(3)) + 0.14,
    long = Math.max(0.6, high * (0.85 + 0.45 * r(4)))
  const at = s + 0.5 + (r(5) - 0.5) * 0.5
  const { a } = route(at)
  const p = beside(at, k, deep * 0.9)
  const tone = 0.78 + 0.34 * r(6)
  const c = lerp(hue(tint, tone), hue(0x9aa35c, tone), moss * r(8))
  if (fine || high > 0.6)
    b.rock.rock(
      p[0],
      bed(at) + high * 0.24,
      p[2],
      [deep, high * 0.76, long],
      a + (r(7) - 0.5) * 0.7,
      (s * 7 + k + 9) | 0,
      c,
      fine && high > 0.45,
    )
  // Loose stones fill the space behind.
  if (fine)
    for (let i = 0; i < 2; i++) {
      const n = 0.8 + 3.2 * rnd(s, k, 20 + i)
      const size = 0.1 + 0.3 * rnd(s, k, 30 + i) ** 2
      const q = beside(at + rnd(s, k, 40 + i), k, n)
      b.rock.rock(
        q[0],
        q[1] + size * 0.2,
        q[2],
        [size, size * 0.7, size * 1.2],
        r(9) * 6,
        (s + i * 5 + 11) | 0,
        c,
        false,
      )
    }
}
// A tor: a few great blocks leaning on each other, `n` metres off the lane.
export function tor(b, s, k, n, size, seed, fine, tint = granite) {
  const foot = beside(s, k, n + size * 0.72)
  const { a } = route(s)
  for (const [x, z, h, w, d, turn] of [
    [0, 0, 1, 0.72, 0.8, 0.2],
    [0.5, 0.75, 0.6, 0.62, 0.6, 1.1],
    [-0.12, -0.92, 0.72, 0.5, 0.52, -0.5],
    [0.62, -0.42, 0.44, 0.55, 0.62, 2.1],
    [0.02, 0.2, 1.42, 0.42, 0.5, 0.9],
  ]) {
    const i = rnd(seed, Math.round(x * 90), 3)
    const right = k * x * size,
      ahead = z * size
    const p = [
      foot[0] + Math.cos(a) * right + Math.sin(a) * ahead,
      foot[1],
      foot[2] + Math.sin(a) * right - Math.cos(a) * ahead,
    ]
    const base = h > 1.2 ? 0.86 : 0.1
    b.rock.rock(
      p[0],
      p[1] + size * (base + (h > 1.2 ? 0.2 : h * 0.34)),
      p[2],
      [w * size, (h > 1.2 ? 0.42 : h * 0.72) * size, d * size],
      a + turn + i,
      seed + Math.round(z * 10),
      hue(tint, 0.84 + 0.25 * i),
      fine,
    )
  }
}
// Fallen blocks along the far wall of a pit, some of them up on its rim.
export function rubble(b, jump, fine) {
  const s = jump.lip + jump.gap
  const { w, y } = route(s)
  const deep = y - floorOf(jump)
  for (let i = 0; i < 26; i++) {
    const r = (n) => rnd(jump.lip, i, 800 + n)
    const k = i % 2 ? 1 : -1
    const n = 0.2 + (i / 26) * 19 + r(1)
    const size = (0.35 + 0.75 * r(2) ** 2) * Math.min(1, deep / 1.8)
    const high = r(3) > 0.62 && n > 2.2
    const p = beside(high ? s + 0.3 + r(4) : s - size * 0.8 - 0.9 * r(4), k, n)
    if (!high) p[1] = Math.min(p[1], y - 0.5)
    b.rock.rock(
      p[0],
      p[1] + size * 0.3,
      p[2],
      [size, size * 0.72, size * 1.2],
      r(5) * 6,
      i,
      hue(granite, 0.74 + 0.32 * r(6)),
      fine && size > 0.6,
    )
  }
  // Under the flight itself they stay low.
  for (let i = 0; i < 5; i++) {
    const size = Math.min(0.55, deep * 0.3) * (0.6 + 0.5 * rnd(jump.lip, i, 820))
    const p = point(s - 0.5 - 1.6 * rnd(jump.lip, i, 821), w * (i / 2 - 1), 0)
    b.rock.rock(
      p[0],
      floorOf(jump) + size * 0.3,
      p[2],
      [size, size * 0.7, size * 1.1],
      i * 2,
      i + 3,
      hue(granite, 0.8),
      fine,
    )
  }
}
// A dry-stone wall from s to t: courses of schist under rough cap stones.
export function dryWall(
  b,
  s,
  t,
  k,
  fine,
  { top = wallTop, back = 0.42, mat = 'schist', tint = 0xffffff, out = 0 } = {},
) {
  const h = top(s, k),
    g = top(t, k)
  const p = edge(s, k, out),
    q = edge(t, k, out)
  p[1] = bed(s)
  q[1] = bed(t)
  const [a, d] = [p, q]
  const lit = hue(tint, 1),
    low = hue(tint, 0.5)
  b[mat].face(up(a, -0.4), up(d, -0.4), up(d, g), up(a, h), lit, s / 2.6, -0.15, t / 2.6, (h + g) / 5.2, low)
  const a2 = edge(s, k, out + back),
    d2 = edge(t, k, out + back)
  a2[1] = a[1]
  d2[1] = d[1]
  b[mat].face(up(a, h), up(d, g), up(d2, g), up(a2, h), hue(tint, 1.05), s / 2.6, 0, t / 2.6, 0.16)
  if (step(s, k) < 0.5)
    b[mat].face(up(a2, -3), up(d2, -3), up(d2, g), up(a2, h), lit, s / 2.6, -1.1, t / 2.6, h / 2.6, low)
  if (!fine) return
  // Cap stones of uneven length, each a little askew.
  for (let i = 0; i < 2; i++) {
    const r = (n) => rnd(s, k, i + 2 * n)
    const from = (i + 0.12 * r(1)) / 2,
      to = (i + 1 - 0.1 * r(2)) / 2
    const wide = back + 0.05 + 0.12 * r(3)
    const corner = (f, n) => {
      const m = s + f * (t - s)
      const c = edge(m, k, out + n)
      c[1] = bed(m) + h + (g - h) * f - 0.02
      return c
    }
    const near = -0.05 * r(4),
      skew = 0.05 * (r(5) - 0.5)
    b[mat].slab(
      [
        corner(from, near + skew),
        corner(to, near - skew),
        corner(to, wide - skew),
        corner(from, wide + skew),
      ],
      0.06 + 0.07 * r(0),
      hue(tint, 0.8 + 0.5 * r(6)),
    )
  }
}
