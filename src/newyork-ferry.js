import * as T from 'three/webgpu'
import { uniform } from 'three/tsl'
import { hue, Kit, up } from './kit.js'
import { cab, car } from './newyork-cars.js'
import { bulbLight, bulbs } from './newyork-lane.js'
import { bead, globe, person } from './newyork-parts.js'
import { point, waterLevel } from './newyork-plan.js'
import { sign } from './newyork-signs.js'
import { rnd } from './utils.js'

// The last ferry passes through the open bridge just as the rider flies over it.
// It is seen from above, so its decks are the best side of it. The bow looks to
// +x, the riders come from +z.
const white = hue(0xefe6d0, 0.75),
  green = hue(0x1f4a42),
  canvas = hue(0xc4552a, 0.9),
  dark = hue(0x17191b)
const decks = { main: 3.2, promenade: 6.2, top: 9 }

// Lamp light on the decks travels in the length of the normal, as everywhere.
const lit = (kit, load, draw) => {
  const first = kit.normals.length
  draw()
  for (let i = first; i < kit.normals.length; i++) kit.normals[i] *= 1 + load
}

function hull(b) {
  const rows = [-28, -26, -16, 12, 22, 28].map((x, i) => {
    const w = [4.4, 6, 6.8, 6.8, 4.9, 0.5][i]
    const rise = [0.3, 0, 0, 0, 0.5, 1.3][i]
    return [-1, -0.97, -0.94, 0, 0.94, 0.97, 1].map((k, j) => [x, [3.2 + rise, 2.3 + rise * 0.8, 0, -1.4, 0, 2.3 + rise * 0.8, 3.2 + rise][j], k * w])
  })
  lit(b.gloss, 0.35, () => b.gloss.sheet(rows, (i, j) => [j < 1 || j > 5 ? white : j < 2 || j > 4 ? green : hue(0x8c2f18, 0.7), 0, 0]))
  lit(b.timber, 1.5, () => {
    for (let i = 0; i + 1 < rows.length; i++) b.timber.face(rows[i][0], rows[i][6], rows[i + 1][6], rows[i + 1][0], hue(0x9a7a58), 0, 0, 5, 3)
  })
  // A bulwark around the open decks, a row of lit portholes below them.
  for (const j of [0, 6]) b.solid.tube(rows.map((r) => up(r[j], 0.85)), 0.07, white, 4)
  for (const j of [0, 6])
    for (let i = 0; i + 1 < rows.length; i++) {
      const q = [rows[i][j], rows[i + 1][j]]
      lit(b.solid, 0.5, () => b.solid.face(q[0], q[1], up(q[1], 0.85), up(q[0], 0.85), white))
    }
  for (let x = -21; x < 12; x += 2.6) for (const k of [-1, 1]) bead(b.glow, x, 1.75, k * 6.66, 0.17, [1, 0.74, 0.4])
}

