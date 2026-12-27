import { kyoto } from './courses/kyoto.js'
import { add, hue, lerp, up } from './kit.js'
import { rnd, smooth } from './utils.js'
import { bed, bent, beside, edge, ground, gullies } from './kyoto-land.js'
import { bronze, frame, railing, spot, turned } from './kyoto-pieces.js'
import { litter } from './kyoto-plants.js'
import { beam, skirt } from './kyoto-roof.js'

const { route, point } = kyoto

// The shrine on the mountain, its yard, and the long rows of vermilion gates.

const vermilion = 0xe23c10
const soot = 0x14110f

// ------------------------------------------------------------------- gates

// From where to where gates stand close together, and how far apart.
const rows = [
  [290, 446, 0.92],
  [490, 644, 0.98],
  [730, 856, 0.9],
]
// Their places are the same in every version of a block. Towards a name above the lane they
// grow, so that their beams leave it free from thirty metres on, and none stands in it.
const names = kyoto.gates
const free = (s) => {
  const next = names.find((g) => g > s)
  return next - s < 12 ? 3.4 - (1.85 * (next - s)) / 30 : 0
}
const gates = []
for (const [i, [from, to, every]] of rows.entries()) {
  let s = from
  for (let j = 0; s < to; j++) {
    const r = (n) => rnd(j, i, 1000 + n)
    // Now and then a taller one, given by somebody important.
    const great = j === 0 || s + every >= to || r(1) > 0.955
    const age = r(2) ** 1.6
    if (names.every((g) => Math.abs(g - s) > 0.28)) gates.push({
      s,
      great,
      high: Math.max(great ? 3.62 + 0.35 * r(3) : 3.2 + 0.2 * r(3), free(s) + (great ? 0.68 : 0.49)),
      thick: great ? 0.165 : 0.098 + 0.03 * r(4),
      wide: 0.36 + 0.14 * r(5),
      // New ones are orange red, old ones brown and pale.
      tint: lerp(lerp(hue(vermilion), hue(0xc9421c), r(6)), hue(0xa9553a), 0.75 * age),
      lean: (r(7) - 0.5) * 0.012,
    })
    s += every * (0.9 + 0.2 * r(8)) + (great ? 0.12 : 0)
  }
}
const gatesIn = (s0, s1) => gates.filter(({ s }) => s >= s0 && s < s1)

// One gate across the lane: round posts with black feet, a tie beam, and above it
// two beams that curve up at their ends.
// `ahead` puts it that many metres beyond `s`, where the lane has already come to its end.
export function torii(b, s, gate, fine) {
  const { high = 3, thick = 0.11, wide = 0.4, tint = hue(vermilion), lean = 0, out = 0, ahead = 0 } = gate
  const { great = false, base = true, name = false } = gate
  const { w, a } = route(s)
  const x = w + thick + out
  const at = (u, h, d = 0) => {
    const [px, py, pz] = point(s + d + lean * h, u, h)
    return [px + Math.sin(a) * ahead, py, pz - Math.cos(a) * ahead]
  }
  const dark = tint.map((v) => v * 0.5)
  const black = hue(soot)
  for (const k of [-1, 1]) {
    const foot = Math.min(0, beside(s, k, 0.1)[1] - route(s).y) - 0.08
    const post = (h) => at(k * (x - 0.014 * h), h)
    if (fine) {
      b.lacquer.tube([post(0.34), post(high * 0.5), post(high)], [thick, thick * 0.97, thick * 0.93], [tint.map((v) => v * 0.8), tint, tint], great ? 12 : 9, 1, high / 1.9, s * 0.37)
      b.solid.tube([post(foot), post(0.42), post(0.44)], [thick * 1.13, thick * 1.1, thick * 0.98], [black, black.map((v) => v * 1.6), black], great ? 12 : 9)
      if (base) turned(b.stone, post(foot), a, [[thick * 1.9, -0.05], [thick * 1.75, 0.1], [thick * 1.2, 0.13]], 8, hue(0xcfc8b8, 0.8), { flat: false })
    } else {
      b.solid.tube([post(foot), post(0.42)], thick * 1.1, black, 4)
      b.lacquer.tube([post(0.42), post(high)], [thick, thick * 0.94], tint, 4, 1, high / 1.9, s * 0.37)
    }
  }
  // The tie beam runs through both posts.
  const tie = high - (great ? 0.56 : 0.4)
  const reach = x + (great ? 0.34 : 0.22)
  beam(b.lacquer, at(-reach, tie), at(reach, tie), thick * 0.95, great ? 0.2 : 0.14, tint, 0, 1.9)
  const span = x + wide
  const n = fine ? 6 : 2
  const lift = (u) => 0.1 * Math.abs(u) ** 3
  const path = Array.from({ length: n + 1 }, (_, i) => (i / n) * 2 - 1)
  const t0 = high,
    t1 = high + (great ? 0.17 : 0.125),
    t2 = t1 + (great ? 0.17 : 0.125),
    t3 = t2 + 0.03
  const bar = (kit, lo, hi, deep, c, reachOut) => {
    for (let i = 0; i < n; i++) {
      const [p, q] = [path[i], path[i + 1]]
      const f = (u, h, d) => at(u * reachOut, h + lift(u), d)
      const l = (u) => (u * reachOut) / 1.9
      kit.face(f(p, lo, -deep), f(q, lo, -deep), f(q, hi, -deep), f(p, hi, -deep), c, 0, l(p), 0.3, l(q))
      kit.face(f(q, lo, deep), f(p, lo, deep), f(p, hi, deep), f(q, hi, deep), c, 0, l(p), 0.3, l(q))
      kit.face(f(p, lo, deep), f(q, lo, deep), f(q, lo, -deep), f(p, lo, -deep), c.map((v) => v * 0.7), 0, l(p), 0.2, l(q))
      if (fine) kit.face(f(p, hi, -deep), f(q, hi, -deep), f(q, hi, deep), f(p, hi, deep), c)
    }
    if (!fine) return
    for (const u of [-1, 1]) {
      const f = (h, d) => at(u * reachOut, h + lift(1), d)
      kit.face(f(lo, -deep), f(lo, deep), f(hi, deep), f(hi, -deep), c)
    }
  }
  bar(b.lacquer, t0, t1, thick * 0.78, tint, span)
  bar(b.lacquer, t1, t2, thick * 1.02, tint.map((v) => v * 1.05), span + 0.05)
  if (fine) bar(b.solid, t2, t3, thick * 1.25, black, span + 0.09)
  if (!fine) return
  // A short strut in the middle, with a board on the larger ones, and wedges.
  if (!name) b.lacquer.block(at(0, tie + 0.05), [thick * 1.1, high - tie, thick * 0.8], a, tint, 1.6, dark)
  for (const k of [-1, 1]) b.lacquer.block(at(k * (x + thick + 0.035), tie + 0.06), [0.09, 0.05, 0.05], a, tint)
}
export function* tunnel(b, start, fine) {
  for (const g of gatesIn(start, start + 40)) {
    torii(b, g.s, g, fine)
    yield
  }
}
export const within = (s) => rows.some(([a, b]) => s >= a - 0.5 && s < b)
// Between the posts: low kerb stones and moss, so the edge is closed near the ground.
export function sill(b, s, k, fine) {
  if (!fine) return
  const f = spot(s + 0.5, k, 0.12)
  const { a } = route(s)
  b.stone.block(f(0, -0.22, 0), [0.2, 0.34 + 0.05 * rnd(s, k, 61), 0.98], a, hue(0xd6cfbe, 0.76 + 0.3 * rnd(s, k, 62)))
}

