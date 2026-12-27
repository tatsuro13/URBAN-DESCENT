import { finishLine, route } from './courses/porto.js'
import { hue, Kit, lerp, up } from './kit.js'
import { roofPaint, slope } from './oldtown-roofs.js'
import { beam, frame, front, shade } from './oldtown-shapes.js'
import { lamp, pennants } from './oldtown-start.js'
import { chimney } from './oldtown-town.js'
import { clamp, rnd } from './utils.js'

// The square where the bike rolls out. The lane ends in half a ring of boards with people
// around it. In its axis more of them stand on a stair that leads up to a tiled house, and
// other houses close the square.
const granite = hue(0xb9b0a2),
  lime = hue(0xeadfcb),
  iron = hue(0x2a2d30),
  white = hue(0xffffff),
  lit = hue(0xffc46d)
// How far behind the line the lane ends, and half its width there.
const end = 40
const { x, z, a, w: ring } = route(finishLine + end)
const level = route(finishLine + end).y
// Right of the axis, above the paving, and metres behind the line.
const axis = frame(x, level, z, a)
const at = (i, h, d) => axis(i, h, end - d)
const fall = (d) => (d < end ? route(finishLine + d).y - level : 0)

const stair = { d: 49, wide: 9, steps: 6, high: 0.5, deep: 1.1 }
const top = stair.steps * stair.high,
  landing = stair.d + stair.steps * stair.deep
// From the axis to the houses on both sides.
const across = 17

function paving(k) {
  // A hand below the lane and its kerbs, which lie on it. It ends below the houses.
  const wide = across + 6
  const rows = [0, 3, 6, 9, 12, 16, end].map((d) => [d, fall(d) - 0.07])
  rows.push([end, 0], [landing + 14, 0])
  for (let i = 1; i < rows.length; i++) {
    const [[d, h], [e, g]] = [rows[i - 1], rows[i]]
    if (d < e)
      k.cobble.face(
        at(-wide, h, d),
        at(wide, h, d),
        at(wide, g, e),
        at(-wide, g, e),
        hue(0xb5b2ad),
        -wide / 3.3,
        d / 3,
        wide / 3.3,
        e / 3,
      )
  }
  for (const s of [-1, 1]) {
    const [i, j] = [s * 11.4, s * 20].sort((p, q) => p - q)
    k.stone.face(
      at(i, -2.4, 0),
      at(j, -2.4, 0),
      at(j, fall(0) - 0.07, 0),
      at(i, fall(0) - 0.07, 0),
      granite,
      0,
      0,
      3,
      1,
    )
  }
}

// The gaps between the fourteen people of the photograph, so that nobody is cut in two.
const gaps = [0.003, 0.086, 0.157, 0.226, 0.294, 0.36, 0.431, 0.511, 0.582, 0.647, 0.709, 0.785, 0.855, 0.915, 0.998]
function people(k, from, to, seed) {
  const long = Math.hypot(to[0] - from[0], to[2] - from[2])
  const groups = []
  let reached = 0
  for (let i = 0; reached < long - 0.3; i++) {
    const n = 2 + Math.floor(rnd(seed, i, 1) * 4)
    const first = Math.floor(rnd(seed, i, 2) * (15 - n))
    const [u, v] = [gaps[first], gaps[first + n]]
    groups.push([reached, (reached += (v - u) * 6.1), u, v])
  }
  for (const [i, [b, c, u, v]] of groups.entries()) {
    const [p, q] = [b, c].map((t) => lerp(from, to, t / reached))
    const high = 1.84 + 0.26 * rnd(seed, i, 3)
    const [u0, u1] = rnd(seed, i, 4) < 0.5 ? [u, v] : [v, u]
    k.people.face(p, q, up(q, high), up(p, high), hue(rnd(seed, i, 5) < 0.5 ? 0xe8ded2 : 0xd4d4de), u0, 0, u1, 1)
  }
}

