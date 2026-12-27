import * as T from 'three/webgpu'
import { hue, Kit, up } from './kit.js'
import { bead, cover, suspension, tier } from './newyork-parts.js'
import { street } from './newyork-plan.js'
import { rnd } from './utils.js'

// The lie of the land: a grid of avenues and streets between two rivers, the
// shores across the water, and the bridges.
export const avenues = [-986, -786, -586, -386, -186, 104, 304, 504, 704, 904]
export const broad = 16
// Streets that the course crosses, as centre and half width.
const crossed = [
  [26, 17],
  [-213, 11],
  [-324, 17],
  [-397, 5.5],
  [-528.5, 7.5],
  [-596, 7.5],
  [-788, 21],
]
// The wide road below the start that leads to the bridge.
export const boulevard = 184
export const crossings = [
  ...[...Array(11)].map((_, i) => [1066 - i * 80, 8]),
  [boulevard, 22],
  [106, 8],
  crossed[0],
  [-56, 7],
  [-134, 7],
  ...crossed.slice(1, 3),
  [-460, 8],
  ...crossed.slice(4),
  [-692, 8],
  ...[...Array(18)].map((_, i) => [-872 - i * 79, 8]),
].sort((a, b) => b[0] - a[0])

// Shores as pairs of places, on this side and across the water.
const east = [
  [360, 1220, 600, 1240],
  [380, 800, 640, 960],
  [410, 600, 720, 790],
  [470, 420, 860, 705],
  [600, 302, 1010, 668],
  [760, 234, 1180, 620],
  [930, 176, 1380, 520],
  [990, 60, 1470, 330],
  [1010, -250, 1480, -150],
  [1030, -900, 1470, -850],
  [1000, -1700, 1430, -1700],
  [850, -2420, 1280, -2420],
]
const west = [
  [-1040, 1220, -1430, 1220],
  [-1046, 500, -1440, 500],
  [-1040, -300, -1450, -300],
  [-1050, -1100, -1440, -1100],
  [-1040, -1800, -1430, -1800],
  [-1040, -2420, -1430, -2420],
]
// Where the island ends in the east.
export function bank(z) {
  if (z >= east[0][1]) return east[0][0]
  for (let i = 1; i < east.length; i++)
    if (z >= east[i][1]) {
      const [x0, z0] = east[i - 1],
        [x1, z1] = east[i]
      return x0 + ((x1 - x0) * (z0 - z)) / (z0 - z1)
    }
  return east.at(-1)[0]
}
const deep = (z) => street(z) - 9
// The hole in the ground where the stairs of the subway go down.
const well = { x0: 11, x1: 27, z0: -2062, z1: -2086 }
// The bridge at the end of the boulevard.
export const span = [
  [836, 207],
  [712, 792],
]

