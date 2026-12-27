import { kyoto } from './courses/kyoto.js'
import { add, hue, up } from './kit.js'
import { rnd } from './utils.js'
import { beside, edge } from './kyoto-land.js'
import { patch, strip, twigs } from './kyoto-paint.js'
import { beneath } from './kyoto-plan.js'
import { beam } from './kyoto-roof.js'

const { route, point } = kyoto

// Things that turn up in several places: lanterns, fences, railings, gates, people.

// Metres to the right, up and ahead of a place that looks along `heading`.
export const frame =
  ([x, y, z], heading) =>
  (i, h, l) => [x + Math.cos(heading) * i + Math.sin(heading) * l, y + h, z + Math.sin(heading) * i - Math.cos(heading) * l]
// The same, given beside the lane: `out` metres away from its edge.
export function spot(s, k, n, h = 0) {
  const p = beside(s, k, n, h)
  const { a } = route(s)
  const f = frame(p, a)
  return (out, high, ahead) => f(k * out, high, ahead)
}

// Turned or cut from one piece: rows of radius and height, with flat or round sides.
//
// A tip is a tiny ring. A single point would have no normal, and the triangles that end in
// it would turn black.
export const tip = 0.003
export function turned(kit, [x, y, z], turn, rows, sides, tint, { flat = true, size = 1, u = 1, v = 1 } = {}) {
  const at = (radius, h, j) => {
    const a = turn + ((j + 0.5) / sides) * 6.2832
    const r = Math.max(radius, tip)
    return [x + Math.sin(a) * r * size, y + h * size, z - Math.cos(a) * r * size]
  }
  if (!flat) {
    kit.sheet(
      rows.map(([r, h]) => Array.from({ length: sides + 1 }, (_, j) => at(r, h, j))),
      (i, j) => [Array.isArray(tint[0]) ? tint[i] : tint, (j / sides) * u, (i / (rows.length - 1)) * v],
      true,
    )
    return
  }
  for (let i = 1; i < rows.length; i++) {
    const [r, h] = rows[i - 1],
      [q, g] = rows[i]
    const c = Array.isArray(tint[0]) ? tint[i] : tint
    for (let j = 0; j < sides; j++) kit.face(at(r, h, j + 1), at(r, h, j), at(q, g, j), at(q, g, j + 1), c, 0, 0, u, v)
  }
}

// ---------------------------------------------------------------- lanterns