// ------------------------------------------------------------------- shrine

// A thick rope of straw between two posts, thickest in the middle, with white paper
// folded in zigzags. `at(u, h)` leads from post to post, u from -1 to 1.
export function shimenawa(b, at, thick, fine) {
  const count = fine ? 15 : 5
  const sag = (u) => 0.34 * u * u - 0.34
  const swell = (t) => thick * (0.36 + 0.64 * Math.sin(t * Math.PI) ** 0.75)
  const path = Array.from({ length: count }, (_, i) => {
    const u = (i / (count - 1)) * 2 - 1
    return at(u, sag(u))
  })
  const straw = hue(0xd9b86e)
  b.timber.tube(path, path.map((_, i) => swell(i / (count - 1))), straw, fine ? 10 : 5, 3, 6)
  // Its strands wind around it.
  if (fine)
    for (const phase of [0, 2.1, 4.2])
      b.timber.tube(
        Array.from({ length: 44 }, (_, i) => {
          const t = i / 43
          const u = t * 2 - 1
          const r = swell(t) * 1.02
          const p = at(u, sag(u))
          return [p[0], p[1] + Math.sin(t * 24 + phase) * r, p[2] + Math.cos(t * 24 + phase) * r]
        }),
        thick * 0.2,
        hue(0xb08a44),
        4,
        1,
        9,
      )
  for (const u of [-0.68, -0.23, 0.23, 0.68]) {
    let p = add(at(u, sag(u)), [0, -thick * 0.8, 0.03])
    const w = thick * 0.55
    for (let j = 0; j < 4; j++) {
      const x = j % 2 ? w * 0.75 : -w * 0.2
      const q = add(p, [x - w * 0.27, -w * 1.75, 0.01])
      b.cloth.face(add(q, [-w * 0.72, 0, 0]), add(q, [w * 0.72, 0, 0]), add(p, [w * 0.72, 0, 0]), add(p, [-w * 0.72, 0, 0]), [0.96, 0.95, 0.92])
      p = add(q, [0, 0.012, 0])
    }
  }
  if (!fine) return
  for (const u of [-0.46, 0, 0.46]) {
    const p = add(at(u, sag(u)), [0, -thick * 0.85, 0])
    b.timber.tube([p, up(p, -thick * 0.8), up(p, -thick * 2.1)], [thick * 0.2, thick * 0.34, thick * 0.5], straw, 7, 2, 1)
  }
}
// The open front hall, where the rider starts under the eaves. Seen from deep inside, one
// great bay frames the way down like a picture: a dark beam above, polished boards below.
// Its measures in metres: how far down the lane the first row of pillars stands, half the
// width of the great bay and of the whole front, the lower edge of the beam, the width of a
// board, and where the lanterns hang: to either side, how high, how far down the lane. From
// the camera of the opening they cover the pillars that carry them.
export const hallway = { front: 2.2, bay: 3.9, wing: 7.7, beam: 3.67, board: 3 / 7, lamp: [3.62, 2.32, 1.65] }
export function* hall(b, fine) {
  const { front, bay, wing, board, lamp } = hallway,
    back = -11
  const wood = 0x3c2a1f
  const c = hue(wood)
  const { a } = route(0)
  const at = (s, x, h) => {
    const p = point(Math.max(s, 0), x)
    p[1] = h
    if (s < 0) p[2] -= s
    return p
  }
  const dim = (k) => c.map((v) => v * k)
  // Pillars: the front row, and one row along each side.
  const rows = [front, -2.2, -6.6, back]
  for (const s of rows)
    for (const x of s === front ? [-wing, -bay, bay, wing] : [-wing, wing]) {
      const low = s === front ? route(s).y - 0.6 : -0.3
      b.timber.tube([at(s, x, low), at(s, x, 4.5)], [0.215, 0.205], [dim(0.7), dim(1.15)], fine ? 14 : 6, 1, 2)
      if (!fine) continue
      turned(b.solid, at(s, x, 0), a, [[0.235, 0], [0.235, 0.2], [0.225, 0.22]], 14, hue(0x6c5b34), { flat: false })
      // Bracket arms under the beam.
      beam(b.timber, at(s, x - 0.8, 4.33), at(s, x + 0.8, 4.33), 0.19, 0.22, dim(1.2))
      for (const d of [-0.68, 0, 0.68]) b.timber.block(at(s, x + d, 4.44), [0.24, 0.18, 0.26], a, dim(1.3))
    }
  yield
  for (const s of rows) {
    beam(b.timber, at(s, -wing - 1, 4.74), at(s, wing + 1, 4.74), 0.26, 0.32, dim(1.15))
    beam(b.timber, at(s, -wing, 3.82), at(s, wing, 3.82), 0.18, 0.3, c)
  }
  for (const x of [-wing, wing]) {
    beam(b.timber, at(back, x, 4.66), at(front + 0.8, x, 4.66), 0.22, 0.28, c)
    beam(b.timber, at(back, x, 3.82), at(front, x, 3.82), 0.16, 0.26, c)
  }
  yield
  // Boards that generations of feet have polished run out to the edge. The lane drops away
  // through a gap in the middle of it, seven boards wide.
  const gap = 3.5 * board,
    rim = 18.5 * board,
    lip = front + 0.3
  for (let i = -18; i <= 18; i++) {
    const [x0, x1] = [(i - 0.5) * board, (i + 0.5) * board]
    const end = Math.abs(i) < 4 ? 0 : lip
    const tone = hue(0x6a4a35, 0.8 + 0.4 * rnd(i, 3, 63))
    const u = rnd(i, 4, 63)
    const long = (end - back) / 1.9
    b.boards.face(at(end, x0, 0), at(end, x1, 0), at(back, x1, 0), at(back, x0, 0), tone, u, 0, u + 0.4, long)
  }
  for (const k of [-1, 1]) {
    // The cheeks of that gap, and the front of the floor.
    const low = route(lip).y - 0.3
    const inner = [at(0, k * gap, -0.4), at(lip, k * gap, low), at(lip, k * gap, 0), at(0, k * gap, 0)]
    b.timber.face(...inner, dim(1.3), 0, 0, 1.2, 0.3)
    const outer = [at(lip, k * gap, -1.7), at(lip, k * rim, -1.7), at(lip, k * rim, 0), at(lip, k * gap, 0)]
    b.timber.face(...outer, dim(1.2), 0, 0, 3, 0.8)
  }
  yield
  // Dark behind and above.
  const wall = [[-wing, -0.3], [wing, -0.3], [wing, 4.8], [-wing, 4.8]].map(([x, y]) => at(back - 0.2, x, y))
  b.timber.face(...wall, hue(0x241812), 0, 0, 14, 2.6)
  const under = [[back, -wing], [back, wing], [front, wing], [front, -wing]].map(([s, x]) => at(s, x, 4.62))
  b.timber.face(...under, hue(0x33241a), 0, 0, 14, 6)
  // Bark shingles: a deep roof with a gentle curve and a thick cut edge. The eaves come down
  // so far that no strip of sky is left between them and the beam, where the page has its type.
  const shape = { eave: [10.6, 9.7], top: [6.4, 0.4], rise: 4.7, sweep: 0.55, sag: 0.42, thick: 0.42 }
  const look = { tint: hue(0x7d6047), mat: 'timber', wood: 0x4a3527, scale: 0.5 }
  skirt(b, { at: at(-4.2, 0, 4.88), turn: 0, ...shape, ...look }, fine)
  beam(b.timber, at(-4.2, -6.5, 9.73), at(-4.2, 6.5, 9.73), 0.5, 0.42, c)
  yield
  const [aside, light, ahead] = lamp
  for (const k of [-1, 1]) {
    bronze(b, at(ahead, k * aside, light - 0.22), 1.05, fine, 0.1)
    beam(b.timber, at(front, k * bay, light + 0.49), at(ahead - 0.05, k * aside, light + 0.49), 0.07, 0.09, dim(0.9))
  }
  bellRope(b, at(front + 0.25, -6.5, 3.9), fine)
  if (fine) for (const [i, [s, x]] of blown.entries()) litter(b, at(s, x, 0), 700 + i)
  yield
}
// Leaves that the wind has blown in, most of them on the sunny side.
const blown = [
  [2.1, 2.2],
  [1.5, 3.1],
  [1.9, 5.1],
  [0.9, 2.5],
  [0.7, 4.4],
  [-0.2, 3.3],
  [-0.5, 1.9],
  [-1.3, 2.7],
  [-0.9, 0.8],
  [2.2, -2.3],
  [1.6, -3.1],
  [0.6, -1.9],
  [2, -5.2],
  [-0.7, -0.6],
]
// In the upright picture the two signs of the city's name stand above the ground, each on
// a frame: behind which strokes its posts rise, in heights of the sign, and how many metres
// below the foot of the sign a second beam joins them.
const frames = { 京: { posts: [-0.43, 0.43], low: 2.6 }, 都: { posts: [-0.444, 0.212] } }
export function stand(b, signs) {
  const tint = hue(0x3a271b)
  for (const [sign, [x, y, z], , high] of signs) {
    const { posts, low } = frames[sign]
    const [from, to] = posts.map((u) => x + u * high)
    const back = z - 0.1 * high - 0.2
    for (const at of [from, to]) {
      const foot = ground(at, back)
      b.timber.tube([[at, foot - 0.6, back], [at, y + 1.1 * high, back]], [0.21, 0.17], tint, 8, 1, 12)
      b.stone.block([at, foot + 0.1, back], [0.8, 0.5, 0.8], 0, hue(0xcfc7b8, 0.9))
    }
    const wide = 0.62 * high
    beam(b.timber, [x - wide, y - 0.16, z], [x + wide, y - 0.16, z], 0.16 * high, 0.32, tint)
    if (low) beam(b.timber, [from - 0.7, y - low, back], [to + 0.7, y - low, back], 0.24, 0.3, tint)
  }
}
// Right of the way the yard ends where the second sign of the city's name begins. A wall of
// fitted stones carries it out over the slope.
export function* terrace(b, fine) {
  const level = -9.9,
    from = 8.6,
    to = 19.8,
    near = -43.6,
    far = -48.4
  // The foot of the wall lies further out than its top, and at a corner in both directions.
  const lean = 0.2
  const run = (list) => {
    const foot = list.map(([x, z]) => {
      const n = Math.max(0, (level - ground(x, z) + 0.5) * lean)
      const fx = x + (x === to ? n : 0),
        fz = z + (z === near ? n : z === far ? -n : 0)
      return [fx, Math.min(level, ground(fx, fz)) - 0.4, fz]
    })
    const along = list.map(([x, z]) => Math.hypot(x - list[0][0], z - list[0][1]))
    b.wall.sheet(
      [foot, list.map(([x, z]) => [x, level, z])],
      (i, j) => [hue(0xffffff, i ? 1.05 : 0.6), along[j] / 2.6, i ? (level - foot[j][1]) / 2.6 : 0],
      true,
    )
  }
  const steps = (a, z, n) => Array.from({ length: n + 1 }, (_, i) => a + ((z - a) * i) / n)
  run(steps(from, to, fine ? 9 : 3).map((x) => [x, near]))
  run(steps(near, far, fine ? 4 : 1).map((z) => [to, z]))
  run(steps(to, from, fine ? 9 : 3).map((x) => [x, far]))
  yield
  const top = [[from, near], [to, near], [to, far], [from, far]].map(([x, z]) => [x, level, z])
  b.earth.face(...top, hue(0xd8d2c4, 0.95), 0, 2, 0, 2.4)
  // Cap stones along the edge.
  if (!fine) return
  const cap = (x, z, turn, i) => {
    const size = [0.94, 0.34 + 0.05 * rnd(i, 1, 71), 0.52]
    b.stone.block([x, level - 0.16, z], size, turn, hue(0xd6cfbe, 0.76 + 0.3 * rnd(i, 2, 71)))
  }
  for (let x = from + 0.5, i = 0; x < to; x += 0.98, i++) {
    cap(x, near - 0.22, 0, i)
    cap(x, far + 0.22, 0, i + 50)
  }
  for (let z = near - 0.8, i = 100; z > far + 0.4; z -= 0.98, i++) cap(to - 0.22, z, Math.PI / 2, i)
  yield
}
// A round bell of brass under the eaves, and the thick plaited rope to shake it with.
function bellRope(b, [x, y, z], fine) {
  const brass = hue(0xb98a34)
  const o = { flat: false }
  turned(b.solid, [x, y - 0.5, z], 0, [[0.02, -0.02], [0.13, 0.02], [0.185, 0.12], [0.19, 0.2], [0.13, 0.33], [0.05, 0.38], [0, 0.39]], fine ? 14 : 6, brass, o)
  turned(b.solid, [x, y - 0.5, z], 0, [[0.198, 0.13], [0.2, 0.16], [0.198, 0.19]], fine ? 14 : 6, hue(0x6d4d1c), o)
  b.solid.tube([[x, y - 0.12, z], [x, y + 0.1, z]], 0.02, hue(0x3a2c18), 4)
  const n = fine ? 26 : 6
  const strands = [0xb3241a, 0xeee4cf, 0x2f4a86]
  for (const [i, tint] of strands.entries())
    b.cloth.tube(
      Array.from({ length: n + 1 }, (_, j) => {
        const t = j / n
        const a = t * 15 + i * 2.094
        return [x + Math.cos(a) * 0.034, y - 0.5 - 2.35 * t, z + 0.05 + Math.sin(a) * 0.034]
      }),
      0.036,
      hue(tint, 0.95),
      fine ? 6 : 3,
    )
  b.cloth.tube([[x, y - 2.84, z + 0.05], [x, y - 3.02, z + 0.05], [x, y - 3.3, z + 0.05]], [0.06, 0.075, 0.1], hue(0xb3241a), fine ? 9 : 4)
}
// The wooden ramp from the stage of the shrine down into the yard, beside wide
// stone steps.
export function* ramp(b, fine) {
  for (const k of [-1, 1]) {
    for (let s = 3; s < 15.8; s += 1.85) railing(b, s, Math.min(15.95, s + 1.85), k, fine, { high: 0.95, tint: 0xa8341c, cap: 0x7a6a3e, every: 1.85 })
    const c = hue(0xe0d8c8)
    const count = fine ? 30 : 10
    for (let i = 0; i < count; i++) {
      const s = 4.6 + (11.2 * i) / count,
        t = 4.6 + (11.2 * (i + 1)) / count
      const y = route(s).y - 0.24,
        next = route(t).y - 0.24
      const p = (d, n, h) => {
        const q = edge(d, k, n)
        q[1] = h
        return q
      }
      const tone = 0.8 + 0.3 * rnd(i, k, 64)
      const [n0, n1] = [0.16, 3.6]
      b.stone.face(p(s, k < 0 ? n1 : n0, y), p(s, k < 0 ? n0 : n1, y), p(t, k < 0 ? n0 : n1, y), p(t, k < 0 ? n1 : n0, y), c.map((v) => v * tone))
      b.stone.face(p(t, k < 0 ? n1 : n0, next), p(t, k < 0 ? n0 : n1, next), p(t, k < 0 ? n0 : n1, y), p(t, k < 0 ? n1 : n0, y), c.map((v) => v * tone * 0.55))
    }
    yield
    // Stringers of stone, with lanterns on their way down.
    for (let s = 4.6; s < 15.4; s += 1.8) {
      const foot = [edge(s, k, 3.6), edge(s + 1.8, k, 3.6), edge(s + 1.8, k, 4), edge(s, k, 4)].map((p) => up(p, -1))
      b.stone.slab(k < 0 ? foot : [foot[1], foot[0], foot[3], foot[2]], 0.95, c)
    }
  }
}

