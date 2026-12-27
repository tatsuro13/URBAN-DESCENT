import { douro } from './courses/douro.js'
import { add, hue, up } from './kit.js'
import { rnd } from './utils.js'
import { bed, beside, drawn, floorOf, lowered, reach } from './valley-land.js'
import { clumps } from './valley-plants.js'
import { azure, cream, iron, site, white, wine } from './valley-sights.js'

const { route, point } = douro

// A trailer with crates of grapes, straight from the terraces.
export function cart(b, foot, turn) {
  const at = site(foot, turn)
  b.timber.block(at(0, 0.62, 0), [1.7, 0.12, 3], turn, hue(0xcdb692), 2.6)
  for (const [x, z] of [
    [-0.8, -0.9],
    [0.8, -0.9],
    [-0.8, 0.9],
    [0.8, 0.9],
  ])
    wheel(b, at, x * 1.05, z, 0.36, 0.2)
  b.solid.tube([at(0, 0.55, 1.5), at(0, 0.5, 2.6)], 0.05, hue(iron), 5)
  for (let i = 0; i < 6; i++) {
    const p = at(-0.42 + (i % 2) * 0.84, 0.74, -0.95 + Math.floor(i / 2) * 0.95)
    b.solid.block(p, [0.72, 0.36, 0.84], turn, hue(0xb5742f))
    for (let j = 0; j < 5; j++)
      b.solid.rock(
        p[0] + (rnd(i, j) - 0.5) * 0.45,
        p[1] + 0.36,
        p[2] + (rnd(i, j, 2) - 0.5) * 0.45,
        [0.15, 0.1, 0.15],
        j,
        j,
        hue(0x4a2350, 0.9),
        false,
      )
  }
}
function wheel(b, at, x, z, r, wide) {
  const out = Math.sign(x)
  b.solid.tube([at(x - (out * wide) / 2, r, z), at(x + (out * wide) / 2, r, z)], r, hue(0x2a2725), 16)
  b.solid.tube(
    [at(x + (out * wide) / 2, r, z), at(x + out * (wide / 2 + 0.01), r, z)],
    [r, r * 0.62],
    hue(0x3a3633),
    16,
  )
  b.solid.tube(
    [at(x + out * (wide / 2 + 0.01), r, z), at(x + out * (wide / 2 + 0.02), r, z)],
    [r * 0.62, 0.01],
    hue(cream),
    16,
  )
}
// A narrow vineyard tractor.
function tractor(b, foot, turn) {
  const at = site(foot, turn)
  const red = hue(0xb8321f)
  for (const k of [-1, 1]) {
    wheel(b, at, k * 0.66, -0.75, 0.66, 0.34)
    wheel(b, at, k * 0.56, 1.05, 0.38, 0.22)
    b.solid.block(at(k * 0.66, 1.34, -0.75), [0.4, 0.06, 1.25], turn, red)
    b.solid.block(at(k * 0.66, 1.06, -0.13), [0.4, 0.3, 0.06], turn, red)
    b.solid.tube([at(k * 0.42, 1, -1.1), at(k * 0.42, 2.25, -1.15)], 0.04, hue(iron), 6)
    b.glow.block(at(k * 0.2, 0.98, 1.6), [0.14, 0.14, 0.03], turn, hue(0xfff0c8, 0.8))
  }
  b.solid.tube([at(-0.42, 2.25, -1.15), at(0.42, 2.25, -1.15)], 0.04, hue(iron), 6)
  b.solid.block(at(0, 0.62, 0.78), [0.56, 0.62, 1.6], turn, red, 1, hue(0x8d2417))
  b.solid.block(at(0, 0.45, -0.3), [0.62, 0.4, 1.5], turn, hue(0x3a3633))
  b.solid.block(at(0, 0.62, 1.59), [0.44, 0.34, 0.02], turn, hue(0x26231f))
  b.solid.block(at(0, 0.98, -0.72), [0.46, 0.12, 0.42], turn, hue(0x26231f))
  b.solid.block(at(0, 1.1, -0.95), [0.46, 0.36, 0.08], turn, hue(0x26231f))
  b.solid.tube([at(0, 1.1, 0.1), at(0, 1.42, -0.16)], 0.025, hue(iron), 5)
  b.solid.tube([at(0.2, 1.2, 1), at(0.2, 1.95, 1)], 0.03, hue(iron), 6)
}

