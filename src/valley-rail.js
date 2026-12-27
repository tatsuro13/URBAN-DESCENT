import * as T from 'three/webgpu'
import { douro } from './courses/douro.js'
import { hue, Kit, up } from './kit.js'
import { rnd } from './utils.js'
import { cypress } from './valley-farm.js'
import { beside, middle, railLevel, railLine } from './valley-land.js'
import { clumps } from './valley-plants.js'
import { azure, cream, gold, iron, white, wine } from './valley-sights.js'

const { route, jumps } = douro

// Rails, sleepers and the little station, built once for the whole line.
export function railway(b, fine) {
  const y = railLevel
  const at = (x, off, h) => {
    const slope = (railLine(x + 1) - railLine(x - 1)) / 2
    const l = Math.hypot(1, slope)
    return [x + (off * slope) / l, y + h, railLine(x) - off / l]
  }
  const span = 420
  for (let x = -span; x < span; x += 12) {
    b.rock.face(
      at(x, -2.7, 0.03),
      at(x + 12, -2.7, 0.03),
      at(x + 12, -1.5, 0.3),
      at(x, -1.5, 0.3),
      hue(0xc9b9a4, 0.72),
    )
    b.rock.face(
      at(x, 2.7, 0.03),
      at(x + 12, 2.7, 0.03),
      at(x + 12, 1.5, 0.3),
      at(x, 1.5, 0.3),
      hue(0xc9b9a4, 0.72),
    )
    b.rock.face(
      at(x, -1.5, 0.3),
      at(x + 12, -1.5, 0.3),
      at(x + 12, 1.5, 0.3),
      at(x, 1.5, 0.3),
      hue(0xc9b9a4, 0.8),
    )
    for (const k of [-1, 1]) {
      const r = k * 0.78
      b.solid.face(
        at(x, r - 0.04, 0.5),
        at(x + 12, r - 0.04, 0.5),
        at(x + 12, r + 0.04, 0.5),
        at(x, r + 0.04, 0.5),
        hue(0xb9b4ad),
      )
      for (const e of [-0.04, 0.04])
        b.solid.face(
          at(x, r + e, 0.36),
          at(x + 12, r + e, 0.36),
          at(x + 12, r + e, 0.5),
          at(x, r + e, 0.5),
          hue(0x5c4032),
        )
    }
  }
  if (fine)
    for (let x = middle.x - 84; x < middle.x + 84; x += 0.72) {
      const c = at(x, 0, 0.27)
      b.timber.block(c, [0.25, 0.1, 2.3], middle.a, hue(0x8d7660, 0.75 + 0.3 * rnd(Math.round(x * 9))), 2.6)
    }
  station(b, at, fine)
  siding(b, at, fine)
  yard(b, at, fine)
}