const flame = [1, 0.72, 0.36]
// A stone lantern with six sides, in proportions of the old ones.
export function toro(b, at, turn, size, fine, tint = 0xded6c6) {
  const c = hue(tint, 0.95),
    d = hue(tint, 0.62)
  const o = { size }
  if (!fine) {
    turned(b.stone, at, turn, [[0.27, -0.2], [0.27, 0.14], [0.1, 0.17], [0.1, 0.66], [0.25, 0.72], [0.16, 0.79], [0.16, 1.05], [0.38, 1.05], [0.08, 1.36], [0, 1.5]], 4, c, o)
    return
  }
  turned(b.stone, at, turn, [[0.31, -0.25], [0.31, 0.09], [0.25, 0.12], [0.22, 0.18], [0.13, 0.2]], 6, c, o)
  turned(b.stone, at, turn, [[0.105, 0.18], [0.098, 0.4], [0.125, 0.41], [0.125, 0.46], [0.098, 0.47], [0.108, 0.68]], 6, c, o)
  turned(b.stone, at, turn, [[0.13, 0.66], [0.25, 0.73], [0.27, 0.8], [0.2, 0.82]], 6, c, o)
  turned(b.stone, at, turn, [[0.155, 0.81], [0.155, 1.06]], 6, d, o)
  turned(b.stone, at, turn, [[0.17, 1.05], [0.4, 1.06], [0.415, 1.12], [0.24, 1.21], [0.1, 1.33], [0.055, 1.335], [0.095, 1.4], [0.075, 1.46], [0, 1.55]], 6, c, o)
  for (let j = 0; j < 6; j++) {
    if (j % 3 === 2) continue
    const a = turn + ((j + 1) / 6) * 6.2832
    const f = frame(at, a)
    const w = 0.05 * size,
      l = 0.1365 * size
    b.lantern.face(f(-w, 0.86 * size, l), f(w, 0.86 * size, l), f(w, 1.02 * size, l), f(-w, 1.02 * size, l), flame, 0, 0.3, 1, 0.7)
  }
}
// Paper on bamboo ribs. Red ones glow like embers, white ones like butter.
const papers = [
  [1, 0.8, 0.52],
  [1, 0.17, 0.08],
]
export function paperLantern(b, [x, y, z], r, h, red, fine, { turn = 0, cord = 0.25 } = {}) {
  const c = papers[red ? 1 : 0]
  const rows = fine
    ? [
        [0.42, -0.5],
        [0.72, -0.42],
        [0.96, -0.2],
        [1, 0.02],
        [0.94, 0.24],
        [0.7, 0.43],
        [0.42, 0.5],
      ]
    : [
        [0.5, -0.5],
        [1, 0],
        [0.5, 0.5],
      ]
  const sides = fine ? 9 : 5
  b.lantern.sheet(
    rows.map(([k, v]) => Array.from({ length: sides + 1 }, (_, j) => {
      const a = turn + (j / sides) * 6.2832
      return [x + Math.sin(a) * r * k, y + v * h, z - Math.cos(a) * r * k]
    })),
    (i, j) => [c, j / sides, rows[i][1] + 0.5],
    true,
  )
  if (!fine) return
  const dark = hue(0x15100d)
  turned(b.solid, [x, y - h * 0.5, z], turn, [[r * 0.44, -h * 0.075], [r * 0.46, 0.01]], 8, dark)
  turned(b.solid, [x, y + h * 0.5, z], turn, [[r * 0.46, -0.01], [r * 0.44, h * 0.075], [0, h * 0.076]], 8, dark)
  if (cord) b.solid.tube([[x, y + h * 0.57, z], [x, y + h * 0.57 + cord, z]], 0.007, dark, 3)
}
// A box of paper in a wooden frame, on the ground or on a post.
export function andon(b, at, turn, w, h, fine, high = 0) {
  const f = frame(at, turn)
  const c = papers[0]
  const r = w / 2
  if (high) beam(b.timber, f(0, -0.3, 0), f(0, high, 0), 0.075, 0.075, hue(0x33251b))
  const side = (i, l, m, n) => b.lantern.face(f(i, high + 0.03, l), f(m, high + 0.03, n), f(m, high + h, n), f(i, high + h, l), c, 0, 0.12, 1, 0.9)
  side(-r, -r, r, -r)
  side(r, -r, r, r)
  side(r, r, -r, r)
  side(-r, r, -r, -r)
  if (!fine) return
  const wood = hue(0x2c1f17)
  for (const [i, l] of [
    [-r, -r],
    [r, -r],
    [r, r],
    [-r, r],
  ])
    beam(b.timber, f(i, high - 0.02, l), f(i, high + h + 0.02, l), 0.026, 0.026, wood)
  for (const v of [high + 0.03, high + h * 0.52, high + h])
    for (const [p, q] of [
      [f(-r, v, -r), f(r, v, -r)],
      [f(-r, v, r), f(r, v, r)],
      [f(-r, v, -r), f(-r, v, r)],
      [f(r, v, -r), f(r, v, r)],
    ])
      beam(b.timber, p, q, 0.022, 0.022, wood)
  // A little roof keeps the rain off.
  if (!high) return
  const e = r * 1.7
  for (const [i, l, m, n] of [
    [-1, -1, 1, -1],
    [1, -1, 1, 1],
    [1, 1, -1, 1],
    [-1, 1, -1, -1],
  ])
    b.timber.face(f(i * e, high + h + 0.02, l * e), f(m * e, high + h + 0.02, n * e), f(0, high + h + 0.13, 0), f(0, high + h + 0.13, 0), hue(0x4a372a), 0, 0, 0.3, 0.1)
}
// Bronze, hanging from a chain under the eaves of shrine and temple.
export function bronze(b, at, size, fine, cord = 0.5) {
  const c = hue(0x4d5a45),
    d = hue(0x2f3a2e)
  const [x, y, z] = at
  const o = { size }
  turned(b.solid, at, 0, [[0.05, -0.02], [0.17, 0.02], [0.2, 0.06], [0.15, 0.08]], fine ? 6 : 4, d, o)
  turned(b.solid, at, 0, [[0.15, 0.32], [0.29, 0.33], [0.3, 0.36], [0.13, 0.44], [0.05, 0.5], [0, 0.56]], fine ? 6 : 4, c, o)
  turned(b.lantern, at, 0, [[0.135, 0.08], [0.135, 0.33]], fine ? 6 : 4, flame, { size, u: 1, v: 1 })
  if (!fine) return
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * 6.2832 + 0.5236
    const p = [x + Math.sin(a) * 0.142 * size, y + 0.07 * size, z - Math.cos(a) * 0.142 * size]
    b.solid.tube([p, up(p, 0.26 * size)], 0.012 * size, c, 4)
    for (const t of [0.1, 0.2]) {
      const e = a + 1.0472
      const q = [x + Math.sin(e) * 0.142 * size, y + 0.07 * size, z - Math.cos(e) * 0.142 * size]
      b.solid.tube([up(p, t * size), up(q, t * size)], 0.007 * size, d, 3)
    }
  }
  b.solid.tube([up(at, 0.55 * size), up(at, 0.55 * size + cord)], 0.012, d, 3)
}

