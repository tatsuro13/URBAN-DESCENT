import * as T from 'three/webgpu'
import { douro } from './courses/douro.js'
import { add, hue, Kit, lerp, up } from './kit.js'
import { rnd } from './utils.js'
import { strip } from './valley-kit.js'
import { beside, edge, hills, waterLevel } from './valley-land.js'
import { clumps } from './valley-plants.js'
import { azure, bunting, cream, gold, iron, oak, rail, site, white, wine } from './valley-sights.js'

const { route, point, finishLine } = douro

// Olive trees: short split trunks under round silver crowns.
export function olive(b, foot, seed, fine) {
  const r = (n) => rnd(seed, n, 141)
  const size = 3.3 + 1.3 * r(1)
  const turn = r(2) * 6.3
  const tone = 0.78 + 0.3 * r(3)
  if (fine) {
    const grey = hue(0xe6ddcc, 0.8 + 0.3 * r(4))
    for (const k of [0, 1]) {
      const a = turn + k * 2.7
      const out = [Math.cos(a), Math.sin(a)]
      const path = [0, 0.3, 0.62, 1].map((t) => [
        foot[0] + out[0] * (0.1 + 0.62 * t * t) + 0.09 * Math.sin(t * 7 + seed),
        foot[1] - 0.2 + 1.75 * t,
        foot[2] + out[1] * (0.1 + 0.62 * t * t) + 0.09 * Math.cos(t * 6 + seed),
      ])
      b.bark.tube(path, [0.34, 0.23, 0.17, 0.1], grey, 7, 1, 0.42, 0.54)
    }
  }
  for (let i = 0; i < (fine ? 6 : 3); i++) {
    const a = turn + i * 1.05
    const w = size * (0.72 + 0.25 * r(i + 5)) * (fine ? 1 : 1.25)
    const h = w * 0.72
    const off = fine ? 0.62 * size * 0.3 : 0
    const [x, y, z] = [
      foot[0] + Math.cos(a * 2.3) * off,
      foot[1] + 1.2 + h * 0.42 + 0.35 * r(i + 11),
      foot[2] + Math.sin(a * 2.3) * off,
    ]
    const c = Math.cos(a) * w * 0.5,
      s = Math.sin(a) * w * 0.5
    const lean = (r(i + 17) - 0.5) * 0.5
    const [u0, v0, u1, v1] = clumps[(i + seed) & 3]
    const k = tone * (0.8 + 0.35 * r(i + 23))
    const low = hue(0xffffff, k * 0.6),
      high = hue(0xffffff, k)
    b.olive.face(
      [x - c + s * lean, y - h / 2, z - s - c * lean],
      [x + c + s * lean, y - h / 2, z + s - c * lean],
      [x + c - s * lean, y + h / 2, z + s + c * lean],
      [x - c - s * lean, y + h / 2, z - s + c * lean],
      high,
      u0,
      v0,
      u1,
      v1,
      low,
    )
  }
}

// A round bale at the edge, wrapped in a band of the race.
export function bale(b, s, k) {
  const r = 0.62
  const { a } = route(s)
  const c = beside(s, k, 0.64)
  const y = Math.max(c[1], route(s).y) + r - 0.06
  const along = [Math.sin(a), 0, -Math.cos(a)],
    side = [Math.cos(a), 0, Math.sin(a)]
  const ring = (d, size) =>
    Array.from({ length: 15 }, (_, i) => {
      const t = (i / 14) * Math.PI * 2
      return [
        c[0] + side[0] * d + along[0] * Math.cos(t) * r * size,
        y + Math.sin(t) * r * size,
        c[2] + side[2] * d + along[2] * Math.cos(t) * r * size,
      ]
    })
  const straw = hue(0xd8b468, 0.9 + 0.2 * rnd(s, k, 3))
  b.solid.sheet(
    [ring(-0.55, 0.96), ring(-0.4, 1), ring(0, 1.015), ring(0.4, 1), ring(0.55, 0.96)],
    (i, j) => [hue(0xd8b468, 0.72 + 0.3 * rnd(j, i, 7)), 0, 0],
    true,
  )
  b.cloth.sheet([ring(-0.12, 1.035), ring(0.12, 1.035)], () => [hue(wine), 0, 0], true)
  for (const d of [-0.55, 0.55]) {
    const rim = ring(d, 0.96)
    const hub = [c[0] + side[0] * d, y, c[2] + side[2] * d]
    for (let i = 1; i < 15; i++) b.solid.face(rim[i - 1], rim[i], hub, hub, straw)
  }
}
// Boards of the race along a square: timber posts with printed cloth.
export function barrier(b, s, t, k, fine) {
  const p = edge(s, k, 0.04),
    q = edge(t, k, 0.04)
  const flat = (s / 4) % 2 < 1
  const [v0, v1] = strip('DESCIDA  ·  DOURO')
  const u = (s % 4) / 4,
    v = u + (t - s) / 4
  const [l, r] = k < 0 ? [u, v] : [1 - u, 1 - v]
  if (flat) b.print.face(up(p, 0.2), up(q, 0.2), up(q, 0.84), up(p, 0.84), hue(0xffffff), l, v0, r, v1)
  else b.cloth.face(up(p, 0.2), up(q, 0.2), up(q, 0.84), up(p, 0.84), hue(wine))
  b.solid.tube([up(p, 0.94), up(q, 0.94)], 0.035, hue(oak), fine ? 6 : 3)
  if (fine && s % 2 === 0) b.solid.tube([up(p, -0.3), up(p, 1)], 0.045, hue(oak), 6)
}