// Strips of road from crossing to crossing, so they follow the fall of the land.
export function roadwork(b = new Kit()) {
  const lay = (a, c, half, along, dice, lift, across) => {
    const long = Math.hypot(c[0] - a[0], c[1] - a[1])
    const n = Math.ceil(long / 60)
    for (let i = 0; i < n; i++) {
      const p = [0, 1].map((k) => a.map((v, j) => v + ((c[j] - v) * (i + k)) / n))
      const at = ([x, z], k) => (across ? [x, street(z) + lift, z + k * half] : [x + k * half, street(z) + lift, z])
      const m = (k) => along + ((i + k) / n) * long
      const ink = [half / 100, dice, across ? 1 : 0]
      const first = b.pos.length / 3
      for (const [q, k, v] of [
        [p[0], -1, m(0)],
        [p[0], 1, m(0)],
        [p[1], 1, m(1)],
        [p[1], -1, m(1)],
      ])
        b.vertex(at(q, k), [0, 1, 0], ink, k * half, v)
      b.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
  }
  for (const [i, x] of avenues.entries()) {
    // Avenues end where the island ends.
    let z = 1150
    while (z > -2300 && bank(z) < x + broad + 6) z -= 10
    lay([x, z], [x, -2300], broad, 0, (i + 1) / 97 + 0.1, 0, false)
  }
  for (const [j, [z, half]] of crossings.entries()) {
    const whole = z > 40 || crossed.some(([q]) => q === z)
    const spans = whole ? [[-1030, 1100]] : [[-1030, avenues[4]], [avenues[5], 1100]]
    for (const [from, to] of spans) lay([from, z], [Math.min(to, bank(z) - 4), z], half, from, (j + 20) / 97, -0.6, true)
  }
  return b
}

// Ground between the roads, the rivers on both sides, embankments with a road and
// lamps, and the first houses of the districts across the water.
export function land(out) {
  const ground = new Kit(),
    waters = [new Kit(), new Kit()]
  const lay = (x0, x1, z, q) => {
    const [y, v] = [street(z) - 1.6, street(q) - 1.6]
    ground.face([x0, y, z], [x1 ?? bank(z), y, z], [x1 ?? bank(q), v, q], [x0, v, q], [1, 1, 1])
  }
  const rows = [well.z0, well.z1, -2320]
  for (let z = 1220; z > -2320; z -= 80) rows.push(z)
  rows.sort((a, b) => b - a)
  for (const [i, q] of rows.entries()) {
    if (!i) continue
    const z = rows[i - 1]
    if (z === well.z0) {
      lay(-1048, well.x0, z, q)
      lay(well.x1, undefined, z, q)
    } else lay(-1048, undefined, z, q)
  }
  for (const [side, list] of [east, west].entries()) {
    const w = waters[side]
    const flip = side === 1
    for (let i = 0; i + 1 < list.length; i++) {
      const [ax, az, ox, oz] = list[i],
        [bx, bz, qx, qz] = list[i + 1]
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 130))
      for (let j = 0; j < n; j++) {
        const mix = (p, q, t) => p + (q - p) * t
        const [t, r] = [j / n, (j + 1) / n]
        const a = [mix(ax, bx, t), mix(az, bz, t)],
          b = [mix(ax, bx, r), mix(az, bz, r)],
          c = [mix(ox, qx, t), mix(oz, qz, t)],
          d = [mix(ox, qx, r), mix(oz, qz, r)]
        const lay = ([x, z], h = 0) => [x, deep(z) + h, z]
        const first = w.pos.length / 3
        for (const [p, u] of [[a, 0], [c, 1], [d, 1], [b, 0]]) w.vertex(lay(p), [0, 1, 0], [1, 1, 1], u, 0)
        w.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
        // Walls of stone in the light of the road along the water.
        const wall = (p, q) => out.solid.face(lay(p), lay(q), lay(q, 9.6), lay(p, 9.6), hue(0x8a6c48, 0.62), 0, 0, 1, 1, hue(0x50422f, 0.4))
        if (flip) wall(b, a)
        else wall(a, b)
        if (flip) wall(c, d)
        else wall(d, c)
        const long = Math.hypot(d[0] - c[0], d[1] - c[1])
        const lamps = Math.max(1, Math.round(long / 27))
        for (let k = 0; k < lamps; k++) {
          const f = (k + rnd(i, j, k) * 0.3) / lamps
          bead(out.glow, ...lay([mix(a[0], b[0], f), mix(a[1], b[1], f)], 15), 0.85, [1, 0.68, 0.34])
          bead(out.glow, ...lay([mix(c[0], d[0], f), mix(c[1], d[1], f)], 15), 1.35, rnd(i, j, k + 50) < 0.8 ? [1, 0.68, 0.34] : [0.92, 0.95, 1])
        }
        // Ground and houses over there, growing sparser into the haze.
        const away = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
        const nx = (c[0] - a[0]) / away,
          nz = (c[1] - a[1]) / away
        const far = (p, m) => [p[0] + nx * m, deep(p[1]) + 9, p[1] + nz * m]
        const e = [far(c, 0), far(d, 0), far(d, 1500), far(c, 1500)]
        ground.face(...(flip ? [e[1], e[0], e[3], e[2]] : e), [1, 1, 1])
        for (const [row, m] of [34, 88, 150, 230, 330, 450, 590, 760, 960].entries())
          for (let k = 0; k < Math.max(1, Math.round(long / (44 + row * 7))); k++) {
            const f = (k + 0.2 + 0.6 * rnd(i * 31 + j, k, row + side * 20)) / Math.max(1, Math.round(long / (44 + row * 7)))
            const [x, y0, z] = far([mix(c[0], d[0], f), mix(c[1], d[1], f)], m)
            const seed = 9000 + side * 4000 + i * 311 + j * 41 + k * 7 + row
            const r = (q) => rnd(seed, q, 5)
            const wide = 12 + 9 * r(1) + row * 1.3,
              thick = 11 + 8 * r(2) + row * 1.3
            const high = 13 + 22 * r(3) + (r(4) < 0.12 ? 75 * r(5) : 0) + (row < 4 ? 0 : 10 * r(6))
            tier(out.walls, [x - wide, x + wide], [z - thick, z + thick], y0 - 1, y0 + high, {
              ground: y0,
              seed,
              style: r(7) < 0.12 ? 1 : 0,
              paint: hue([0x94594a, 0x8f8375, 0x7d4a3c, 0xa99a86][(r(8) * 4) | 0], 0.9),
              near: false,
            })
            cover(out.tops, [x - wide, x + wide], [z - thick, z + thick], y0 + high, hue(0x33343a))
          }
      }
    }
  }
  return { ground, waters }
}