// ------------------------------------------------------- fences and railings

// Square stone posts close together under one rail, around the yard of the shrine.
export function stonePosts(b, s, t, k, fine) {
  const c = hue(0xe2dccd)
  const every = fine ? 0.33 : 1.32
  for (let d = Math.ceil(s / every) * every; d < t; d += every) {
    const f = spot(d, k, 0)
    const { a } = route(d)
    const tone = 0.84 + 0.26 * rnd(Math.round(d * 9), k, 52)
    b.stone.block(f(0.085, -0.2, 0), [0.15, 1.18, fine ? 0.15 : 0.5], a, c.map((v) => v * tone), 1.6, c.map((v) => v * 0.5))
    if (fine && Math.round(d / every) % 9 === 0) b.stone.block(f(0.085, -0.2, 0), [0.21, 1.42, 0.21], a, c.map((v) => v * tone), 1.6, c.map((v) => v * 0.5))
  }
  const p = spot(s, k, 0),
    q = spot(t, k, 0)
  beam(b.stone, p(0.085, 0.68, 0), q(0.085, 0.68, 0), 0.07, 0.11, c)
}
// Bundles of brushwood between split bamboo, waist high.
export function brushwood(b, s, t, k, fine, high = 0.92) {
  const at = (d, n, h) => {
    const p = edge(d, k, n)
    p[1] = Math.min(p[1], beside(d, k, 0.2)[1]) + h
    return p
  }
  // Two layers of twigs, ragged at the top, with darkness between them.
  const [u0, v0, u1, v1] = twigs
  const long = 1.5
  const step = fine ? 0.5 : t - s
  for (let d = s; d < t - 0.01; d += step) {
    const e = Math.min(t, d + step)
    const tone = 0.86 + 0.3 * rnd(Math.round(d * 5), k, 53)
    const c = [tone, tone * 0.98, tone * 0.95],
      low = c.map((v) => v * 0.42)
    const from = rnd(Math.round(d * 5), k, 54) * (1 - (e - d) / long)
    const [p, q] = [u0 + (u1 - u0) * from, u0 + (u1 - u0) * (from + (e - d) / long)]
    const tall = high * 1.3 * (0.96 + 0.08 * rnd(Math.round(d * 5), k, 57))
    b.trees.face(at(d, 0.02, -0.15), at(e, 0.02, -0.15), at(e, 0.08, tall), at(d, 0.08, tall), c, p, v0, q, v1, low)
    b.trees.face(at(d, 0.2, -0.15), at(e, 0.2, -0.15), at(e, 0.14, tall * 1.02), at(d, 0.14, tall * 1.02), c.map((v) => v * 0.6), q, v0, p, v1, low.map((v) => v * 0.6))
    if (fine) b.solid.face(at(d, 0.12, -0.15), at(e, 0.12, -0.15), at(e, 0.12, high * 0.86), at(d, 0.12, high * 0.86), hue(0x1d140e))
  }
  const pole = hue(0xe8d9a4)
  for (const h of fine ? [0.3, 0.74] : [0.74]) b.cane.tube([at(s, 0.005, h), at(t, 0.005, h)], 0.026, pole, fine ? 5 : 3, 1, (t - s) / 0.78, s * 0.3)
  if (fine)
    for (let d = s; d < t; d += 0.5)
      for (const h of [0.3, 0.74]) b.solid.block(at(d, 0.0, h - 0.035), [0.05, 0.07, 0.03], route(d).a, hue(0x1c1512))
}
// A wooden railing: posts with bronze caps, a round top rail and two flat ones.
export function railing(b, s, t, k, fine, { n = 0, high = 1.02, tint = 0x5b3f2c, cap = 0x6c5b34, every = 1.95, thick = 1, base } = {}) {
  const at = (d, h, off = 0) => {
    const p = edge(d, k, n + 0.06 * thick + off, h)
    if (base) p[1] = base(d) + h
    return p
  }
  const c = hue(tint)
  for (let d = Math.ceil(s / every - 0.001) * every; d < t - 0.01; d += every) {
    const p = at(d, -0.12)
    const { a } = route(d)
    b.timber.block(p, [0.115 * thick, high + 0.2, 0.115 * thick], a, c, 1.2, c.map((v) => v * 0.7))
    if (fine) turned(b.solid, up(p, high + 0.2), a, [[0.062, 0], [0.072, 0.02], [0.05, 0.05], [0.066, 0.1], [0.045, 0.15], [0, 0.19]], 7, hue(cap), { flat: false, size: thick })
  }
  const cuts = [s]
  const stride = fine ? every : 4
  for (let d = Math.ceil(s / stride + 0.001) * stride; d < t - 0.05; d += stride) cuts.push(d)
  cuts.push(t)
  for (let i = 1; i < cuts.length; i++) {
    const p = cuts[i - 1],
      q = cuts[i]
    b.timber.tube([at(p, high), at(q, high)], 0.052 * thick, c.map((v) => v * 1.12), fine ? 7 : 4, 0.3, (q - p) / 1.2)
    for (const [h, w, l] of fine
      ? [
          [high * 0.62, 0.05, 0.075],
          [high * 0.2, 0.06, 0.1],
        ]
      : [[high * 0.4, 0.05, 0.12]])
      beam(b.timber, at(p, h), at(q, h), w * thick, l * thick, c)
  }
}
// A rope between low posts, dyed red and white, where people stand and watch.
export function ropeLine(b, s, t, k, fine, high = 0.86) {
  const every = 2
  for (let d = Math.ceil(s / every - 0.001) * every; d < t - 0.01; d += every) {
    const p = edge(d, k, 0.05, -0.1)
    b.cane.tube([p, up(p, high + 0.14)], 0.034, hue(0xd9c98c), fine ? 6 : 3, 1, 1.2, d * 0.21)
    const e = Math.min(t, d + every)
    const q = edge(e, k, 0.05, high)
    const m = add(edge((d + e) / 2, k, 0.05, high), [0, -0.09, 0])
    b.cloth.tube([up(p, high + 0.1), m, q], 0.022, hue(0xc03324), fine ? 5 : 3)
  }
}