// Cabins with lit windows, and the deck on top of them with railing and lamps.
function house(b, y, h, w, back, front, step) {
  lit(b.solid, 0.5, () => {
    for (const k of [-1, 1]) {
      const [p, q] = k > 0 ? [[back, y, k * w], [front, y, k * w]] : [[front, y, k * w], [back, y, k * w]]
      b.solid.face(p, q, up(q, h), up(p, h), white)
      for (let x = back + 0.9; x < front - step; x += step + 0.55) {
        const [l, r] = k > 0 ? [x, x + step] : [x + step, x]
        const n = 3.7 * Math.round(x + 60)
        const z = k * (w + 0.03)
        b.panes.face([l, y + 0.85, z], [r, y + 0.85, z], [r, y + 2.25, z], [l, y + 2.25, z], [2, 2, 2], n + 0.7, 0.9, n + 2.5, 2.3)
      }
    }
    b.solid.face([back, y, -w], [back, y, w], [back, y + h, w], [back, y + h, -w], white)
    b.solid.face([front, y, w], [front, y, -w], [front, y + h, -w], [front, y + h, w], white)
  })
  const roof = y + h,
    [x0, x1, z] = [back - 1.6, front + 1.6, w + 0.8]
  lit(b.timber, 1.5, () => b.timber.face([x0, roof, z], [x1, roof, z], [x1, roof, -z], [x0, roof, -z], hue(0xa08a68), 0, 0, 16, 6))
  for (const k of [-1, 1]) {
    b.solid.face([x0, roof - 0.3, k * z], [x1, roof - 0.3, k * z], [x1, roof + 0.06, k * z], [x0, roof + 0.06, k * z], white)
    for (const e of [0.55, 1.05]) b.solid.tube([[x0, roof + e, k * z], [x1, roof + e, k * z]], 0.045, white, 3)
    const n = Math.round((x1 - x0) / 1.5)
    for (let i = 0; i <= n; i++) bead(b.glow, x0 + ((x1 - x0) * i) / n, roof - 0.12, k * (z + 0.06), 0.13, bulbLight)
  }
}
// A lifeboat under its canvas, hanging in its davits.
function lifeboat(b, x, y, z, k) {
  const long = 6.4
  const stations = [-0.5, -0.42, -0.2, 0.1, 0.36, 0.5]
  const wide = [0.5, 0.82, 1.02, 1, 0.66, 0.04]
  const rows = stations.map((j, i) => [-1, -0.8, 0, 0.8, 1].map((e, n) => [x + j * long, y + [0.95, 0.35, 0, 0.35, 0.95][n] + (i > 3 ? (i - 3) * 0.12 : 0), z + e * wide[i]]))
  lit(b.solid, 0.9, () => b.solid.sheet(rows, () => [white, 0, 0]))
  lit(b.solid, 0.9, () => b.solid.sheet(stations.map((j, i) => [1, 0.5, 0, -0.5, -1].map((e, n) => [x + j * long, y + 0.95 + (i > 3 ? (i - 3) * 0.12 : 0) + [0, 0.24, 0.36, 0.24, 0][n] * Math.min(1, wide[i]), z + e * wide[i] * 1.04])), (i) => [i % 2 ? canvas : canvas.map((v) => v * 0.86), 0, 0]))
  for (const j of [-2.2, 2.2]) b.solid.tube([[x + j, y - 0.95, z - k * 1.05], [x + j, y + 1.5, z - k * 1.15], [x + j, y + 2.1, z - k * 0.6], [x + j, y + 2, z], [x + j, y + 0.9, z]], 0.06, white, 4)
}