function barrier(k) {
  const n = 5
  const round = (r, i, h) => at(-r * Math.cos((i / n) * Math.PI), h, end + r * Math.sin((i / n) * Math.PI))
  for (let i = 0; i <= n; i++) {
    k.solid.tube([round(ring, i, 0), round(ring, i, 0.91)], 0.035, iron, 6)
    if (i === n) break
    const [p, q] = [round(ring, i, 0), round(ring, i + 1, 0)]
    k.solid.tube([up(p, 0.91), up(q, 0.91)], 0.035, iron, 6)
    // The middle of the dark strip on the sheet of signs, in its true proportions.
    const half = Math.hypot(q[0] - p[0], q[2] - p[2]) / 8
    k.print.face(up(p, 0.12), up(q, 0.12), up(q, 0.85), up(p, 0.85), white, 0.5 - half, 0.784, 0.5 + half, 0.966)
    for (const [row, r, h] of [
      [1, ring + 0.9, 0],
      [2, ring + 1.9, 0.3],
    ])
      people(k, round(r, i, h), round(r, i + 1, h), 10 * row + i)
  }
  // A second row beside the lane, on the kerb.
  for (const s of [-1, 1])
    for (const [d, e] of [
      [2, 14],
      [14, end],
    ])
      people(k, at(s * (ring + 2.4), fall(d) + 0.3, d), at(s * (ring + 2.4), fall(e) + 0.3, e), 50 + s * 3 + d)
}

function steps(k) {
  const { d, wide, steps, high, deep } = stair
  for (let i = 0; i < steps; i++) {
    const h = (i + 1) * high,
      middle = d + (i + 0.5) * deep
    k.stone.block(at(0, 0, middle), [wide, h, deep], a, granite, 2.4)
    people(k, at(-wide / 2, h, middle + 0.1), at(wide / 2, h, middle + 0.1), 100 + i)
  }
  k.stone.block(at(0, 0, landing + 7.2), [14.4, top, 14.4], a, granite, 2.4)
  for (const s of [-1, 1]) {
    const foot = (h) => at(s * (wide / 2 + 0.45), h, d + 0.1)
    k.stone.block(foot(0), [0.9, 1.1, 0.9], a, granite, 2.4)
    k.solid.block(foot(1.1), [1.06, 0.14, 1.06], a, lime)
    lamp(k, frame(...foot(1.24), a), [k.glow, shade(lit, 1.1)])
  }
}