// The farm road that passes under the long jump, on the day of the harvest.
export function farmRoad(b, jump, fine) {
  // Close to the far wall, where the rider sees it between the gloves.
  const s = jump.lip + 21.6
  const low = floorOf(jump)
  const { a } = route(s)
  // Its surface follows the ground of the cutting: worn gravel, grass between.
  const lines = [-1.9, -1.35, -0.75, 0, 0.75, 1.35, 1.9],
    worn = [0.25, 0.85, 1, 0.55, 1, 0.85, 0.25]
  const rows = []
  for (let n = -46; n <= 46; n += 2)
    rows.push(
      lines.map((d) => {
        const p =
          Math.abs(n) > 3
            ? beside(s + d, Math.sign(n), Math.abs(n) - route(s).w)
            : point(s + d, n, low - route(s + d).y)
        return up(p, 0.05)
      }),
    )
  b.earth.sheet(rows, (_, j) => [hue(0xf0dcb8, 0.86 + 0.2 * worn[j]), 0, worn[j]], true)
  const foot = (n, d = 0) => up(beside(s + d, Math.sign(n), Math.abs(n) - route(s).w), 0.05)
  tractor(b, foot(9.4), a + Math.PI / 2)
  cart(b, foot(5.6), a + Math.PI / 2)
  // Crates wait on the other side, next to the pickers.
  for (const [n, d, h] of [
    [-5.4, -2.6, 0],
    [-6.3, -2.7, 0],
    [-5.8, -2.6, 0.38],
    [-7.3, -2.4, 0],
    [-5.2, 2.8, 0],
    [-6.1, 2.9, 0],
  ]) {
    const p = up(foot(n, d), h - 0.05)
    b.solid.block(p, [0.76, 0.36, 0.56], a + 0.1 * n, hue(0xb5742f, 0.9 + 0.2 * rnd(n * 10, d * 10)))
    b.solid.rock(p[0], p[1] + 0.34, p[2], [0.3, 0.12, 0.22], n, 2, hue(0x4a2350, 0.9), false)
  }
  if (fine)
    for (const [n, d, u] of [
      [-9, -2.8, 0.1],
      [-4.6, 3, 0.45],
      [12.6, -2.7, 0.3],
    ]) {
      const p = foot(n, d),
        q = foot(n - 1.7, d + 0.2)
      b.people.face(p, q, up(q, 1.86), up(p, 1.86), hue(0xf0e4d6, 0.95), u, 0, u + 0.27, 1)
    }
  hut(b, foot(-17, -4.6), a, fine)
}
// A white store hut under clay tiles, as on every estate.
function hut(b, foot, turn, fine) {
  const at = site(up(foot, -0.3), turn)
  const w = 2.6,
    d = 2.1,
    h = 2.9
  const lime = hue(white)
  for (const [x0, z0, x1, z1] of [
    [-w, -d, w, -d],
    [w, -d, w, d],
    [w, d, -w, d],
    [-w, d, -w, -d],
  ])
    b.lime.face(
      at(x0, 0, z0),
      at(x1, 0, z1),
      at(x1, h, z1),
      at(x0, h, z0),
      lime,
      0,
      0,
      1,
      1,
      hue(white, 0.78),
    )
  for (const k of [-1, 1]) {
    b.lime.face(at(k * w, h, -d), at(k * w, h, d), at(k * w, h + 1.1, 0), at(k * w, h + 1.1, 0), lime)
    b.roof.face(
      at(-w - 0.3, h - 0.14, k * (d + 0.3)),
      at(w + 0.3, h - 0.14, k * (d + 0.3)),
      at(w + 0.3, h + 1.16, 0),
      at(-w - 0.3, h + 1.16, 0),
      hue(0xffffff),
      0,
      0,
      3.3,
      1.5,
    )
  }
  if (!fine) return
  b.rock.face(
    at(w + 0.02, 0, -0.62),
    at(w + 0.02, 0, 0.62),
    at(w + 0.02, 2.25, 0.62),
    at(w + 0.02, 2.25, -0.62),
    hue(0xe9e0d0),
  )
  b.timber.face(
    at(w + 0.04, 0, -0.48),
    at(w + 0.04, 0, 0.48),
    at(w + 0.04, 2.1, 0.48),
    at(w + 0.04, 2.1, -0.48),
    hue(0x4f7a68),
    0,
    0,
    0.4,
    0.8,
  )
}