// A guardian fox, sitting upright, with a plain red bib.
export function fox(b, at, heading, size, fine) {
  const f = frame(at, heading)
  const c = 0xd9d4c8
  const { stone } = b
  const s = size
  stone.block(f(0, -0.3, 0), [0.66 * s, 0.3 + 0.62 * s, 0.98 * s], heading, hue(0xcac3b4, 0.8), 1.6, hue(0xcac3b4, 0.5))
  stone.block(f(0, 0.62 * s, 0), [0.78 * s, 0.12 * s, 1.1 * s], heading, hue(0xd6cfc0))
  const y = 0.74 * s
  const q = (i, h, l) => f(i * s, y + h * s, l * s)
  const tint = hue(c)
  // Haunches, body, chest, front legs, neck.
  for (const k of [-1, 1]) {
    stone.ball(...q(0.13 * k, 0.15, -0.16), 0.1 * s, 0.17 * s, 0.2 * s, c, [0, -heading, 0])
    stone.tube([q(0.085 * k, 0.5, 0.2), q(0.085 * k, 0.2, 0.26), q(0.085 * k, 0.02, 0.27), q(0.085 * k, 0.03, 0.36)], [0.075 * s, 0.05 * s, 0.045 * s, 0.05 * s], tint, fine ? 7 : 4)
  }
  stone.tube([q(0, 0.1, -0.24), q(0, 0.32, -0.12), q(0, 0.55, 0.08), q(0, 0.78, 0.17), q(0, 0.92, 0.2)], [0.16 * s, 0.185 * s, 0.155 * s, 0.1 * s, 0.09 * s], tint, fine ? 9 : 5)
  // Head with a long snout and tall ears.
  stone.tube([q(0, 0.96, 0.1), q(0, 0.98, 0.2), q(0, 0.96, 0.3), q(0, 0.93, 0.44)], [0.07 * s, 0.115 * s, 0.09 * s, 0.028 * s], tint, fine ? 8 : 5)
  for (const k of [-1, 1]) stone.tube([q(0.065 * k, 1.03, 0.16), q(0.08 * k, 1.14, 0.15), q(0.085 * k, 1.26, 0.13)], [0.045 * s, 0.035 * s, 0.004 * s], tint, 4)
  // The tail stands up behind the back.
  stone.tube([q(0, 0.1, -0.3), q(0, 0.42, -0.42), q(0, 0.82, -0.4), q(0, 1.12, -0.3), q(0, 1.26, -0.22)], [0.05 * s, 0.1 * s, 0.13 * s, 0.09 * s, 0.01 * s], tint, fine ? 8 : 4)
  const red = hue(0xc4201a)
  b.cloth.face(q(-0.15, 0.5, 0.27), q(0.15, 0.5, 0.27), q(0.1, 0.83, 0.3), q(-0.1, 0.83, 0.3), red)
  if (fine) b.cloth.tube(Array.from({ length: 9 }, (_, i) => q(0.115 * Math.cos((i / 8) * 6.283), 0.82, 0.19 + 0.115 * Math.sin((i / 8) * 6.283))), 0.017 * s, red, 4)
}