// Between the tracks and the wall of the olive grove the harvest waits for its
// train. This is what the rider sees between the gloves while coming down.
function yard(b, at, fine) {
  const x = middle.x
  const heading = middle.a
  const drum = (c, off, rings, tint, kit = b.solid, sides = fine ? 18 : 9) =>
    kit.sheet(
      rings.map(([r, h]) =>
        Array.from({ length: sides + 1 }, (_, i) => {
          const a = (i / sides) * 6.2832
          return at(c + Math.sin(a) * r, off + Math.cos(a) * r, h)
        }),
      ),
      (i, j) => [
        hue(tint, 0.92 + 0.08 * Math.sin(j * 2.1)),
        (j / sides) * rings[0][0] * 2.4,
        rings[i][1] / 2.6,
      ],
    )
  // Casks in a pyramid, their heads towards the grove and the rider.
  for (const [c, off, wide] of [
    [x - 9.6, 12.4, 5],
    [x + 9.4, 12.6, 4],
  ])
    for (let row = 0; row < wide - 1; row++)
      for (let i = 0; i < wide - row; i++) {
        const u = c + (i - (wide - row - 1) / 2) * 1.06,
          h = 0.52 + row * 0.92
        const tone = 0.8 + 0.3 * rnd(i, row, wide)
        b.timber.tube(
          [-0.66, -0.4, 0, 0.4, 0.66].map((d) => at(u, off + d, h)),
          [0.41, 0.48, 0.52, 0.48, 0.41],
          hue(0xe6c495, tone),
          fine ? 12 : 7,
          1.4,
          0.8,
        )
        for (const d of [-0.67, 0.67])
          b.timber.tube(
            [at(u, off + d, h), at(u, off + d * 1.01, h)],
            [0.41, 0.01],
            hue(0xd9b98c, tone),
            fine ? 12 : 7,
            0.4,
            0.4,
          )
        if (fine)
          for (const d of [-0.52, -0.24, 0.24, 0.52])
            b.solid.tube(
              [at(u, off + d - 0.03, h), at(u, off + d + 0.03, h)],
              0.535 - Math.abs(d) * 0.13,
              hue(iron),
              12,
            )
      }
  // A pile of new sleepers and crates of grapes.
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 5; i++)
      b.timber.block(
        at(x - 17.4 + (row % 2 ? 0 : (i - 2) * 0.46), 12.2 + (row % 2 ? (i - 2) * 0.46 : 0), row * 0.17),
        row % 2 ? [2.5, 0.16, 0.3] : [0.3, 0.16, 2.5],
        heading,
        hue(0x8d7660, 0.7 + 0.35 * rnd(row, i, 5)),
        2.6,
      )
  for (let i = 0; i < 11; i++) {
    const p = at(x + 14.4 + (i % 4) * 0.95 + 0.1 * rnd(i, 3), 11.6 + (i % 3) * 0.75, i > 7 ? 0.42 : 0)
    b.solid.block(
      p,
      [0.82, 0.4, 0.6],
      heading + (rnd(i, 4) - 0.5) * 0.2,
      hue(0xb5742f, 0.85 + 0.25 * rnd(i, 6)),
    )
    b.solid.rock(p[0], p[1] + 0.38, p[2], [0.33, 0.12, 0.24], i, 2, hue(0x4a2350, 0.9), false)
  }
  // The old water tower of the steam days.
  const c = x - 27,
    off = 8.6
  drum(
    c,
    off,
    [
      [1.75, -0.5],
      [1.62, 3.9],
    ],
    0xffffff,
    b.schist,
  )
  drum(
    c,
    off,
    [
      [1.86, 3.8],
      [1.86, 4.15],
      [2.15, 4.15],
      [2.15, 4.4],
    ],
    0xe9e0d0,
    b.rock,
  )
  drum(
    c,
    off,
    [
      [2.05, 4.4],
      [2.05, 4.95],
    ],
    wine,
  )
  drum(
    c,
    off,
    [
      [2.05, 4.95],
      [2.05, 5.75],
    ],
    cream,
  )
  drum(
    c,
    off,
    [
      [2.05, 5.75],
      [2.05, 6.6],
      [2.2, 6.6],
      [0.05, 7.5],
    ],
    wine,
  )
  for (const h of [4.95, 5.75])
    drum(
      c,
      off,
      [
        [2.08, h - 0.05],
        [2.08, h + 0.05],
      ],
      iron,
    )
  if (fine)
    b.solid.tube(
      [at(c, off - 1.9, 4.7), at(c, off - 3.4, 4.7), at(c, off - 3.7, 4.4), at(c, off - 3.7, 3.2)],
      [0.12, 0.12, 0.12, 0.09],
      hue(iron),
      8,
    )
  // The yard is level as far as the station house. The meadow behind it lies lower
  // by the last number, so whatever grows there has its foot down there.
  for (const [u, d, high, seed, low] of [
    [x + 20.6, 9.6, 7.6, 1, 0],
    [x + 43.6, 8.8, 8.6, 2, 2],
    [x - 31.5, 12, 7, 3, 0],
  ])
    palm(b, at(u, d, -low), high + low, seed, fine)
  for (const [u, d, high, low] of [
    [x + 47.5, 10, 7, 0.5],
    [x + 49, 6, 8, 0],
    [x + 46.4, 13.6, 8.6, 0.6],
  ])
    cypress(b, at(u, d, -low), high, Math.round(u), fine)
  // Bougainvillea hangs over the wall, oleanders stand at its foot.
  const end = jumps.at(-1).lip + jumps.at(-1).gap
  for (const k of [-1, 1])
    for (let i = 0; i < 26; i++) {
      const r = (n) => rnd(i, k, 900 + n)
      const n = 1.6 + i * 1.02 + r(1)
      const top = beside(end + 0.1, k, n)
      const deep = top[1] - railLevel
      if (deep < 1 || r(2) > 0.74) continue
      const wide = 1.5 + 1.5 * r(3),
        long = Math.min(deep + 0.2, wide * (0.7 + 0.5 * r(4)))
      const pink = r(5) > 0.45 ? [4.7, 0.85, 4.2] : [0.95, 1.15, 0.6]
      bush(
        b,
        beside(end - 0.24 - 0.3 * r(6), k, n),
        top[1] + 0.35 - long / 2,
        wide,
        long,
        route(end).a + (r(7) - 0.5) * 0.5,
        pink.map((v) => v * (0.8 + 0.4 * r(8))),
        i,
      )
      if (r(9) > 0.6 || n < 4) continue
      const foot = beside(end - 1.5 - r(10), k, n + 0.6)
      const size = 1.5 + 0.9 * r(11)
      for (const a of [0.4, 1.7, 2.8])
        bush(b, foot, foot[1] + size * 0.42, size, size, a + r(12), [1, 1.15, 0.7], i + 1)
    }
}
// An upright spray of leaves around a height above its foot.
function bush(b, [x, , z], y, wide, high, turn, tint, seed) {
  const c = (Math.cos(turn) * wide) / 2,
    s = (Math.sin(turn) * wide) / 2,
    h = high / 2
  b.boughs.face(
    [x - c, y - h, z - s],
    [x + c, y - h, z + s],
    [x + c, y + h, z + s],
    [x - c, y + h, z - s],
    tint,
    ...clumps[seed & 3],
    tint.map((v) => v * 0.55),
  )
}
// A date palm, as on the platforms of every river station.
function palm(b, foot, high, seed, fine) {
  const r = (n) => rnd(seed, n, 920)
  const bow = (r(1) - 0.5) * 0.9
  const rings = fine ? 16 : 5
  const at = (t) => [foot[0] + bow * t * t, foot[1] - 0.2 + (high + 0.2) * t, foot[2] + 0.4 * bow * t * t]
  // Old leaf stalks ring the trunk.
  b.solid.tube(
    Array.from({ length: rings }, (_, i) => at(i / (rings - 1))),
    Array.from({ length: rings }, (_, i) => 0.25 - 0.05 * (i / rings) + (i % 2 ? 0.035 : 0)),
    Array.from({ length: rings }, (_, i) => hue(0x8d7355, i % 2 ? 0.95 : 0.62)),
    fine ? 9 : 5,
  )
  const top = at(1)
  b.solid.rock(top[0], top[1], top[2], [0.34, 0.5, 0.34], 0, seed, hue(0x7a5a34, 0.9), false)
  const count = fine ? 26 : 13
  for (let i = 0; i < count; i++) {
    const turn = i * 2.4 + r(2) * 6,
      age = i / count
    const dir = [Math.cos(turn), Math.sin(turn)]
    const long = 2.7 + 0.7 * r(i + 5),
      rise = 1.5 - 1.7 * age,
      drop = 1.15 + 0.7 * age
    const mid = (t) => [
      top[0] + dir[0] * long * (t - 0.12 * t * t),
      top[1] + 0.25 + long * (rise * t - drop * t * t) * 0.62,
      top[2] + dir[1] * long * (t - 0.12 * t * t),
    ]
    const green = hue(age > 0.86 ? 0xa98b4a : 0x6d8a3c, 0.62 + 0.4 * (1 - age) + 0.12 * r(i + 40))
    const leaflets = fine ? 13 : 6
    for (let j = 1; j <= leaflets; j++) {
      const t = 0.12 + (0.88 * j) / leaflets
      const size = 0.62 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.72)) ** 0.7
      const p = mid(t - 0.88 / leaflets),
        q = mid(Math.min(1, t))
      for (const k of [-1, 1]) {
        const tip = [
          q[0] + dir[0] * size * 0.6 - dir[1] * k * size,
          q[1] - size * 0.32,
          q[2] + dir[1] * size * 0.6 + dir[0] * k * size,
        ]
        b.solid.face(p, q, tip, tip, green)
      }
    }
  }
}
// Flat wagons with casks wait on a second track.
function siding(b, at, fine) {
  const off = -5.2,
    from = middle.x - 74,
    to = middle.x + 40
  b.rock.face(
    at(from, off - 1.6, 0.06),
    at(to, off - 1.6, 0.06),
    at(to, off + 1.6, 0.06),
    at(from, off + 1.6, 0.06),
    hue(0xc9b9a4, 0.78),
  )
  for (const r of [-0.78, 0.78])
    for (const [e, h0, h1] of [
      [-0.04, 0.1, 0.24],
      [0.04, 0.1, 0.24],
    ]) {
      b.solid.face(
        at(from, off + r + e, h0),
        at(to, off + r + e, h0),
        at(to, off + r + e, h1),
        at(from, off + r + e, h1),
        hue(0x6b4a38),
      )
      if (e > 0)
        b.solid.face(
          at(from, off + r - e, h1),
          at(to, off + r - e, h1),
          at(to, off + r + e, h1),
          at(from, off + r + e, h1),
          hue(0xa79c92),
        )
    }
  for (let i = 0; i < 4; i++) {
    const c = middle.x - 58 + i * 11.4
    b.timber.block(at(c, off, 0.95), [10.2, 0.22, 2.6], middle.a, hue(0xa98b66), 2.6)
    b.solid.block(at(c, off, 0.62), [10.4, 0.34, 1.6], middle.a, hue(0x43312b))
    for (const x of [-3.6, 3.6])
      for (const r of [-0.7, 0.7])
        b.solid.tube(
          [at(c + x, off + r - 0.08, 0.62), at(c + x, off + r + 0.08, 0.62)],
          0.42,
          hue(0x2c2a29),
          fine ? 12 : 6,
        )
    for (let j = 0; j < 7; j++) {
      const x = c - 4.1 + j * 1.36
      b.timber.tube(
        [
          at(x, off - 1.1, 1.72),
          at(x, off - 0.7, 1.72),
          at(x, off, 1.72),
          at(x, off + 0.7, 1.72),
          at(x, off + 1.1, 1.72),
        ],
        [0.46, 0.54, 0.6, 0.54, 0.46],
        hue(0xe6c495, 0.86 + 0.2 * rnd(i, j)),
        fine ? 11 : 6,
        1.4,
        0.8,
      )
      if (!fine) continue
      for (const d of [-0.86, -0.36, 0.36, 0.86])
        b.solid.tube(
          [at(x, off + d - 0.04, 1.72), at(x, off + d + 0.04, 1.72)],
          0.6 - Math.abs(d) * 0.09,
          hue(iron),
          11,
        )
      for (const d of [-1.1, 1.1])
        b.solid.tube([at(x, off + d, 1.72), at(x, off + d * 1.01, 1.72)], [0.45, 0.01], hue(0xb58a58), 11)
    }
  }
}
function station(b, at, fine) {
  const x = middle.x
  // The platform on the far side of the track, with its tiled station house.
  const from = x + 9,
    to = x + 52
  b.cobble.face(
    at(from, 3.1, 0.75),
    at(to, 3.1, 0.75),
    at(to, 6.6, 0.75),
    at(from, 6.6, 0.75),
    hue(0xe9ddca),
    0,
    0,
    19,
    1.5,
  )
  b.rock.face(at(from, 3.1, -0.3), at(to, 3.1, -0.3), at(to, 3.1, 0.75), at(from, 3.1, 0.75), hue(0xe9ddca))
  b.solid.face(at(from, 3.1, 0.76), at(to, 3.1, 0.76), at(to, 3.35, 0.76), at(from, 3.35, 0.76), hue(cream))
  b.rock.face(
    at(from, 3.1, -0.3),
    at(from, 6.6, -0.3),
    at(from, 6.6, 0.75),
    at(from, 3.1, 0.75),
    hue(0xe9ddca),
  )
  const l = x + 24,
    r = x + 40,
    n = 6.6,
    deep = 13,
    y0 = 0.4,
    high = 5.4
  const wall = (a, m, c, o, kit, tint, h0, h1, u = 1, v = 1) =>
    kit.face(at(a, m, h0), at(c, o, h0), at(c, o, h1), at(a, m, h1), tint, 0, 0, u, v)
  for (const [a, m, c, o] of [
    [l, n, r, n],
    [r, n, r, deep],
    [r, deep, l, deep],
    [l, deep, l, n],
  ]) {
    wall(a, m, c, o, b.lime, hue(white), y0, high)
    const long = Math.hypot(c - a, o - m)
    const out = (p, q) => [p + (p === l ? -0.03 : 0.03), q + (q === n ? -0.03 : 0.03)]
    const [a2, m2] = out(a, m),
      [c2, o2] = out(c, o)
    wall(a2, m2, c2, o2, b.tile, hue(0xffffff), y0, y0 + 1.5, long / 0.6, 2.5)
    wall(a2, m2, c2, o2, b.solid, hue(azure), y0 + 1.5, y0 + 1.6)
    wall(a2, m2, c2, o2, b.solid, hue(azure), high - 0.28, high - 0.12)
  }
  for (let i = 0; i < 4; i++) {
    const w = 1.3
    const c = l + 2.2 + i * 3.85
    b.rock.face(
      at(c - w * 0.65, n - 0.05, y0 + 0.36),
      at(c + w * 0.65, n - 0.05, y0 + 0.36),
      at(c + w * 0.65, n - 0.05, y0 + 3.2),
      at(c - w * 0.65, n - 0.05, y0 + 3.2),
      hue(0xe9e0d0),
    )
    b.solid.face(
      at(c - w * 0.46, n - 0.08, y0 + 0.36),
      at(c + w * 0.46, n - 0.08, y0 + 0.36),
      at(c + w * 0.46, n - 0.08, y0 + 2.95),
      at(c - w * 0.46, n - 0.08, y0 + 2.95),
      hue(i === 1 ? 0x7b1a35 : 0x2b4a3c, 0.9),
    )
  }
  const ridge = 8,
    eave = 0.7
  b.roof.face(
    at(l - 0.5, n - eave, high - 0.1),
    at(r + 0.5, n - eave, high - 0.1),
    at(r + 0.5, (n + deep) / 2, ridge),
    at(l - 0.5, (n + deep) / 2, ridge),
    hue(0xffffff),
    0,
    0,
    10,
    2.8,
  )
  b.roof.face(
    at(l - 0.5, deep + eave, high - 0.1),
    at(r + 0.5, deep + eave, high - 0.1),
    at(r + 0.5, (n + deep) / 2, ridge),
    at(l - 0.5, (n + deep) / 2, ridge),
    hue(0xffffff),
    0,
    0,
    10,
    2.8,
  )
  for (const c of [l, r])
    b.lime.face(
      at(c, n, high),
      at(c, deep, high),
      at(c, (n + deep) / 2, ridge - 0.05),
      at(c, (n + deep) / 2, ridge - 0.05),
      hue(white),
    )
  // A long canopy over the platform.
  b.roof.face(
    at(l - 8, 3.7, 4.05),
    at(l, 3.7, 4.05),
    at(l, n + 0.1, 4.5),
    at(l - 8, n + 0.1, 4.5),
    hue(0xffffff),
    0,
    0,
    5,
    1.6,
  )
  if (!fine) return
  for (let c = l - 7.6; c < l; c += 2.4) b.solid.tube([at(c, 4, 0.7), at(c, 4, 4.1)], 0.06, hue(0x2b4a3c), 6)
  for (let c = l - 7.5; c < l - 1; c += 2.1) {
    const p = at(c, 5.4, 0.75),
      q = at(c + 1.9, 5.5, 0.75)
    const u = rnd(Math.round(c * 3), 5) * 0.6
    b.people.face(p, q, up(q, 1.85), up(p, 1.85), hue(0xf0e4d6, 0.95), u, 0, u + 0.3, 1)
  }
}
// Two short cars in port wine and cream. They pass while the rider is in the air.
export function train(material, glass, stage) {
  const body = new Kit(),
    panes = new Kit()
  const car = 19,
    w = 1.42
  for (const n of [0, 1]) {
    const x0 = -20 + n * (car + 0.8),
      x1 = x0 + car
    // Outline of the cross-section, from the skirt over the roof and down again.
    const shape = [
      [-w, 0.95],
      [-w, 1.75],
      [-w, 1.8],
      [-w, 2.75],
      [-w, 3.35],
      [-w * 0.86, 3.72],
      [-w * 0.45, 3.92],
      [0, 3.97],
      [w * 0.45, 3.92],
      [w * 0.86, 3.72],
      [w, 3.35],
      [w, 2.75],
      [w, 1.8],
      [w, 1.75],
      [w, 0.95],
    ]
    const paint = [
      wine,
      wine,
      cream,
      cream,
      cream,
      0x8d2f45,
      wine,
      wine,
      wine,
      0x8d2f45,
      cream,
      cream,
      cream,
      wine,
      wine,
    ]
    const ends = [
      [x0, n ? 1 : 0.72],
      [x0 + (n ? 0.02 : 1.1), 1],
      [x1 - (n ? 1.1 : 0.02), 1],
      [x1, n ? 0.72 : 1],
    ]
    const rows = ends.map(([x, k]) =>
      shape.map(([z, y]) => [x, y > 2 ? 0.95 + (y - 0.95) * (0.5 + 0.5 * k) : y, z * (0.6 + 0.4 * k)]),
    )
    body.sheet(rows, (_, j) => [hue(paint[j]), 0, 0])
    for (const [i, row] of [
      [0, rows[0]],
      [3, rows[3]],
    ])
      for (let j = 1; j < row.length - 2; j++)
        body.face(row[0], row[j], row[j + 1], row[j + 1], hue(i === 0 || n ? wine : 0x3a3532, 0.9))
    for (const k of [-1, 1]) {
      // A gold line, doors and a band of windows.
      body.face(
        [x0 + 1.2, 1.68, k * (w + 0.012)],
        [x1 - 1.2, 1.68, k * (w + 0.012)],
        [x1 - 1.2, 1.78, k * (w + 0.012)],
        [x0 + 1.2, 1.78, k * (w + 0.012)],
        hue(gold),
      )
      for (let i = 0; i < 8; i++) {
        const a = x0 + 1.7 + i * 2.05
        if (i === 2 || i === 5) {
          body.face(
            [a, 1, k * (w + 0.02)],
            [a + 1.3, 1, k * (w + 0.02)],
            [a + 1.3, 3.1, k * (w + 0.02)],
            [a, 3.1, k * (w + 0.02)],
            hue(gold, 0.85),
          )
          panes.face(
            [a + 0.2, 1.95, k * (w + 0.03)],
            [a + 1.1, 1.95, k * (w + 0.03)],
            [a + 1.1, 2.9, k * (w + 0.03)],
            [a + 0.2, 2.9, k * (w + 0.03)],
            hue(0x9fb4c0, 0.5),
          )
        } else
          panes.face(
            [a, 1.98, k * (w + 0.02)],
            [a + 1.6, 1.98, k * (w + 0.02)],
            [a + 1.6, 2.95, k * (w + 0.02)],
            [a, 2.95, k * (w + 0.02)],
            hue(0x8fa9b8, 0.42),
          )
      }
    }
    for (const x of [x0 + 2.6, x1 - 2.6])
      for (const dx of [-0.95, 0.95])
        for (const k of [-1, 1])
          body.tube(
            [
              [x + dx, 0.5, k * 0.7],
              [x + dx, 0.5, k * 0.86],
            ],
            0.44,
            hue(0x2c2a29),
            14,
          )
    body.block([(x0 + x1) / 2, 0.55, 0], [car - 3, 0.5, 2.1], 0, hue(0x2e2b2a))
    const face = n ? x1 : x0,
      out = n ? 1 : -1
    panes.face(
      [face + out * 0.02, 2.15, -0.72],
      [face + out * 0.02, 2.15, 0.72],
      [face - out * 0.18, 3, 0.66],
      [face - out * 0.18, 3, -0.66],
      hue(0x8fa9b8, 0.4),
    )
    for (const k of [-1, 1])
      panes.rock(face + out * 0.02, 1.45, k * 0.62, [0.05, 0.12, 0.12], 0, 1, hue(0xfff0c8, 1.5), false)
  }
  const group = new T.Group()
  for (const [kit, mat] of [
    [body, material],
    [panes, glass],
  ]) {
    const mesh = new T.Mesh(kit.geometry(), mat)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  group.rotation.y = -middle.a
  stage.add(group)
  return (s) => {
    group.visible = s > 2560 && s < 3010
    const x = middle.x + (s - 2797) * 0.62
    group.position.set(x, railLevel, railLine(x))
  }
}
