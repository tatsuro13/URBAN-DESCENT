import * as T from 'three/webgpu'
import { hue } from './kit.js'
import { hip, roofPaint } from './oldtown-roofs.js'
import { beam, frame, front, lathe, shade, span } from './oldtown-shapes.js'
import { noise } from './utils.js'

// The top of the course: a viewpoint terrace with a balustrade and the gate where the
// ramp leaves it. The opening picture is taken from here.
const granite = hue(0xb9b0a2),
  lime = hue(0xeadfcb),
  iron = hue(0x2a2d30),
  flame = hue(0xff5115),
  black = hue(0x1a1e20),
  white = hue(0xffffff)

const edge = -0.6
// Beside the gap for the ramp the first posts of the balustrade.
const post = 1.95,
  apart = 3.9
const baluster = [0, 0.1, 0.07, 0.1, 0.09, 0.055, 0.22, 0.095, 0.34, 0.075, 0.5, 0.045, 0.57, 0.07, 0.62, 0.09]
const knob = [0, 0.09, 0.08, 0.06, 0.13, 0.13, 0.24, 0.17, 0.35, 0.13, 0.42, 0.02]
function terrace(k) {
  const size = 3
  for (let x = -48; x < 48; x += size)
    for (let z = edge; z < 48; z += size) {
      const at = (i, j) => [x + i * size, -0.03, z + j * size]
      const tint = shade([1, 0.98, 0.95], 0.62 + 0.16 * noise(x / 7, z / 7, 50))
      const tile = (i, j, u, v) => k.cobble.face(at(i, v), at(u, v), at(u, j), at(i, j), tint, i, 1 - v, u, 1 - j)
      if (z > edge || x < -size || x > 0) tile(0, 0, 1, 1)
      else {
        // Here the ramp begins. Beside it the floor goes on up to the balustrade.
        tile(0, 0.207, 1, 1)
        if (x < 0) tile(0, 0, 0.49, 0.207)
        else tile(0.51, 0, 1, 0.207)
      }
    }
  // The line, in black and white.
  for (let i = 0; i < 24; i++) {
    const [x, z, y, s] = [(i % 12) * 0.25 - 1.5, i < 12 ? 0.55 : 0.8, -0.018, 0.25]
    const tint = (i + (i < 12)) % 2 ? hue(0xe9e4d8) : black
    k.solid.face([x, y, z], [x + s, y, z], [x + s, y, z - s], [x, y, z - s], tint)
  }
  const z = edge + 0.1
  for (const side of [-1, 1]) {
    const [from, to] = side < 0 ? [-48, 0.25 - post] : [post - 0.25, 48]
    const [middle, long] = [(from + to) / 2, to - from]
    // The wall below, the kerb, and the rail on its pillars.
    for (let x = from; x < to; x += 3) {
      const e = Math.min(to, x + 3)
      k.stone.face([e, -17, edge], [x, -17, edge], [x, 0, edge], [e, 0, edge], granite, 0, 0, (e - x) / 3, 5.6)
    }
    k.solid.block([middle, -0.03, z], [long, 0.2, 0.42], 0, granite, 1, shade(granite, 0.7))
    k.solid.block([middle, 0.79, z], [long, 0.07, 0.3], 0, shade(granite, 0.8))
    k.solid.block([middle, 0.85, z], [long, 0.09, 0.42], 0, granite)
    for (let i = 0; i < 12; i++) {
      const x = side * (post + i * apart)
      k.solid.block([x, 0.17, z], [0.46, 0.76, 0.46], 0, granite, 1, shade(granite, 0.75))
      k.solid.block([x, 0.28, z], [0.3, 0.5, 0.5], 0, shade(granite, 1.12))
      k.solid.block([x, 0.93, z], [0.58, 0.1, 0.58], 0, granite)
      lathe(k.solid, frame(x, 1.03, z), knob, granite)
      for (let j = 1; j < 11; j++) lathe(k.solid, frame(x + side * (0.18 + j * 0.322), 0.17, z), baluster, granite, 7)
    }
  }
}

// Paper flags on a rope between two points.
const flags = [0xf04d22, 0xffbf2d, 0xf4ebe1, 0x188397, 0x1373b9].map((c) => hue(c))
export function pennants(k, a, b, sag, n, long = 0.36) {
  const at = (t) => a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? 4 * sag * t * (1 - t) : 0))
  k.solid.tube(span(0, 1, n).map(at), 0.012, iron, 4)
  for (let i = 0; i < n; i++) {
    const [p, q, [x, y, z]] = [0.1, 0.86, 0.5].map((u) => at((i + u) / n))
    const tip = [x + 0.05, y - long, z + 0.07 * Math.sin(i * 2.4)]
    k.solid.face(p, q, tip, tip, flags[i % 5])
  }
}

// Seen from behind, by the rider as well as in the opening picture. Nothing hangs in it but
// paper, so that one looks through it down into the lane.
function gate(k) {
  const z = -1.5,
    r = 0.16
  for (const side of [-1, 1]) {
    const at = frame(side * 1.78, 0, z)
    for (const [i, j] of [
      [-r, -r],
      [r, -r],
      [r, r],
      [-r, r],
    ])
      k.solid.tube([at(i, -0.9, j), at(i, 4.3, j)], 0.032, iron, 6)
    for (let n = 0; n < 13; n++) {
      const a = n % 2 ? -r : r
      const [low, high] = [n * 0.385 - 0.7, n * 0.385 - 0.315]
      for (const e of [-r, r]) {
        k.solid.tube([at(a, low, e), at(-a, high, e)], 0.016, iron, 4)
        k.solid.tube([at(e, low, a), at(e, high, -a)], 0.016, iron, 4)
      }
    }
    k.solid.block(at(0, -0.1, 0), [0.44, 0.86, 0.44], 0, flame, 1, shade(flame, 0.75))
  }
  beam(k.solid, [0, 4.3, z], [4.2, 0.07, 0.5], 0, flame)
  pennants(k, [-1.9, 4.29, z], [1.9, 4.29, z], 0.14, 9, 0.46)
}