// --------------------------------------------------------------------- quay

export function quay(b, fine) {
  // Dressed granite above the water, with a worn cap and iron bollards.
  const s = 3006
  for (const k of [-1, 1])
    for (let i = 0; i < 16; i++) {
      const at = (n, h) => {
        const p = beside(s - 0.02, k, n)
        p[1] = route(s).y + h
        return p
      }
      const n = i * 2.8 - 1.7,
        m = n + 2.8
      if (m < 0.1) continue
      b.rock.face(
        at(Math.max(0, n), -7),
        at(m, -7),
        at(m, 0.04),
        at(Math.max(0, n), 0.04),
        hue(0xe6dac6, 0.8 + 0.2 * rnd(i, k)),
        0,
        0,
        1,
        1,
        hue(0x8a8466, 0.5),
      )
      if (fine)
        b.rock.block(
          at((n + m) / 2 + 0.4, 0),
          [2.74, 0.26, 0.7],
          route(s).a,
          hue(0xeee2ce, 0.9 + 0.15 * rnd(i, k, 2)),
        )
      if (fine && i % 3 === 1) {
        const p = at(n, 0.2)
        b.solid.tube([p, up(p, 0.32), up(p, 0.42), up(p, 0.5)], [0.16, 0.13, 0.21, 0.12], hue(iron), 9)
      }
    }
  if (!fine) return
  // Casks and crates wait for the boats.
  for (const [at, k, n] of [
    [2972, 1, 2.4],
    [2973.1, 1, 2.6],
    [2972.4, 1, 3.6],
    [2988, -1, 2.2],
    [2989, -1, 2.5],
    [2996, 1, 2.6],
    [2997, 1, 3.4],
  ]) {
    const p = beside(at, k, n)
    b.timber.tube(
      [p, up(p, 0.12), up(p, 0.55), up(p, 0.98), up(p, 1.1)],
      [0.37, 0.41, 0.47, 0.41, 0.37],
      hue(0xc9a273),
      11,
      1.4,
      0.5,
    )
    b.solid.tube([up(p, 1.08), up(p, 1.09)], [0.36, 0.01], hue(0xa9804f), 11)
    for (const h of [0.14, 0.34, 0.74, 0.94])
      b.solid.tube([up(p, h), up(p, h + 0.05)], 0.475 - Math.abs(h - 0.55) * 0.1, hue(iron), 11)
  }
  for (const s of [2964, 2978, 2992]) bunting(b, edge(s, -1, 0.4, 4), edge(s, 1, 0.4, 4.1), 0.8, s)
  for (const s of [2964, 2978, 2992])
    for (const k of [-1, 1])
      b.solid.tube([edge(s, k, 0.4, -0.3), edge(s, k, 0.4, 4.3)], [0.06, 0.045], hue(oak), 6)
}