export function bridges(out) {
  const base = street(span[0][1])
  const [first, last] = [0.21, 0.79]
  const size = { deck: base + 58, tower: base + 172, foot: base - 12, wide: 25, truss: 5, first, last }
  suspension(out, ...span, { ...size, bulb: 2.1, gap: 9.5, ends: [-54, -40] })
  // Its towers stand on piers of rough stone in the river.
  const [[ax, az], [bx, bz]] = span
  const turn = Math.atan2(bx - ax, az - bz)
  for (const f of [first, last]) {
    const at = [ax + (bx - ax) * f, base - 13, az + (bz - az) * f]
    out.stone.block(at, [46, 9, 19], turn, hue(0x8f8468, 0.7))
    out.stone.block(up(at, 9), [42, 1.6, 15.5], turn, hue(0xb8ab8a, 0.9))
  }
  suspension(out, [1028, -700], [1470, -640], { deck: -282, tower: -222, foot: -330, wide: 16, bulb: 1.15, gap: 12, ends: [-22, -22] })
  suspension(out, [-1044, -560], [-1444, -640], { deck: -272, tower: -210, foot: -322, wide: 16, bulb: 1.15, gap: 12, ends: [-22, -22] })
}

// Searchlights feel their way over the sky.
export function searchlights(group, beam) {
  const turning = []
  for (const [x, z, y, seed] of [
    [-96, -838, -214, 1],
    [4, -846, -214, 2],
    [700, 30, street(60) + 150, 3],
    [-430, -1180, street(-1180) + 90, 4],
  ]) {
    const b = new Kit()
    const c = hue(0xbfd2ff, 0.2)
    const w = 19
    for (const turn of [0, Math.PI / 2]) {
      const i = Math.cos(turn),
        k = Math.sin(turn)
      b.face([-i * 0.6, 0, -k * 0.6], [i * 0.6, 0, k * 0.6], [i * w, 420, k * w], [-i * w, 420, -k * w], c)
    }
    const mesh = new T.Mesh(b.geometry(), beam)
    mesh.position.set(x, y, z)
    mesh.frustumCulled = false
    mesh.userData.seed = seed
    mesh.renderOrder = 5
    group.add(mesh)
    turning.push(mesh)
  }
  return (clock) => {
    for (const mesh of turning) {
      const { seed } = mesh.userData
      mesh.rotation.set(0.42 * Math.sin(clock * 0.11 + seed * 1.9) - 0.16, 0, 0.46 * Math.sin(clock * 0.09 + seed * 2.7))
    }
  }
}