// ------------------------------------------------------- between the tunnels

// A red gate of any size, for places away from the lane.
export function gatelet(b, at, heading, h, c, fine) {
  const g = frame(at, heading)
  const w = h * 0.36
  const dark = hue(soot)
  const round = h > 1.5 ? 10 : 5
  for (const u of [-1, 1]) {
    b.lacquer.tube([g(u * w, 0, 0), g(u * w * 0.94, h * 0.86, 0)], h * 0.045, c, fine ? round : 3)
    if (fine) b.solid.tube([g(u * w, -0.01, 0), g(u * w, h * 0.12, 0)], h * 0.053, dark, round)
  }
  beam(b.lacquer, g(-w * 1.25, h * 0.68, 0), g(w * 1.25, h * 0.68, 0), h * 0.045, h * 0.06, c)
  beam(b.lacquer, g(-w * 1.6, h * 0.9, 0), g(w * 1.6, h * 0.9, 0), h * 0.07, h * 0.1, c)
  if (fine) beam(b.solid, g(-w * 1.66, h * 0.965, 0), g(w * 1.66, h * 0.965, 0), h * 0.09, h * 0.03, dark)
}
// A wayside shrine at the brook: a red box under a small roof, candles and dozens
// of little gates that people have left there.
export function* wayside(b, s, k, fine, { n = 2.9, turn = route(s).a + k * -1.15 } = {}) {
  const p = beside(s, k, n)
  const f = frame(p, turn)
  const red = hue(vermilion),
    dark = hue(soot)
  b.wall.block(f(0, -0.8, -0.3), [2.9, 1.32, 2], turn, hue(0xffffff, 0.95), 2.2, hue(0xffffff, 0.5))
  b.stone.block(f(0, 0.5, -0.3), [3.1, 0.13, 2.2], turn, hue(0xd6cfbe))
  // The box with its doors, on four legs.
  b.lacquer.block(f(0, 0.78, -0.55), [1.05, 1, 0.8], turn, red, 1.6, red.map((v) => v * 0.7))
  for (const [i, l] of [
    [-0.58, -0.1],
    [0.58, -0.1],
    [-0.58, -1],
    [0.58, -1],
  ])
    b.lacquer.block(f(i, 0.6, l), [0.1, 1.5, 0.1], turn, red)
  b.timber.face(f(-0.36, 0.86, -0.14), f(0.36, 0.86, -0.14), f(0.36, 1.66, -0.14), f(-0.36, 1.66, -0.14), hue(0x5a3b26), 0, 0, 1, 0.5)
  b.lantern.face(f(-0.24, 1.02, -0.13), f(0.24, 1.02, -0.13), f(0.24, 1.5, -0.13), f(-0.24, 1.5, -0.13), [1, 0.62, 0.28], 0, 0.2, 1, 0.8)
  skirt(b, { at: f(0, 1.98, -0.5), turn, eave: [1.15, 1.05], top: [0.72, 0.06], rise: 0.62, sweep: 0.16, sag: 0.4, thick: 0.1, tint: hue(0x7d6047), mat: 'timber', scale: 0.5 }, false)
  beam(b.lacquer, f(-0.8, 2.64, -0.5), f(0.8, 2.64, -0.5), 0.14, 0.12, red)
  yield
  for (const i of [-1.15, 1.15]) fox(b, f(i, 0.62, 0.25), turn, 0.5, fine)
  // Offering gates, from as long as a hand to waist high.
  const count = fine ? 54 : 16
  for (let i = 0; i < count; i++) {
    const r = (n) => rnd(i, n, 66)
    const h = 0.2 + 0.62 * r(1) ** 2.2
    const row = i % 3
    const at = row < 2 ? f((r(2) - 0.5) * 3.1, 0.62, 0.5 - 0.25 * row + 0.1 * r(3)) : f((r(2) - 0.5) * 4.6, -0.02, 1 + 1.1 * r(3))
    if (row === 2) at[1] = beside(s, k, n - 1.2)[1] - 0.05
    gatelet(b, at, turn + (r(4) - 0.5) * 0.5, h, lerp(red, hue(0xb5502f), r(5)), fine)
    if (i % 12 === 11) yield
  }
  // Candles on an iron stand.
  for (let i = 0; i < (fine ? 22 : 6); i++) {
    const at = f(-0.7 + 1.4 * ((i % 11) / 10), 0.86 + 0.13 * ((i / 11) | 0), 0.72 - 0.14 * ((i / 11) | 0))
    const h = 0.05 + 0.05 * rnd(i, 7, 67)
    if (fine) b.solid.tube([at, up(at, h)], 0.011, [0.8, 0.72, 0.6], 4)
    b.glow.ball(at[0], at[1] + h + 0.022, at[2], 0.011, 0.024, 0.011, 0xffc56a)
  }
  if (fine) for (const v of [0.85, 0.98]) beam(b.solid, f(-0.78, v, 0.72 - (v - 0.85)), f(0.78, v, 0.72 - (v - 0.85)), 0.05, 0.02, dark)
  yield
}