// Wine lodges stand along the quay, their gables towards the water.
export function lodges(b) {
  for (const [s, k, n, w, d, h, name] of [
    [2982, -1, 15, 11, 24, 6.2, 'VALE DO DOURO'],
    [2984, -1, 28, 10, 20, 5.4, ''],
    [2980, 1, 17, 12, 26, 6.6, 'CAIS'],
    [2983, 1, 31, 10, 20, 5.6, ''],
    [2976, -1, 41, 9, 18, 5, ''],
  ]) {
    const { a } = route(s)
    const foot = beside(s, k, n)
    foot[1] -= 0.4
    // Metres to the right of the lane, up, and back from the front at the water.
    const at = (x, y, z) => [
      foot[0] + Math.cos(a) * x - Math.sin(a) * z,
      foot[1] + y,
      foot[2] + Math.sin(a) * x + Math.cos(a) * z,
    ]
    const l = -w / 2,
      r = w / 2,
      top = h + w * 0.24
    const lime = hue(white)
    for (const z of [0, d]) {
      b.lime.face(at(l, 0, z), at(r, 0, z), at(r, h, z), at(l, h, z), lime, 0, 0, 1, 1, hue(white, 0.8))
      b.lime.face(at(l, h, z), at(r, h, z), at(0, top, z), at(0, top, z), lime)
    }
    for (const x of [l, r]) {
      b.lime.face(at(x, 0, 0), at(x, 0, d), at(x, h, d), at(x, h, 0), lime, 0, 0, 1, 1, hue(white, 0.8))
      const side = x * 1.004
      b.solid.face(at(side, 0, -0.02), at(side, 0, d), at(side, 1.1, d), at(side, 1.1, -0.02), hue(wine, 0.9))
      b.roof.face(
        at(x * 1.07, h - 0.35, -0.5),
        at(x * 1.07, h - 0.35, d + 0.5),
        at(0, top + 0.06, d + 0.5),
        at(0, top + 0.06, -0.5),
        hue(0xffffff, 0.95),
        0,
        0,
        d / 1.7,
        w / 3,
      )
      for (let z = 3; z < d - 2; z += 5.2)
        b.solid.face(
          at(side, 2.3, z),
          at(side, 2.3, z + 1.3),
          at(side, 3.9, z + 1.3),
          at(side, 3.9, z),
          hue(0x2b3a4a),
        )
    }
    for (const z of [-0.03, d + 0.03]) {
      b.solid.face(at(l, 0, z), at(r, 0, z), at(r, 1.1, z), at(l, 1.1, z), hue(wine, 0.9))
      b.rock.face(
        at(-2, 0, z * 1.6),
        at(2, 0, z * 1.6),
        at(2, 3.9, z * 1.6),
        at(-2, 3.9, z * 1.6),
        hue(0xeee2ce),
      )
      b.timber.face(
        at(-1.6, 0, z * 2.2),
        at(1.6, 0, z * 2.2),
        at(1.6, 3.5, z * 2.2),
        at(-1.6, 3.5, z * 2.2),
        hue(0x7f5a3e),
        0,
        0,
        1.3,
        1.3,
      )
    }
    if (!name) continue
    // Its name stands in tall letters over both gates.
    const [v0, v1] = strip(name)
    for (const [z, m] of [
      [-0.08, -1],
      [d + 0.08, 1],
    ])
      b.print.face(
        at(m * l * 0.86, h - 1.3, z),
        at(-m * l * 0.86, h - 1.3, z),
        at(-m * l * 0.86, h - 0.1, z),
        at(m * l * 0.86, h - 0.1, z),
        hue(0xffffff),
        0,
        v0,
        1,
        v1,
      )
  }
}