function upperDeck(b) {
  const y = decks.top
  // The saloon below has a glass roof, which glows.
  for (const [x0, x1] of [
    [-17.6, -9.2],
    [-3.4, 0.4],
  ]) {
    const w = 1.7
    lit(b.solid, 0.8, () => b.solid.block([(x0 + x1) / 2, y, 0], [x1 - x0, 0.75, 2 * w], 0, white))
    for (const k of [-1, 1]) {
      const [p, q] = k > 0 ? [[x0, y + 0.75, w], [x1, y + 0.75, w]] : [[x1, y + 0.75, -w], [x0, y + 0.75, -w]]
      b.glass.face(p, q, [q[0], y + 1.5, 0], [p[0], y + 1.5, 0], [0.62, 0.55, 0.44], 0, 0, x1 - x0, 1.9)
    }
    for (const x of [x0, x1]) b.solid.face([x, y + 0.75, -w], [x, y + 0.75, w], [x, y + 1.5, 0], [x, y + 1.5, 0], white)
  }
  // Wheelhouse, funnel, mast.
  lit(b.solid, 0.8, () => {
    b.solid.block([4.4, y, 0], [3.6, 2.5, 5.2], 0, white)
    b.solid.block([4.4, y + 2.5, 0], [4.4, 0.14, 6], 0, green)
  })
  const windows = (p, q) => b.panes.face(p, q, up(q, 1.15), up(p, 1.15), [2, 2, 2], 11.4, 1, 14.6, 2.4)
  windows([6.23, y + 0.95, 2.3], [6.23, y + 0.95, -2.3])
  windows([2.8, y + 0.95, 2.63], [6, y + 0.95, 2.63])
  windows([6, y + 0.95, -2.63], [2.8, y + 0.95, -2.63])
  lit(b.gloss, 0.9, () => {
    b.gloss.tube([[-6.2, y, 0], [-6.7, y + 4.3, 0]], 1.35, hue(0xc23a22), 14)
    b.gloss.tube([[-6.44, y + 2.1, 0], [-6.54, y + 3, 0]], 1.38, hue(0xf0e2c0), 14)
  })
  b.solid.tube([[-6.66, y + 3.9, 0], [-6.72, y + 4.4, 0]], [1.41, 1.41], dark, 14)
  b.solid.tube([[-6.7, y + 4.36, 0], [-6.7, y + 4.37, 0]], [1.3, 0.02], [0.01, 0.01, 0.01], 14)
  b.solid.tube([[2.2, y, 0], [2.2, y + 6.8, 0]], 0.1, white, 5)
  globe(b.glow, 2.2, y + 7, 0, 0.24, [1, 0.95, 0.85])
  globe(b.glow, 5.2, y + 2.9, 3, 0.18, [0.2, 1, 0.5])
  globe(b.glow, 5.2, y + 2.9, -3, 0.18, [1, 0.1, 0.05])
  // Ventilators, benches, chests for the life jackets.
  for (const [x, z] of [[-8.3, 2.3], [-8.3, -2.3], [-4.4, 2.2], [-4.4, -2.2], [1.3, 1.9], [1.3, -1.9]]) {
    lit(b.solid, 0.8, () => b.solid.tube([[x, y, z], [x, y + 1.1, z], [x + 0.2, y + 1.4, z], [x + 0.5, y + 1.45, z]], [0.2, 0.2, 0.25, 0.38], white, 9))
    b.solid.tube([[x + 0.49, y + 1.45, z], [x + 0.5, y + 1.45, z]], [0.33, 0.01], hue(0xa82a18), 9)
  }
  lit(b.solid, 0.8, () => {
    for (let x = -16.4; x < 0; x += 2.9)
      for (const k of [-1, 1]) {
        b.solid.block([x, y + 0.4, k * 2.75], [2.1, 0.07, 0.5], 0, hue(0x3f6a56))
        b.solid.block([x, y + 0.45, k * 2.53], [2.1, 0.45, 0.07], 0, hue(0x3f6a56))
      }
    for (const x of [-18.4, -12.5]) b.solid.block([x, y, 0], [0.9, 0.6, 1.6], 0, hue(0xd9c9a4))
  })
  for (const x of [-15.4, -7.9, -0.4]) for (const k of [-1, 1]) lifeboat(b, x, y + 1, k * 5.35, k)
  // Life rings hang on the railing.
  for (let x = -19; x < 6; x += 3.75) for (const k of [-1, 1]) {
    const ring = Array.from({ length: 9 }, (_, i) => [x + 0.32 * Math.cos((i * Math.PI) / 4), y + 0.6 + 0.32 * Math.sin((i * Math.PI) / 4), k * 5.62])
    b.solid.tube(ring, 0.075, canvas, 4)
  }
  // Lamps from the mast to both ends and across the benches.
  const wire = { gap: 0.9, r: 0.11 }
  bulbs(b, [2.2, y + 6.6, 0], [26.5, 5.2, 0], { dip: 0.7, ...wire })
  bulbs(b, [2.2, y + 6.6, 0], [-6.7, y + 4.6, 0], { dip: 0.5, ...wire })
  bulbs(b, [-6.7, y + 4.6, 0], [-26.5, 4.9, 0], { dip: 1, ...wire })
  for (let i = 0; i < 6; i++) bulbs(b, [-19 + i * 4, y + 2.7, i % 2 ? 5.3 : -5.3], [-15 + i * 4, y + 2.7, i % 2 ? -5.3 : 5.3], { dip: 0.35, gap: 0.8, r: 0.08 })
}