// ------------------------------------------------------------------- people

// Between two neighbours of the picture runs a slanting line: where it lies at the top
// and at the bottom, in pixels.
const seams = [
  [0, 0],
  [214, 162],
  [326, 328],
  [500, 476],
  [628, 634],
  [796, 776],
  [886, 934],
  [1087, 1088],
  [1238, 1238],
  [1397, 1385],
  [1538, 1538],
  [1640, 1690],
  [1847, 1817],
  [1976, 1986],
  [2172, 2172],
]
// Some of the fourteen people of the picture, side by side on one card.
export function people(b, [x, y, z], heading, first, count, { high = 1.76, tint = 1 } = {}) {
  const f = frame([x, y, z], heading)
  const u = ((first % 14) + 14) % 14
  const [l, r] = [seams[u], seams[Math.min(14, u + count)]]
  const mid = (l[0] + l[1] + r[0] + r[1]) / 4
  const at = (px, h) => f((px - mid) * 0.00262 * (high / 1.76), h, 0)
  const c = [tint, tint, tint]
  const low = c.map((v) => v * 0.62)
  b.people.sheet([[at(l[1], -0.03), at(r[1], -0.03)], [at(l[0], high), at(r[0], high)]], (i, j) => [i ? c : low, (j ? r : l)[1 - i] / 2172, i ? 0.99 : 0.012])
}
// Somebody who sits on his heels. The picture is folded at the waist: its lower part lies
// over the knees and drops to the cushion in front of them. For everyone who can sit like
// that: between which pixels his robe or skirt lies, and the outline of his upper body
// without a sleeve of his neighbours, as height, left and right.
const kneeling = [
  [1, 194, 304, [[0, 230, 326], [130, 232, 328], [290, 179, 332], [461, 190, 322]]],
  [3, 496, 616, [[0, 505, 625], [130, 518, 616], [290, 499, 627], [461, 494, 628]]],
  [5, 794, 902, [[0, 798, 886], [130, 798, 882], [290, 786, 928], [461, 788, 912]]],
  [6, 936, 1052, [[0, 888, 1064], [130, 892, 1064], [215, 899, 1090], [290, 946, 1080], [461, 928, 1076]]],
  [7, 1100, 1204, [[0, 1112, 1232], [130, 1128, 1218], [290, 1090, 1230], [461, 1096, 1216]]],
  [8, 1248, 1370, [[0, 1244, 1396], [130, 1244, 1396], [290, 1247, 1392], [461, 1238, 1380]]],
  [10, 1552, 1646, [[0, 1550, 1650], [130, 1548, 1650], [290, 1543, 1666], [461, 1547, 1650]]],
]
const waist = 392
export function seated(b, [x, y, z], heading, pick, { high = 1.66, tint = 1 } = {}) {
  const f = frame([x, y, z], heading)
  const [, p0, p1, outline] = kneeling[((pick % 7) + 7) % 7]
  const scale = 0.00262 * (high / 1.76)
  const mid = (p0 + p1) / 2
  const c = [tint, tint, tint]
  const seat = (461 - waist) * scale
  // The upper body goes down to the cushion behind the knees.
  b.people.sheet(
    outline.toReversed().map(([v, ...ends]) => ends.map((px) => f((px - mid) * scale, (461 - v) * scale, 0.015))),
    (i, j) => {
      const [v, ...ends] = outline.at(-1 - i)
      return [c.map((k) => k * (v > 400 ? 0.55 : v > 200 ? 0.92 : 1)), ends[j] / 2172, 1 - v / 724]
    },
  )
  // Pixels below the waist, how far forward and how high they lie, how much light falls there.
  const lap = [
    [0, 0, 1, 0.66],
    [64, 0.17, 1.08, 1],
    [130, 0.33, 1.16, 1.04],
    [164, 0.42, 0.72, 0.7],
    [198, 0.45, 0, 0.36],
  ]
  const us = [-1, -0.8, -0.44, 0, 0.44, 0.8, 1]
  // Two knees and a fold between them, narrower at the front than at the hips.
  const fold = (u, i) => (u ? 1 : 1 - [0.05, 0.16, 0.34, 0.4, 0][i])
  b.people.sheet(
    lap.map(([, out, h], i) => us.map((u) => f(u * (1 - 0.055 * i) * ((p1 - p0) / 2 + 9) * scale, Math.max(0.004, seat * h * fold(u, i) * (1 - 0.86 * Math.abs(u) ** 4)), -out * (u ? 1 - 0.12 * (Math.abs(u) - 0.44) : 0.93)))),
    (i, j) => [c.map((k) => k * lap[i][3] * (us[j] ? 1 - 0.42 * Math.max(0, Math.abs(us[j]) - 0.44) : 0.62)), (mid + us[j] * (p1 - p0) * 0.5) / 2172, 1 - (waist + lap[i][0]) / 724],
    true,
  )
}
// Spectators along the lane, `n` metres behind its edge, looking up at the rider. `but`
// lists what already stands there: its place and how much room it needs to either side.
export function crowd(b, from, to, k, n, fine, { rows = 1, gap = 1.3, base, tint = 1, but = [] } = {}) {
  for (let r = 0; r < rows; r++)
    for (let s = from + rnd(Math.round(from), r, 55) * 0.6, i = 0; s < to; i++) {
      const q = (m) => rnd(Math.round(from * 3) + i, r * 5 + k + m, 56)
      const count = 1 + ((q(1) * 3.4) | 0)
      const wide = count * 0.41
      const taken = but.find(([at, room]) => s < at + room && s + wide > at - room)
      if (taken) {
        s = taken[0] + taken[1]
        continue
      }
      const mid = s + wide / 2
      const p = beside(mid, k, n + r * 0.75 + 0.35 * q(2))
      if (base) p[1] = base(mid)
      // They turn towards the one who is coming.
      if (fine || i % 2 === 0) people(b, p, route(mid).a + k * (0.95 + 0.4 * q(3)), (q(4) * 14) | 0, count, { high: 1.62 + 0.18 * q(5), tint: tint * (0.86 + 0.22 * q(6)) })
      s += wide + gap * q(7)
    }
}