// Where the slope is steep a brook does not rest in pools. It tumbles down a bed of wet rock
// that hugs the ground: short ledges where it slides along dark and smooth, lips where it
// breaks, and boulders on both sides that hide where the water ends.
function* cascade(b, near, ground, from, to, end, fine) {
  const r = (i, n) => rnd(i * 5 + n, near, 63)
  const way = (x) => 0.55 * Math.sin(x * 0.52 + near) + 0.22 * Math.sin(x * 1.4)
  // Share of a ledge, how far it stands out of the slope there, how white the water is.
  const shape = fine ? [[0, 0, 1], [0.24, 0.42, 0.62], [0.6, 0.9, 0.12], [0.74, 0.96, 0.34], [0.88, 0.55, 0.86]] : [[0, 0, 1], [0.74, 0.9, 0.35]]
  const rows = []
  let high = Infinity,
    along = 0
  const push = (row) => {
    const last = rows.at(-1)
    if (last) along += Math.hypot(row.x - last.x, row.y - last.y)
    rows.push({ ...row, along })
    high = row.y
  }
  let count = 0
  for (let x = from; x < to - 0.1; count++) {
    let long = 0.8 + 0.8 * r(count, 1)
    if (x + long > to - 0.5) long = to - x
    const lift = long * (0.3 + 0.24 * r(count, 2))
    const wide = [count, count + 1].map((i) => 0.62 + 0.56 * r(i, 3))
    for (const [t, h, white] of shape) {
      const q = x + long * t
      push({ x: q, y: Math.min(high - 0.03, ground(q, way(q))[1] + 0.1 + h * lift), white, i: count, t, wide: wide[0] + (wide[1] - wide[0]) * t })
    }
    x += long
  }
  push({ x: to, y: end + 0.01, white: 1, i: count, t: 0, wide: 1.15 })
  const at = (row, d, h = 0) => {
    const p = ground(row.x, way(row.x) + d)
    p[1] = row.y + h
    return p
  }
  // The bed is wider than the water and dives into the ground on both sides.
  const bump = (m, j) => 0.16 * (rnd(m * 7 + j, near, 64) - 0.4)
  b.stone.sheet(
    rows.map((row, m) =>
      [-1, -0.62, -0.3, 0.3, 0.62, 1].map((e, j) => {
        const d = Math.sign(e) * (Math.abs(e) < 0.4 ? row.wide * 0.4 : row.wide + (Math.abs(e) < 0.9 ? 0.22 : 0.95) + bump(m, j + 9))
        const p = at(row, d, Math.abs(e) < 0.4 ? -0.05 : -0.04 + bump(m, j))
        if (Math.abs(e) === 1) p[1] = Math.min(p[1], ground(row.x, way(row.x) + d)[1]) - 0.35
        return p
      }),
    ),
    (m, j) => [hue(0x77735f, (0.4 + 0.26 * rnd(m * 3 + j, near, 60)) * (j % 5 ? 1 : 0.7)), 0, 0],
  )
  yield
  // One sheet of water from top to bottom, torn at its sides and open here and there.
  const us = fine ? [-1, -0.7, -0.25, 0.25, 0.7, 1] : [-1, 0, 1]
  b.falls.sheet(
    rows.map((row, m) => us.map((u, j) => at(row, u * row.wide * (1 + 0.3 * (rnd(m * 3 + j, near, 61) - 0.5)), 0.05 - 0.07 * u * u))),
    (m, j) => {
      const { white, along, wide, i, t } = rows[m]
      const open = Math.abs(us[j]) === 1 || !m ? 0 : j === 1 + ((r(i, 5) * 6) | 0) && t > 0.1 ? 0.2 : 0.66 + 0.34 * rnd(m * 5 + j, near, 62)
      return [[0.6 + 0.2 * white, white, open], us[j] * wide, along]
    },
  )
  yield
  for (let i = 0; i < count; i++) {
    const row = rows[i * shape.length + (fine ? (r(i, 4) * 4) | 0 : 1)]
    for (const e of [-1, 1]) {
      const q = (n) => rnd(i * 11 + e * 3 + n, near, 59)
      const size = 0.24 + 0.5 * q(1) ** 1.6
      const p = at(row, e * (row.wide + 0.12 + size * (0.45 + 0.5 * q(2))), -0.08)
      b.stone.rock(p[0], Math.min(p[1], ground(row.x, way(row.x) + e * (row.wide + size))[1] + 0.3) + size * 0.1, p[2], [size, size * (0.62 + 0.3 * q(3)), size * (0.8 + 0.5 * q(4))], q(5) * 6, i * 3 + e + 4, hue(0x8f8d7c, 0.42 + 0.36 * q(6)), fine && size > 0.42)
    }
    // Now and then a stone stands in the way and parts the water.
    if (!fine || r(i, 6) > 0.5) continue
    const lip = rows[i * shape.length + 3]
    const size = 0.15 + 0.17 * r(i, 7)
    const p = at(lip, lip.wide * 1.1 * (r(i, 8) - 0.5))
    b.stone.rock(p[0], p[1] + size * 0.1, p[2], [size * 1.2, size * 0.9, size], r(i, 9) * 6, i + 5, hue(0x8f8d7c, 0.36 + 0.24 * r(i, 10)), false)
  }
  yield
}