// White houses under clay roofs on the slopes across the river, small and far,
// but they tell how big the valley is.
const hamlets = [
  [-60, -3186, 16, 95, 26, true],
  [210, -3206, 8, 60, 18],
  [-430, -3130, 7, 50, 20],
  [520, -3010, 7, 55, 20],
  [-250, -3420, 5, 40, 30],
  [330, -3480, 5, 40, 30],
  [-900, -2820, 6, 60, 30],
  [1180, -2620, 6, 60, 30],
  [-820, -1700, 4, 40, 30],
  [900, -1500, 4, 40, 30],
]
export function farHouses(b) {
  for (const [i, [cx, cz, count, dx, dz, church]] of hamlets.entries())
    for (let j = 0; j < count; j++) {
      const x = cx + (rnd(i, j, 1) - 0.5) * 2 * dx,
        z = cz - rnd(i, j, 2) * 2 * dz
      const w = 8 + 7 * rnd(i, j, 3),
        d = 7 + 3 * rnd(i, j, 4),
        h = 2.4 + 2.6 * rnd(i, j, 5)
      house(b, x, z, w, d, h, rnd(i, j, 6) * 0.5 - 0.25, rnd(i, j, 7))
      if (church && j === 0) house(b, cx + 14, cz - 24, 5, 5, 17, 0, 0.9, 5)
    }
}
function house(b, x, z, w, d, h, turn, tone, spire = 2.7) {
  const y = Math.min(hills(x - w / 2, z), hills(x + w / 2, z), hills(x, z + d / 2)) - 1
  const at = site([x, y, z], turn)
  const lime = hue(tone < 0.75 ? 0xf6efe0 : 0xe8cfa4, 0.95)
  const l = -w / 2,
    r = w / 2,
    f = -d / 2,
    g = d / 2,
    top = h + spire
  h += 1.5
  for (const [p, q, u, v] of [
    [l, f, r, f],
    [r, f, r, g],
    [r, g, l, g],
    [l, g, l, f],
  ])
    b.solid.face(at(p, 0, q), at(u, 0, v), at(u, h, v), at(p, h, q), lime)
  for (const m of [f, g])
    b.solid.face(
      at(l - 0.3, h - 0.1, m * 1.14),
      at(r + 0.3, h - 0.1, m * 1.14),
      at(r + 0.3, top + 1.5, 0),
      at(l - 0.3, top + 1.5, 0),
      hue(0xc05c38, 0.85 + 0.35 * tone),
    )
  for (const m of [l, r])
    b.solid.face(at(m, h, f), at(m, h, g), at(m, top + 1.5, 0), at(m, top + 1.5, 0), lime)
  for (let i = 0; i < 3; i++) {
    const c = l + (w * (i + 0.5)) / 3
    for (const m of [f - 0.05, g + 0.05])
      b.solid.face(
        at(c - 0.5, h - 2.3, m),
        at(c + 0.5, h - 2.3, m),
        at(c + 0.5, h - 0.8, m),
        at(c - 0.5, h - 0.8, m),
        hue(0x3a4048),
      )
  }
}

// --------------------------------------------------------------------- pier

export function pier(b, s, k, fine) {
  rail(b, s, s + 1, k, fine, { every: 3, high: 0.98, post: 0x8d7a60 })
  if (s % 6 === 0) {
    // Piles reach down through the water, braced in pairs.
    const top = edge(s, k, 0.02, -0.12)
    b.solid.tube([top, [top[0], waterLevel - 2, top[2]]], [0.13, 0.15], hue(0x6b563f), fine ? 8 : 4)
    b.solid.tube(
      [
        [top[0], waterLevel + 0.5, top[2]],
        [top[0], waterLevel - 0.6, top[2]],
      ],
      0.155,
      hue(0x2e3324),
      fine ? 8 : 4,
    )
    if (k > 0) b.solid.tube([edge(s, 1, 0.1, -0.22), edge(s, -1, 0.1, -0.22)], 0.1, hue(0x5c4731), 5)
  }
  if (fine && s % 12 === 0) {
    const p = edge(s, k, 0.05)
    b.solid.tube([up(p, 0.9), up(p, 2.35)], [0.045, 0.035], hue(0x5c4731), 6)
    b.solid.block(up(p, 2.35), [0.2, 0.05, 0.2], route(s).a, hue(iron))
    b.glow.block(up(p, 2.4), [0.15, 0.24, 0.15], route(s).a, hue(0xffcf85))
    b.solid.block(up(p, 2.64), [0.24, 0.08, 0.24], route(s).a, hue(iron))
  }
}