// The tank that waters the last rows above the village. It lies in the path.
export function tank(b, jump, fine) {
  const from = jump.lip,
    to = jump.lip + jump.gap
  const rim = bed(to)
  const level = floorOf(jump) + 0.5
  // Its walls stand just inside the cutting, `out` metres further back.
  const at = (s, k, y, out = 0) => {
    const p = point(s, k * (route(s).w + drawn(6.6, reach(s, k)) - 0.03 + out))
    p[1] = y
    return p
  }
  b.puddle?.face(
    at(from, -1, level),
    at(from, 1, level),
    at(to, 1, level),
    at(to, -1, level),
    hue(0xffffff),
    0,
    0,
    0.1,
    0.1,
  )
  for (const k of [-1, 1])
    for (let s = from; s < to; s++) {
      const p = at(s, k, 0),
        q = at(s + 1, k, 0)
      const low = (v) => [v[0], level - 0.7, v[2]],
        high = (v) => [v[0], rim + 0.18, v[2]]
      b.schist.face(
        low(p),
        low(q),
        high(q),
        high(p),
        hue(0xffffff, 0.95),
        s / 2.6,
        0,
        (s + 1) / 2.6,
        0.7,
        hue(0xffffff, 0.5),
      )
      if (fine)
        b.rock.block(
          at(s + 0.5, k, rim + 0.1, 0.2),
          [0.5, 0.14, 0.97],
          route(s).a,
          hue(0xeee2ce, 0.88 + 0.2 * rnd(s, k)),
        )
    }
  // An iron wheel opens the sluice.
  const p = at(from + 3, 1, rim + 0.2, 0.2)
  b.solid.tube([p, up(p, 0.95)], 0.035, hue(iron), 5)
  const ring = Array.from({ length: 13 }, (_, i) =>
    up(add(p, [Math.cos((i / 12) * 6.283) * 0.3, 0, Math.sin((i / 12) * 6.283) * 0.3]), 0.95),
  )
  b.solid.tube(ring, 0.022, hue(wine), 5)
}

// A cypress: a dark spindle of short boughs.
export function cypress(b, foot, high, seed, fine) {
  const tone = 0.5 + 0.12 * rnd(seed, 1)
  const tiers = fine ? 6 : 3
  if (fine) b.bark.tube([up(foot, -0.3), up(foot, high * 0.3)], 0.13, hue(0xcfc0a8, 0.8), 6, 1, 0.4, 0.55)
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1)
    const wide = high * 0.25 * (0.72 + 0.5 * Math.sin(Math.PI * (0.16 + 0.8 * t))) * (1 - 0.72 * t ** 3)
    const h = (high / tiers) * 2
    const y = foot[1] + 0.25 + (high - h * 0.9) * t
    for (let j = 0; j < 2; j++) {
      const a = seed + i * 1.1 + j * 1.57
      const c = Math.cos(a) * wide * 0.5,
        s = Math.sin(a) * wide * 0.5
      b.boughs.face(
        [foot[0] - c, y, foot[2] - s],
        [foot[0] + c, y, foot[2] + s],
        [foot[0] + c, y + h, foot[2] + s],
        [foot[0] - c, y + h, foot[2] - s],
        hue(0xb9d0a4, tone),
        ...clumps[(i + j) & 3],
        hue(0xb9d0a4, tone * 0.6),
      )
    }
  }
}