// Where the painted fronts have their windows, as shares of their width and height.
const bays = [
  [0.208, 0.355, 0.667, 0.821],
  [0.192, 0.368, 0.632, 0.808],
  [0.203, 0.352, 0.653, 0.8],
  [0.203, 0.355, 0.667, 0.813],
]
const storeys = [
  [0.343, 0.467],
  [0.553, 0.683],
  [0.767, 0.893],
]
const walls = [0xe9b95a, 0xe8e4dc, 0xcf7a62, 0xf0e7d6].map((c) => hue(c))
// `at` is a frame in the middle of the foot of its front. On the side `shown` it has painted
// windows as well.
function house(k, at, turn, { w, h, index, seed, many = 1, light = 1, shown = 0 }) {
  const deep = 8,
    half = w / 2,
    ridge = h + 1.7
  const each = w / many
  const cut = clamp(1 - h / (2 * each), 0, 0.4)
  const wash = shade(white, light),
    wall = shade(walls[index], light)
  for (let n = 0; n < many; n++) {
    const from = -half + n * each
    front(k.house, index, at(from, 0, 0), at(from + each, 0, 0), at(from + each, h, 0), at(from, h, 0), wash, wash, cut)
    for (const [i, storey] of storeys.entries())
      for (const b of [0, 2]) {
        const glow = rnd(seed, n * 10 + i, b) * 2
        const [low, high] = storey.map((v) => ((v - cut) / (1 - cut)) * h)
        if (low < 0 || glow > 1) continue
        const [l, r] = [bays[index][b], bays[index][b + 1]].map((u) => from + u * each)
        for (const [c, d] of [
          [l, (l + r) / 2],
          [(l + r) / 2, r],
        ])
          for (let j = 0; j < 3; j++) {
            const [e, f] = [j, j + 1].map((n) => low + ((high - low) * n) / 3)
            const g = 0.035
            const [dim, tint] = [j, j + 1].map((n) => shade(lit, (0.3 + 0.5 * glow) * (0.45 + 0.25 * n)))
            const pane = [
              at(c + g, e + g, 0.03),
              at(d - g, e + g, 0.03),
              at(d - g, f - g, 0.03),
              at(c + g, f - g, 0.03),
            ]
            k.glow.face(...pane, tint, 0, 0, 1, 1, dim)
          }
      }
  }
  for (const [s, p, q] of [
    [1, 0, -deep],
    [-1, -deep, 0],
  ]) {
    const i = s * half
    if (s === shown) front(k.house, (index + 1) % 4, at(i, 0, p), at(i, 0, q), at(i, h, q), at(i, h, p), wash)
    else k.solid.face(at(i, 0, p), at(i, 0, q), at(i, h, q), at(i, h, p), wall)
    k.solid.face(at(i, h, p), at(i, h, q), at(i, ridge, -deep / 2), at(i, ridge, -deep / 2), wall)
  }
  k.solid.face(at(half, 0, -deep), at(-half, 0, -deep), at(-half, h, -deep), at(half, h, -deep), wall)
  beam(k.solid, at(0, h - 0.2, 0.02), [w + 0.1, 0.24, 0.7], turn, shade(lime, light))
  const paint = roofPaint(seed, 1.05)
  const corner = (i, k) => at(i * (half + 0.12), h, k)
  const peak = (i) => at(i * (half + 0.12), ridge, -deep / 2)
  slope(k.roof, corner(-1, 0.5), corner(1, 0.5), peak(1), peak(-1), paint, seed)
  slope(k.roof, corner(1, -deep - 0.4), corner(-1, -deep - 0.4), peak(-1), peak(1), paint, seed + 1)
  chimney(k, at((rnd(seed, 7) - 0.5) * w * 0.7, ridge - 0.7, -deep / 2), turn, 1.7, true)
}
// Along both sides, first on the walls that carry the town: how wide and high they are, on
// what height they stand, and which of the four fronts they show.
const sides = [
  [
    -1,
    [
      [8.2, 9.4, 7, 2],
      [7, 10.6, 4.5, 0],
      [8.8, 9.6, 2.2, 3],
      [7.2, 11.4, 0.6, 2],
      [9, 10.2, 0, 0],
    ],
  ],
  [
    1,
    [
      [8.6, 9.8, 7, 3],
      [7.2, 9.6, 4.5, 1],
      [8, 11, 2.2, 0],
      [8.4, 9.8, 0.6, 3],
      [8, 11.2, 0, 2],
    ],
  ],
]
function houses(k) {
  for (const [s, row] of sides) {
    const turn = a + (s * Math.PI) / 2
    let d = 21
    for (const [i, [w, h, base, index]] of row.entries()) {
      const place = frame(...at(s * across, base, d + w / 2), turn)
      if (base) k.stone.block(place(0, -base, -4), [w, base, 8], turn, granite, 2.6)
      house(k, place, turn, { w, h, index, seed: 40 + 10 * s + i, shown: s })
      d += w + 0.1
    }
  }
  const back = landing + 6.4
  house(k, frame(...at(0, top, back), a), a, { w: 12.6, h: 9, index: 1, seed: 71, many: 2, light: 1.3 })
  for (const [i, d, w, h, index] of [
    [-9.6, -0.2, 6.4, 10.4, 3],
    [-15.6, -0.8, 5.4, 9, 2],
    [9.8, -0.2, 6.8, 9.4, 0],
    [15.8, -0.8, 5, 10.8, 3],
  ])
    house(k, frame(...at(i, 0, back + d), a), a, { w, h, index, seed: 80 + Math.round(i), light: 1.2 })
}

function trimmings(k) {
  // Flags from house to house.
  for (const [d, h, g] of [
    [18, 10.4, 11.2],
    [31, 10.6, 9.4],
    [45.4, 9.2, 10.2],
    [55, 9, 9.8],
  ])
    pennants(k, at(-across, h, d), at(across, g, d + 2), 2.6, 46, 0.55)
  for (const [i, d, size] of [
    [-11.2, 47, 7.4],
    [10.8, 46, 6.6],
    [-13.4, 56, 8],
    [13, 55.4, 7.6],
  ])
    for (const turn of [0.3 + i, 1.8 + i]) {
      const [c, s] = [size * 0.33 * Math.cos(turn), size * 0.33 * Math.sin(turn)]
      k.tree.face(at(i - c, 0, d - s), at(i + c, 0, d + s), at(i + c, size, d + s), at(i - c, size, d - s), white)
    }
}

// Built once, while the course loads.
export function square(group, mats) {
  const names = ['cobble', 'stone', 'solid', 'house', 'roof', 'people', 'print', 'tree', 'glow']
  const k = Object.fromEntries(names.map((name) => [name, new Kit()]))
  paving(k)
  barrier(k)
  steps(k)
  houses(k)
  trimmings(k)
  for (const name of names) k[name].mesh(mats[name], group, name === 'people', name === 'cobble')
}