// A rabelo, the flat-bottomed boat that once took the wine to the coast. Built
// around the origin with its bow towards -z. The stern is lower, because the
// steering oar goes over it.
const hull = (t) => ({
  z: 9.6 - 19.2 * t,
  beam: 2.2 * Math.max(0, Math.sin(Math.PI * (0.05 + 0.9 * t))) ** 0.5,
  low: -0.55 + 1.5 * Math.abs(2 * t - 1) ** 3.4,
  high: 0.62 + (t < 0.5 ? 1.15 : 1.7) * Math.abs(2 * t - 1) ** 3,
})
const deck = (z) => Math.max(0.16, hull((9.6 - z) / 19.2).low + 0.42)
function rabelo({ sailing, guests } = {}) {
  const wood = new Kit(),
    plain = new Kit(),
    cloth = new Kit(),
    print = new Kit()
  const n = 18
  // The two ribs at either end run together and close the hull.
  const ribs = [-1, -0.5, ...Array(n + 1).keys(), 18.5, 19]
  for (const k of [-1, 1]) {
    const rows = ribs.map((i) => {
      const h = hull(i / n)
      return [
        [0, 0],
        [0.62, 0.02],
        [0.88, 0.5],
        [1, 1],
      ].map(([u, v]) => [k * h.beam * u, h.low + (h.high - h.low) * v, h.z])
    })
    wood.sheet(rows, (i, j) => [hue(0x8f867e, [0.3, 0.42, 0.6, 0.8][j]), ribs[i] * 0.42, j * 0.16], k > 0)
    const inside = rows.map((row) => [
      row[3],
      [row[3][0] * 0.95, row[3][1] - 0.02, row[3][2]],
      [row[2][0] * 0.95, Math.max(0.12, row[1][1] + 0.3), row[2][2]],
    ])
    wood.sheet(inside, (i, j) => [hue(0xffffff, [0.9, 0.85, 0.45][j]), ribs[i] * 0.42, 0.5 + j * 0.1], k < 0)
    // A painted line under the rail.
    const line = rows.map((row) => [0.62, 0.8].map((u) => add(lerp(row[2], row[3], u), [k * 0.035, 0, 0])))
    plain.sheet(line, () => [hue(cream), 0, 0], k > 0)
  }
  wood.sheet(
    Array.from({ length: n - 1 }, (_, i) => {
      const h = hull((i + 1) / n)
      return [-1, 1].map((k) => [k * h.beam * 0.85, deck(h.z), h.z])
    }),
    (i, j) => [hue(0xffffff, 0.75), i * 0.42, j * 1.2],
    true,
  )
  // The posts at stern and bow, where the two sides meet.
  for (const [i, top, lean] of [
    [-1, 0, 0.06],
    [19, 0.16, -0.06],
  ]) {
    const { z, low, high } = hull(i / n)
    plain.tube(
      [
        [0, low - 0.04, z - lean / 3],
        [0, high + top, z + lean],
      ],
      [0.07, 0.06],
      hue(0x4d3a2a),
      8,
    )
  }
  // Casks amidships in two rows.
  for (const x of guests ? [] : [-0.72, 0.72])
    for (let i = 0; i < 6; i++) {
      const z = 3.4 - i * 1.25
      wood.tube(
        [
          [x - 0.56, 0.6, z],
          [x - 0.3, 0.6, z],
          [x, 0.6, z],
          [x + 0.3, 0.6, z],
          [x + 0.56, 0.6, z],
        ],
        [0.38, 0.44, 0.47, 0.44, 0.38],
        hue(0xf2d2a4, 0.9),
        10,
        1.3,
        0.5,
      )
      for (const e of [-0.4, 0.4])
        plain.tube(
          [
            [x + e - 0.03, 0.6, z],
            [x + e + 0.03, 0.6, z],
          ],
          0.462,
          hue(iron),
          10,
        )
      for (const e of [-0.56, 0.56])
        plain.tube(
          [
            [x + e, 0.6, z],
            [x + e * 1.02, 0.6, z],
          ],
          [0.37, 0.01],
          hue(0xb58a58),
          10,
        )
    }
  // The high stand of the helmsman and the long steering oar.
  const y = 3.1
  for (const x of [-1, 1])
    for (const z of [5.4, 7.4])
      plain.tube(
        [
          [x * 1.1, 0.4, z],
          [x * 0.95, y, z],
        ],
        0.07,
        hue(0x7a5b3c),
        6,
      )
  wood.block([0, y, 6.4], [2.3, 0.1, 2.5], 0, hue(0xffffff, 0.9), 2.6)
  for (const x of [-1, 1])
    plain.tube(
      [
        [x * 1.05, y + 0.85, 5.2],
        [x * 1.05, y + 0.85, 7.6],
      ],
      0.035,
      hue(0x7a5b3c),
      5,
    )
  // The oar lies between two pegs on the post at the stern.
  const { z, high } = hull(-1 / n)
  wood.block([0, high - 0.04, z], [0.5, 0.1, 0.16], 0, hue(0x8f867e, 0.7), 2.6)
  for (const x of [-0.17, 0.17]) plain.tube([[x, high, z], [x, high + 0.36, z]], 0.035, hue(0x4d3a2a), 6)
  const hands = [0, y + 0.95, 5.2],
    rest = [0, high + 0.15, z],
    blade = lerp(hands, rest, 2.2)
  plain.tube([hands, rest, blade], [0.06, 0.09, 0.1], hue(0x8a6a48), 6)
  wood.block([0, -0.5, blade[2] + 0.2], [0.08, 1, 2.6], 0, hue(0xffffff, 0.6), 2.6)
  // With guests on board the mast stays ashore: it would stand in front of the valley.
  if (guests) return { wood, plain, cloth, print }
  // Mast, yard and square sail.
  const mast = 10.2,
    foot = -0.8
  plain.tube(
    [
      [0, 0, foot],
      [0, mast, foot],
    ],
    [0.13, 0.07],
    hue(0x93704a),
    8,
  )
  plain.tube(
    [
      [-2.7, mast - 0.9, foot - 0.18],
      [2.7, mast - 0.9, foot - 0.18],
    ],
    0.065,
    hue(0x93704a),
    6,
  )
  for (const [x, z] of [
    [-1.9, 4.4],
    [1.9, 4.4],
    [-1.4, -6.8],
    [1.4, -6.8],
  ])
    plain.tube(
      [
        [0, mast - 0.4, foot],
        [x, Math.min(0.9, hull((9.6 - z) / 19.2).high), z],
      ],
      0.012,
      hue(0x4a4036),
      3,
    )
  if (sailing) {
    const w = 2.55,
      top = mast - 1,
      low = 2.9
    const rows = Array.from({ length: 9 }, (_, i) =>
      Array.from({ length: 9 }, (_, j) => {
        const u = j / 8,
          v = i / 8
        const belly = Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.15 + 0.8 * v)) * 0.75
        return [
          (-w + 2 * w * u) * (1 - 0.06 * Math.sin(Math.PI * v)),
          top + (low - top) * v,
          foot - 0.25 - belly,
        ]
      }),
    )
    cloth.sheet(rows, (_, j) => [
      hue(j % 8 === 0 ? 0xd9c7a0 : 0xf3e7cd, 0.92 + 0.08 * Math.cos(j * 2.6)),
      0,
      0,
    ])
    const [v0, v1] = strip('CAIS')
    for (let j = 1; j < 7; j++)
      for (const [side, lift] of [
        [1, 0.02],
        [-1, -0.02],
      ]) {
        const a = rows[3][j],
          c = rows[3][j + 1],
          d = rows[5][j + 1],
          e = rows[5][j]
        const put = (p) => [p[0], p[1], p[2] + lift]
        const s = (i) => (side > 0 ? (i - 1) / 6 : 1 - (i - 1) / 6)
        print.face(put(e), put(d), put(c), put(a), hue(0xffffff), s(j), v0, s(j + 1), v1)
      }
  } else {
    // Rolled up along the yard.
    cloth.tube(
      [-2.4, -1.2, 0, 1.2, 2.4].map((x) => [x, mast - 1.08 - 0.05 * Math.cos(x), foot - 0.2]),
      [0.1, 0.19, 0.16, 0.2, 0.1],
      hue(0xeadcbc),
      8,
    )
  }
  return { wood, plain, cloth, print }
}
// The picture of the crowd can be cut in one place without cutting anybody: between the man
// with both fists up and the woman next to him, from their hands down to their shoes.
const gap = [0.469, 0.469, 0.436, 0.432, 0.432, 0.43, 0.43, 0.43, 0.43]
// Where the guests stand: metres from the middle of the boat to the stern and to the pier.
// The last ones have climbed the stand.
const rows = [
  [-6.3, 0.1],
  [-4.7, 0],
  [-3.1, 0.35],
  [-1.5, -0.2],
  [0.2, 0.3],
  [1.9, -0.1],
  [3.6, 0.2],
  [6.4, 0, 3.15],
]
// Six or eight of them in a row. The rider comes from the bow and the pier lies on side k,
// so that is where they look.
function aboard(k) {
  const b = new Kit()
  for (const [i, [z, x, y = deck(z)]] of rows.entries()) {
    const eight = i < 7 && i % 2 === (k < 0 ? 1 : 0)
    const cut = gap.map((u) => (eight ? [u, 0.998] : [0.002, u]))
    const turn = 0.7 + 0.24 * (rnd(i, k, 4) - 0.5)
    const flip = i % 4 < 2 ? 1 : -1
    const tint = hue(0xf0e4d6, 0.88 + 0.1 * rnd(i, k, 5))
    const at = (u, v) => {
      const d = 6.1 * flip * (u - (eight ? 0.714 : 0.216))
      return [k * (x + Math.cos(turn) * d), y + 1.95 * v, z + Math.sin(turn) * d]
    }
    b.sheet(
      cut.map((ends, j) => ends.map((u) => at(u, 1 - j / 8))),
      (j, n) => [tint, cut[j][n], 1 - j / 8],
    )
  }
  return b
}
const berths = [
  [3030, 1, 'sail', 0],
  [3052, -1, 'wine', 0],
  [3076, 1, 'wine', Math.PI],
  [3098, -1, 'sail', 0],
  [3124, 1, 'sail', 0],
  [3146, -1, 'wine', Math.PI],
  [3170, 1, 'wine', 0],
  // The two behind the line have brought the people in front of whom the ride ends. They lie
  // close to the pier, and a little askew, so that one sees more than the first row.
  [3236, -1, 'left', Math.PI - 0.1, 3.1],
  [3238.5, 1, 'right', Math.PI + 0.1, 3.1],
]
export function boats(mats, stage) {
  const kinds = {
    wine: rabelo(),
    sail: rabelo({ sailing: true }),
    left: { ...rabelo({ guests: true }), people: aboard(-1) },
    right: { ...rabelo({ guests: true }), people: aboard(1) },
  }
  const forms = Object.fromEntries(
    Object.entries(kinds).map(([kind, { wood, plain, ...parts }]) => [
      kind,
      Object.entries({ timber: wood, solid: plain, ...parts })
        .filter(([, kit]) => kit.index.length)
        .map(([name, kit]) => [name, kit.geometry()]),
    ]),
  )
  const fleet = berths.map(([s, k, kind, turn, out = 4.5], i) => {
    const group = new T.Group()
    for (const [name, form] of forms[kind]) {
      const mesh = new T.Mesh(form, mats[name])
      mesh.castShadow = true
      mesh.receiveShadow = name !== 'people'
      group.add(mesh)
    }
    const p = edge(s, k, out)
    group.position.set(p[0], waterLevel, p[2])
    group.rotation.set(0, turn - route(s).a + (rnd(i, 3) - 0.5) * 0.06, 0)
    stage.add(group)
    return { group, i }
  })
  return (clock) => {
    for (const { group, i } of fleet) {
      group.position.y = waterLevel + 0.05 * Math.sin(clock * 0.9 + i * 1.7)
      group.rotation.z = 0.016 * Math.sin(clock * 0.7 + i * 2.3)
    }
  }
}