// The village church. Its tower stands at the end of the long straight, so the
// village greets the rider before the first roof is in sight.
export function church(b, fine) {
  const [x, , z] = point(2092, route(2092).w + 12.4)
  const turn = route(2004).a - 0.04
  const at = site([x, route(2092).y - 0.6, z], turn)
  const lime = hue(white),
    foot = hue(white, 0.72)
  const box = (l, r, f, g, h0, h1, kit = b.lime, tint = lime, low = tint) => {
    for (const [p, q, u, v] of [
      [l, f, r, f],
      [r, f, r, g],
      [r, g, l, g],
      [l, g, l, f],
    ])
      kit.face(
        at(p, h0, q),
        at(u, h0, v),
        at(u, h1, v),
        at(p, h1, q),
        tint,
        0,
        0,
        Math.hypot(u - p, v - q) / 0.6,
        (h1 - h0) / 0.6,
        low,
      )
  }
  const t = 2.3
  box(-t, t, -t, t, -6, 13, b.lime, lime, foot)
  box(-t - 0.03, t + 0.03, -t - 0.03, t + 0.03, 0, 1.8, b.tile, hue(0xffffff))
  box(-t - 0.05, t + 0.05, -t - 0.05, t + 0.05, 1.8, 1.94, b.solid, hue(azure))
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      b.rock.block(at(i * (t - 0.18), -6, j * (t - 0.18)), [0.5, 19, 0.5], turn, hue(0xe9e0d0))
  b.rock.block(at(0, 12.9, 0), [5.3, 0.36, 5.3], turn, hue(0xe9e0d0))
  b.rock.block(at(0, 7.4, 0), [4.9, 0.24, 4.9], turn, hue(0xe9e0d0))
  box(-2.05, 2.05, -2.05, 2.05, 13.2, 16.9)
  b.rock.block(at(0, 16.8, 0), [4.9, 0.32, 4.9], turn, hue(0xe9e0d0))
  // Bells hang behind tall openings on all four sides, a clock below.
  for (let i = 0; i < 4; i++) {
    const side = turn + (i * Math.PI) / 2
    const face = site(at(0, 0, 0), side)
    const n = 8
    const arch = Array.from({ length: n + 1 }, (_, j) => [
      Math.cos(Math.PI - (j / n) * Math.PI) * 0.72,
      15.5 + Math.sin((j / n) * Math.PI) * 0.72,
    ])
    b.solid.face(
      face(-0.72, 13.9, -2.08),
      face(0.72, 13.9, -2.08),
      face(0.72, 15.5, -2.08),
      face(-0.72, 15.5, -2.08),
      hue(0x2a2a33),
    )
    for (let j = 1; j <= n; j++)
      b.solid.face(
        face(arch[j - 1][0], arch[j - 1][1], -2.08),
        face(arch[j][0], arch[j][1], -2.08),
        face(0, 15.5, -2.08),
        face(0, 15.5, -2.08),
        hue(0x2a2a33),
      )
    b.solid.tube(
      [face(0, 15.6, -2.12), face(0, 15.2, -2.12), face(0, 14.7, -2.12), face(0, 14.5, -2.12)],
      [0.08, 0.26, 0.36, 0.46],
      hue(0x9a7434),
      10,
    )
    const ring = Array.from({ length: 17 }, (_, j) => [
      Math.cos((j / 16) * 6.2832),
      Math.sin((j / 16) * 6.2832),
    ])
    for (let j = 1; j < ring.length; j++)
      for (const [r, d, c] of [
        [1.02, -2.33, azure],
        [0.86, -2.35, 0xf6f2e6],
      ])
        b.solid.face(
          face(ring[j - 1][0] * r, 10.6 + ring[j - 1][1] * r, d),
          face(ring[j][0] * r, 10.6 + ring[j][1] * r, d),
          face(0, 10.6, d),
          face(0, 10.6, d),
          hue(c),
        )
    for (const [x1, y1] of [
      [0.12, 0.62],
      [0.42, -0.16],
    ])
      b.solid.tube([face(0, 10.6, -2.38), face(x1, 10.6 + y1, -2.38)], 0.04, hue(0x20242c), 4)
    // The spire is laid with blue tiles.
    b.tile.face(
      face(-2.2, 17.1, -2.2),
      face(2.2, 17.1, -2.2),
      face(0, 20.6, 0),
      face(0, 20.6, 0),
      hue(0xffffff, 0.95),
      0,
      0,
      7,
      6,
    )
    const corner = face(-2.1, 17.1, -2.1)
    b.rock.block(corner, [0.4, 1, 0.4], turn, hue(0xe9e0d0))
  }
  b.solid.block(at(0, 20.4, 0), [0.1, 1.5, 0.1], turn, hue(iron))
  b.solid.block(at(0, 21.2, 0), [0.8, 0.1, 0.1], turn, hue(iron))
  // The nave behind it, broad and low under its clay roof.
  const l = 1.9,
    r = 11.4,
    f = -1.4,
    g = 17,
    m = (l + r) / 2
  box(l, r, f, g, -7, 7.2, b.lime, lime, foot)
  box(l - 0.03, r + 0.03, f - 0.03, g + 0.03, 0, 1.8, b.tile, hue(0xffffff))
  for (const [e, d] of [
    [f, -1],
    [g, 1],
  ]) {
    b.lime.face(at(l, 7.2, e), at(r, 7.2, e), at(m, 10.2, e), at(m, 10.2, e), lime)
    b.rock.tube(
      [at(l - 0.1, 7.1, e + d * 0.06), at(m, 10.35, e + d * 0.06), at(r + 0.1, 7.1, e + d * 0.06)],
      0.17,
      hue(0xe9e0d0),
      5,
    )
  }
  b.roof.face(
    at(l - 0.4, 7, f - 0.1),
    at(l - 0.4, 7, g + 0.2),
    at(m, 10.3, g + 0.2),
    at(m, 10.3, f - 0.1),
    hue(0xffffff),
    0,
    0,
    10,
    3,
  )
  b.roof.face(
    at(r + 0.4, 7, f - 0.1),
    at(r + 0.4, 7, g + 0.2),
    at(m, 10.3, g + 0.2),
    at(m, 10.3, f - 0.1),
    hue(0xffffff),
    0,
    0,
    10,
    3,
  )
  b.rock.face(
    at(m - 1.3, -0.5, f - 0.06),
    at(m + 1.3, -0.5, f - 0.06),
    at(m + 1.3, 4.1, f - 0.06),
    at(m - 1.3, 4.1, f - 0.06),
    hue(0xe9e0d0),
  )
  b.timber.face(
    at(m - 0.95, -0.5, f - 0.1),
    at(m + 0.95, -0.5, f - 0.1),
    at(m + 0.95, 3.7, f - 0.1),
    at(m - 0.95, 3.7, f - 0.1),
    hue(0x3f6a94),
    0,
    0,
    0.8,
    1.6,
  )
  for (const [n, d, h] of [
    [-4.6, -1.5, 9.5],
    [-4.9, 3.6, 8.2],
    [13.6, 1.5, 10],
  ]) {
    const p = at(n, 0, d)
    p[1] = Math.min(p[1], beside(2092, 1, 15)[1])
    cypress(b, lowered(p, fine), h, 40 + Math.round(n), fine)
  }
}