// A street lamp. Its two lanterns have a batch and a colour of their own.
const pillar = [
  0, 0.3, 0.16, 0.3, 0.2, 0.2, 0.62, 0.15, 0.7, 0.19, 0.78, 0.09, 3.5, 0.06, 3.56, 0.11, 3.66, 0.11, 3.72, 0.05, 4.5,
  0.03,
]
export function lamp(k, at, [kit, tint]) {
  lathe(k.solid, at, pillar, iron)
  for (const s of [-1, 1]) {
    const arm = span(0, Math.PI, 8).map((a) =>
      at(s * 0.34 * (1 - Math.cos(a)), 3.73 + 0.42 * Math.sin(a) + 0.038 * a, 0),
    )
    k.solid.tube(arm, 0.026, iron, 5)
    lathe(kit, frame(...at(s * 0.68, 3.23, 0)), [0, 0.05, 0.04, 0.12, 0.44, 0.2], tint, 6)
    lathe(k.solid, frame(...at(s * 0.68, 3.66, 0)), [0, 0.24, 0.06, 0.21, 0.2, 0.06, 0.3, 0.02], iron, 6)
  }
}

// At the balustrade: a lamp, and a telescope that takes a coin.
const stand = [0, 0.24, 0.05, 0.24, 0.08, 0.075, 1.12, 0.06, 1.16, 0.12, 1.22, 0.12]
// Along the telescope: where, and how thick.
const barrel = [
  [-0.42, 0.05],
  [-0.3, 0.06],
  [-0.29, 0.12],
  [0.06, 0.12],
  [0.07, 0.09],
  [0.44, 0.09],
  [0.45, 0.13],
  [0.54, 0.13],
]
function dressing(k) {
  lamp(k, frame(3.42, -0.03, 0.75), [k.solid, hue(0xf6ecd0)])
  const [x, z, turn] = [-6.35, 0.72, -1.05]
  lathe(k.solid, frame(x, -0.03, z), stand, iron)
  const at = frame(x, 1.4, z, turn)
  k.solid.block(at(0, -0.23, 0), [0.1, 0.22, 0.24], turn, iron)
  k.solid.tube(
    barrel.map(([j]) => at(0, -0.14 * j, -j)),
    barrel.map(([, r]) => r),
    hue(0x3c6a61),
    10,
  )
}

// The house at the left edge of the opening picture. Its shade lies on the terrace.
function corner(k) {
  const turn = -Math.PI / 2
  const [long, deep, eaves] = [13.2, 8, 15.4]
  const at = frame(-17.5, 0, 4.2, turn)
  const wall = ([i, j], [u, v]) => front(k.house, 1, at(i, 0, j), at(u, 0, v), at(u, eaves, v), at(i, eaves, j), white)
  const half = long / 2
  wall([-half, 0], [0, 0])
  wall([0, 0], [half, 0])
  wall([-half, -deep], [-half, 0])
  wall([half, 0], [half, -deep])
  beam(k.solid, at(0, eaves, -deep / 2), [long + 0.9, 0.42, deep + 0.9], turn, lime)
  beam(k.solid, at(0, eaves + 0.42, -deep / 2), [long + 1.4, 0.2, deep + 1.4], turn, lime)
  const roof = (i, j, c) => at(i, j, c - deep / 2)
  hip(k.roof, roof, long, deep, eaves + 0.6, roofPaint(3), { over: 0.85, pitch: 0.45, seed: 4 })
  // Balconies as in the picture on the wall, but solid.
  for (const i of [-half / 2, half / 2])
    for (const y of [4.28, 7.53, 10.95]) {
      beam(k.solid, at(i, y, 0.42), [5.5, 0.13, 0.84], turn, shade(lime, 0.8))
      for (const u of span(i - 2.7, i + 2.7, 34))
        k.solid.tube([at(u, y + 0.13, 0.8), at(u, y + 1.08, 0.8)], 0.012, iron, 4)
      for (const h of [y + 0.2, y + 1.08])
        k.solid.tube([at(i - 2.7, h, 0), at(i - 2.7, h, 0.8), at(i + 2.7, h, 0.8), at(i + 2.7, h, 0)], 0.022, iron, 5)
    }
}

// The shade of the houses on the terrace for a quality that has no shadows. It leaves a
// strip of sun along the balustrade, which leads to the gate.
export function shadows(group) {
  const strip = 1.6
  const shape = [
    [-48, 48],
    [-48, edge],
    [-8.4, edge],
    [-8.4, strip],
    [48, strip],
    [48, 48],
  ].map(([x, z]) => new T.Vector2(x, -z))
  const flat = new T.ShapeGeometry(new T.Shape(shape)).rotateX(-Math.PI / 2)
  const dark = new T.MeshBasicMaterial({ color: 0x0b1322, transparent: true, opacity: 0.6, depthWrite: false })
  const mesh = new T.Mesh(flat, dark)
  mesh.position.y = -0.012
  group.add(mesh)
  return mesh
}

export function start(k) {
  terrace(k)
  gate(k)
  dressing(k)
  // More flags from the house on the left to the gate, below the name.
  pennants(k, [-17.4, 9.2, -0.9], [-2, 4.35, -1.5], 3.1, 44)
  corner(k)
  // Houses behind the camera that nobody sees, but whose shade lies on the terrace.
  k.solid.block([-27, 0, 40], [50, 29, 12], 0, lime)
}