// The course ends under the sail of a boat, spread between two masts.
export function finish(b, fine) {
  const s = finishLine
  const { w, a } = route(s)
  const reach = w + 0.5
  const high = 7.6
  for (const k of [-1, 1]) {
    const foot = point(s, k * reach)
    b.solid.tube([up(foot, -3), up(foot, 4), up(foot, high + 0.6)], [0.17, 0.14, 0.08], hue(0x93704a), 10)
    for (let i = 0; i < 4; i++)
      b.solid.tube([up(foot, 0.1 + i * 0.4), up(foot, 0.5 + i * 0.4)], 0.18, hue(i % 2 ? cream : wine), 10)
    const top = up(foot, high + 0.6)
    const tip = add(top, [Math.cos(a) * k * 1.6, -0.3, Math.sin(a) * k * 1.6])
    b.cloth.face(up(top, -0.7), up(tip, -0.05), up(tip, 0.05), top, hue(gold))
    b.solid.tube([up(foot, high - 0.4), point(s + 5, k * (w + 0.1), 0.1)], 0.014, hue(0x4a4036), 3)
  }
  const wide = reach + 0.9
  b.solid.tube([point(s, -wide, high), point(s, wide, high)], 0.075, hue(0x93704a), 8)
  // The sail bellies away from the rider; its foot hangs well above the bars.
  const cols = 10,
    rows = 8
  const at = (i, j, lift = 0) => {
    const u = j / cols,
      v = i / rows
    const belly = Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.1 + 0.85 * v)) * 0.55 + lift
    const p = point(
      s,
      (-wide + 0.1 + 2 * (wide - 0.1) * u) * (1 - 0.05 * Math.sin(Math.PI * v)),
      high - 0.05 - (high - 3.35) * v,
    )
    return [p[0] + Math.sin(a) * belly, p[1], p[2] - Math.cos(a) * belly]
  }
  b.print.sheet(
    Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols + 1 }, (_, j) => at(i, j))),
    (i, j) => [
      hue(0xffffff, 0.94 + 0.06 * Math.cos(j * 2.4)),
      0.004 + (0.992 * j) / cols,
      0.496 - (0.49 * i) / rows,
    ],
  )
  // Two rows of chequers across the deck.
  const n = 14
  for (let i = 0; i < n; i++)
    for (let m = 0; m < 3; m++) {
      const cell = (x, z) => point(s + 0.24 * z, w * ((2 * x) / n - 1), 0.02)
      b.solid.face(
        cell(i, m),
        cell(i + 1, m),
        cell(i + 1, m + 1),
        cell(i, m + 1),
        hue((i + m) % 2 ? cream : 0x1b1a1a),
      )
    }
  if (!fine) return
  // Pennants along the pier, on thin poles over the posts and the lamps. The bike rolls below
  // them and stops 20 to 27 m behind the line. None hang there, where only their tips would
  // show at the top of the picture. The last ones hang between the two flags.
  for (const i of [0, 1, 2, 5]) {
    const last = i === 5
    const ends = [-1, 1].map((k) => point(last ? s + 40 : s + 4 + i * 6, k * (w + 0.05), last ? 3.5 : 2.9))
    bunting(b, ...ends, 0.35, i)
    if (!last) for (const p of ends) b.solid.tube([up(p, i % 2 ? -1.95 : -0.22), up(p, 0.05)], 0.016, hue(0x5c4731), 5)
  }
}