// The name on a lit board that leans back towards those who fly over it.
function board(b) {
  const { u0, u1, v0, v1 } = sign('THE LAST FERRY')
  const [x0, x1, y, z] = [-15.6, -3.6, decks.promenade + 0.35, 6.75]
  for (const k of [-1, 1]) {
    const [l, r] = k > 0 ? [x0, x1] : [x1, x0]
    b.signs.face([l, y, k * z], [r, y, k * z], [r, y + 2.1, k * (z - 0.9)], [l, y + 2.1, k * (z - 0.9)], [0.95, 0.95, 0.95], u0, v0, u1, v1)
  }
}
// Cabs that are going home, and people who came up to see the riders fly.
function load(b) {
  for (const [i, [x, z]] of [[11.8, -3.6], [12.2, 0], [11.8, 3.6], [17.4, -2.3], [17.7, 1.9], [-24.6, -2.6], [-24.4, 1.6]].entries()) {
    const taxi = i !== 2 && i !== 5
    lit(b.gloss, 1.3, () => car(b, (r, h, j) => [x + j, decks.main + 0.02 + h, z + r], taxi ? cab : 0x355064, 40 + i, { taxi, lights: 1, turn: Math.PI / 2 }))
  }
  const stand = (x, y, z, turn, seed) => lit(b.solid, 1.3, () => person(b.solid, (r, h, j) => [x + r * Math.cos(turn) + j * Math.sin(turn), y + h, z + r * Math.sin(turn) - j * Math.cos(turn)], seed))
  for (let i = 0; i < 38; i++) {
    const k = i % 2 ? 1 : -1
    const x = -18.6 + (i >> 1) * 1.28 + 0.5 * rnd(i, 1, 81)
    stand(x, decks.top, k * (4.15 - 0.5 * rnd(i, 2, 81)), (k > 0 ? Math.PI : 0) + 0.5 * (rnd(i, 3, 81) - 0.5), 300 + i)
  }
  for (let i = 0; i < 11; i++) stand(9.6 + i * 1.35, decks.main, (i % 3) * 1.6 - 1.1 + 5.4 * (i % 2 ? -0.62 : 0.5), 3 + 6 * rnd(i, 4, 81), 360 + i)
}

export function ferry(mats) {
  const b = Object.fromEntries(['gloss', 'glow', 'solid', 'panes', 'glass', 'timber', 'signs'].map((name) => [name, new Kit()]))
  hull(b)
  house(b, decks.main, 3, 5.6, -21.4, 7, 1.9)
  house(b, decks.promenade, 2.8, 4.9, -18.4, 6, 1.7)
  upperDeck(b)
  board(b)
  load(b)
  const group = new T.Group()
  for (const [name, kit] of Object.entries(b)) {
    const mesh = new T.Mesh(kit.geometry(), mats[name])
    mesh.frustumCulled = false
    group.add(mesh)
  }
  const lane = point(2868)
  // Place on the water and how bright it is there.
  const spot = uniform(new T.Vector3())
  return {
    group,
    spot,
    update(distance, clock) {
      group.visible = distance > 2560
      // It comes from the left and meets the rider in the middle of the channel.
      const x = lane[0] - 33 + (distance - 2868) * 0.24
      group.position.set(x, waterLevel + 0.1 * Math.sin(clock * 0.8), -2543)
      group.rotation.set(0.012 * Math.sin(clock * 0.9), 0.05, 0.006 * Math.sin(clock * 0.7), 'YXZ')
      spot.value.set(x, -2543, group.visible ? 1 : 0)
    },
  }
}