// Water runs over the stones of its bed and crosses under a jump or a bridge. The
// banks cut the sheet, so its edge follows every bump of the ground.
export function* stream(b, near, top, to, fine = true, steep = 0) {
  const valley = gullies.find(({ mid }) => Math.abs(mid - near) < 14)
  const { half, deep } = valley
  const from = top + steep
  const count = fine ? Math.round((to - from) / 1.7) : steep ? 6 : 9
  const ground = (x, d = 0) => {
    const s = bent(valley, x) + d
    const k = x < 0 ? -1 : 1
    const { w } = route(s)
    const n = Math.abs(x) - w
    const p = n > 0 ? beside(s, k, n) : point(s, x)
    if (n <= 0) p[1] = bed(s)
    return p
  }
  // Pool after pool, each held by a row of stones: level water, then a small fall down
  // to the next one. `u` runs from bank to bank, -1 to 1.
  const reach = half + 0.5
  const at = (x, u, y) => {
    const p = ground(x + 0.34 * Math.sin(u * 2.6 + x * 1.7) + 0.15 * Math.sin(u * 7.3 + x * 3.1), u * reach)
    p[1] = y
    return p
  }
  const us = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1]
  const line = (x, y) => us.map((u) => at(x, u, y))
  const mark = (n) => from + ((to - from) * (n + (n > 0 && n < count ? 0.8 * (rnd(n, near, 65) - 0.5) : 0))) / count
  let above = Infinity,
    splash = steep ? 1 : 0
  if (steep) yield* cascade(b, near, ground, top, from + 0.6, (ground(from)[1] + ground(mark(1))[1]) / 2 + deep * 0.46, fine)
  for (let i = 0; i < count; i++) {
    const r = (n) => rnd(i * 3 + n, near, 68)
    const x0 = mark(i),
      x1 = mark(i + 1)
    const y = Math.min((ground(x0)[1] + ground(x1)[1]) / 2 + deep * 0.46, above - 0.015)
    const next = i < count - 1 ? Math.min((ground(x1)[1] + ground(x1 + x1 - x0)[1]) / 2 + deep * 0.46, y - 0.015) : y
    above = y
    // Red says how much foam lies there, blue where the bank is.
    b.water.sheet(
      [0, 0.2, 0.55, 1].map((t) => line(x0 + (x1 - x0) * t, y)),
      (m, j) => [[Math.min(1, [1, 0.72, 0.3, 0.1][m] * splash + 0.24 * r(j + m) ** 2), 1, Math.abs(us[j]) === 1 ? 1 : 0], 0, 0],
    )
    const drop = y - next
    splash = smooth(0.06, 0.3, drop)
    if (drop < 0.09) continue
    // Wet dark stones, and over them the water in two or three tongues with gaps between.
    const steps = [
      [x1 - 0.1, y + 0.012],
      [x1 + 0.07, y - drop * 0.14],
      [x1 + 0.13 + drop * 0.12, y - drop * 0.55],
      [x1 + 0.18 + drop * 0.3, next - 0.05],
    ]
    b.stone.sheet(steps.map(([x, h]) => line(x - 0.07, h - 0.04)), (m) => [hue(0x77735f, 0.62 + 0.1 * m), 0, 0])
    const gaps = []
    for (let u = -0.96, j = 0; u < 0.86; j++) {
      const end = fine ? Math.min(0.96, u + 0.4 + 0.62 * r(j * 2 + 11)) : 0.96
      const across = [0, 0.16, 0.5, 0.84, 1]
      b.falls.sheet(
        steps.map(([x, h], m) => across.map((v) => at(x, (u + (end - u) * v) * (1 + 0.03 * m), h))),
        (m, j) => [[0.98, (m / 3) ** 0.7, across[j] > 0 && across[j] < 1 ? 1 : 0], (u + (end - u) * across[j]) * reach, i * 1.7 + (m * (drop + 0.3)) / 3],
      )
      const gap = 0.05 + 0.12 * r(j * 2 + 12)
      gaps.push([end + gap / 2, gap])
      u = end + gap
    }
    // A stone sits in every gap and parts the water.
    if (fine)
      for (const [j, [u, gap]] of gaps.entries()) {
        const size = 0.1 + gap * reach * (0.62 + 0.3 * r(j + 31))
        const p = at(x1 + 0.02, Math.min(1, u), y)
        b.stone.rock(p[0], y - size * 0.3, p[2], [size * 1.25, size * 0.9, size], rnd(i, j, 66) * 6, i * 5 + j, hue(0x8f8d7c, 0.5 + 0.34 * rnd(j, i, 66)), size > 0.3)
      }
  }
  yield
  // Worn stones in the water and along both banks.
  const stones = fine ? Math.round((to - from) * 2.4) : Math.round((to - from) * 0.4)
  for (let i = 0; i < stones; i++) {
    const r = (n) => rnd(i * 13 + n * 5, near + n * 3, 69)
    const x = from + (to - from) * ((i + r(1)) / stones)
    const inside = r(2) < 0.2
    const d = (i % 2 ? -1 : 1) * (inside ? half * 0.8 * r(4) : half + 0.1 + 0.9 * r(4))
    const size = inside ? 0.2 + 0.26 * r(5) : 0.28 + 0.62 * r(5) ** 2
    const p = ground(x, d)
    b.stone.rock(p[0], p[1] + size * 0.24, p[2], [size, size * (0.6 + 0.25 * r(6)), size * (0.8 + 0.5 * r(7))], r(8) * 6, i + 3, hue(inside ? 0x9a9788 : 0xc6c2b2, 0.7 + 0.4 * r(9)), false)
    if (i % 14 === 13) yield
  }
}