// The far end of the pier: a railing across, flags and a lifebuoy.
export function pierHead(b) {
  const s = finishLine + 40
  const { w, a } = route(s)
  const l = point(s, -w - 0.05),
    r = point(s, w + 0.05)
  for (const h of [0.55, 0.96]) b.solid.tube([up(l, h), up(r, h)], 0.03, hue(oak), 6)
  for (const u of [0, 0.33, 0.67, 1])
    b.solid.tube([up(lerp(l, r, u), -0.4), up(lerp(l, r, u), 1.02)], 0.05, hue(0x8d7a60), 6)
  b.timber.face(up(l, -0.35), up(r, -0.35), up(r, 0.02), up(l, 0.02), hue(0xc9b79d), 0, 0, 1.2, 0.14)
  for (const [p, c] of [
    [l, wine],
    [r, azure],
  ]) {
    b.solid.tube([up(p, 0), up(p, 5.2)], [0.05, 0.03], hue(0xe9e2d2), 6)
    const out = (u, h) => {
      const d = 0.02 + 1.48 * u,
        wave = 0.13 * u * Math.sin(7.5 * u)
      const [x, z] = [Math.cos(a) * d - Math.sin(a) * wave, Math.sin(a) * d + Math.cos(a) * wave]
      return [p[0] + x, p[1] + h - 0.12 * u * u, p[2] + z]
    }
    const strip = Array.from({ length: 9 }, (_, i) => i / 8)
    b.cloth.sheet([5.1, 4.1].map((h) => strip.map((u) => out(u, h))), () => [hue(c), 0, 0])
  }
  const hub = up(lerp(l, r, 0.5), 0.62)
  const ring = Array.from({ length: 17 }, (_, i) => {
    const t = (i / 16) * Math.PI * 2
    return [
      hub[0] + Math.cos(a) * Math.cos(t) * 0.3 + Math.sin(a) * -0.05,
      hub[1] + Math.sin(t) * 0.3,
      hub[2] + Math.sin(a) * Math.cos(t) * 0.3 + Math.cos(a) * 0.05,
    ]
  })
  b.solid.tube(
    ring,
    0.07,
    ring.map((_, i) => hue(i % 4 < 1 ? 0xf6f0e2 : 0xd8432a)),
    7,
  )
}