// ------------------------------------------------------------- checkpoints

// A gate of dark timber with a cloth above the lane that carries a name.
export function noren(b, s, name, fine, { wide = 1.4, low = 2.72, tall: most = 0.62, posts = true, pattern = 0 } = {}) {
  const { w } = route(s)
  // Between houses and in the rows of vermilion gates the cloth is as wide as the lane, so
  // that no eave, no lantern and no post covers a letter. A long name is set smaller there.
  const tight = beneath(s) || wide < w
  const half = tight ? w + 0.04 : Math.max(w + 0.04, wide)
  const [v0, v1, long] = strip(name)
  const free = half - (tight && wide ? 0.11 : 0.2)
  const own = (long * 1024 * most) / 124 / 2
  const tall = most * Math.min(1, Math.max(0.72, free / own / 0.86))
  const text = Math.min(free, (own * tall) / most)
  const top = low + tall
  const wood = hue(0x3a2a20)
  if (posts)
    for (const k of [-1, 1]) {
      // The posts stand at the ends of the cloth, never in front of it.
      const p = edge(s, k, half - w + 0.035, -0.6)
      b.timber.block(p, [0.13, top + 0.92, 0.13], route(s).a, wood, 1.2, wood.map((v) => v * 0.6))
      if (fine) b.stone.block(up(p, 0.4), [0.3, 0.26, 0.3], route(s).a, hue(0xd8d0c0))
    }
  const at = (u, h, d = 0) => point(s + d, u * half, h)
  beam(b.timber, at(-1.1, top + 0.08), at(1.1, top + 0.08), 0.13, 0.15, wood)
  if (fine) beam(b.timber, at(-1.18, top + 0.2), at(1.18, top + 0.2), 0.24, 0.07, wood.map((v) => v * 0.8))
  // Five lengths of cloth with slits between them: the name in the middle, and a whole
  // crest at either end where the letters leave room for it.
  const n = 5
  const crest = text < half * 0.62
  const size = (half / n) * (124 / tall / 1024)
  for (let i = 0; i < n; i++) {
    const u = (j) => ((i + j) / n) * 2 - 1
    const bow = (j) => (fine ? 0.035 * Math.sin((i + j) * 2.2 + s) : 0)
    const a = at(u(0.006), low, bow(0)),
      c = at(u(0.994), low, bow(1))
    const outer = crest && (i === 0 || i === n - 1)
    const mark = i ? 936 / 1024 : 88 / 1024
    // Beyond the letters the cloth is plain.
    const own = (j) => (outer ? mark + (j * 2 - 1) * Math.min(size, 0.084) : Math.min(0.86, Math.max(0.14, 0.5 + ((u(j) * half) / text) * (long / 2))))
    b.print.face(a, c, at(u(0.994), top), at(u(0.006), top), [1, 1, 1], own(0.006), v0, own(0.994), v1)
  }
  if (!posts || beneath(s - 0.5)) return
  // Long banners on bamboo poles beside it, with the crest at their upper end. They stand
  // far enough out to leave the cloth free.
  const out = half - w + 0.2
  for (const k of [-1, 1]) {
    const f = (d, h) => edge(s - 0.5, k, out + d, h)
    b.cane.tube([f(0, -0.3), f(0, 3.35)], 0.028, hue(0xdccb8e), fine ? 6 : 3, 1, 4)
    banner(b, f, pattern + (k > 0 ? 1 : 0), 0.03, 0.5, 1.1, 3.2)
    b.cane.tube([f(0, 3.22), f(0.54, 3.22)], 0.016, hue(0xdccb8e), 4)
  }
}
// A long cloth between two heights: the print square at the top, plain below it, and a
// second print where there is room for one.
function banner(b, f, print, d0, d1, low, top, tint = 0.95) {
  const [u0, p0, u1, p1] = patch(print)
  const wide = d1 - d0
  const c = [tint, tint, tint],
    dark = c.map((v) => v * 0.84)
  const whole = print === 2 || print > 3
  let h = top
  for (let i = 0; h > low + 0.02; i++) {
    const part = Math.min(h - low, i % 2 && !whole ? wide * 1.1 : wide)
    // The plain part takes its colour from the rim of the print.
    if (i % 2 && !whole) b.print.face(f(d0, h - part), f(d1, h - part), f(d1, h), f(d0, h), c, u0 + 0.004, p1 - 0.004, u0 + 0.012, p1 - 0.001, i ? dark : c)
    else b.print.face(f(d0, h - part), f(d1, h - part), f(d1, h), f(d0, h), c, u0, p1 - ((p1 - p0) * part) / wide, u1, p1)
    h -= part
  }
}
