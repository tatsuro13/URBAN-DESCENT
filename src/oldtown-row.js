import { hue } from './kit.js'
import { porto as opening } from './openings/porto.js'
import { roofPaint, slope } from './oldtown-roofs.js'
import { frame, front, lathe, shade } from './oldtown-shapes.js'
import { chimney } from './oldtown-town.js'
import { clamp, rnd, smooth } from './utils.js'

// The row of narrow houses below the start that carries the name of the town, a letter
// on each. They stand where the opening picture has its letters.
const granite = hue(0xb9b0a2),
  lime = hue(0xeadfcb),
  glazed = hue(0xf1f1ee),
  iron = hue(0x2a2d30)
// How wide the letters are, for a capital of 1.
const inks = { P: 0.795, O: 1.041, R: 0.863, T: 0.849 }
const washes = [0xffffff, 0xffffff, 0xffffff, 0xfff4e2, 0xffd9c2].map((c) => hue(c))
const walls = [0xe9b95a, 0xe8e4dc, 0xcf7a62, 0xf0e7d6, 0xe9b48f].map((c) => hue(c))
// Where their chimneys are, so that none shows as a splinter in an opening of a letter.
const stacks = [0.05, -0.05, 0.18, -0.12, 0.14]
let reached = 0
const row = opening.wide.words.map(([sign, [x, y, z], turn, high], i) => {
  const w = inks[sign] * high + 0.72
  reached += w
  return { x, y, z, high, turn: -turn, w, d: 11, index: i % 4, i, along: reached - w }
})

// In the late sun the feet of these houses lie in the shade of the roofs opposite, whose
// outline one sees on the fronts: gables, and a chimney on every other one. It is painted
// on, and so it is the same at every quality. In metres from the first house.
const dim = (tint, k = 1) => tint.map((v, i) => v * [0.3, 0.35, 0.45][i] * k)
const wide = 6.7
const outline = Array.from({ length: 6 }, (_, i) => {
  const [from, low, high, c] = [
    i * wide - 1.6,
    -2.1 - i * 1.55 + 0.9 * rnd(i, 1, 21),
    1.5 + 0.9 * rnd(i, 2, 21),
    0.56 + 0.2 * rnd(i, 3, 21),
  ]
  const at = (u) => low + high * (1 - Math.abs(2 * u - 1))
  const top = at(c) + 1.1
  const middle = [
    [c, at(c)],
    [c + 0.001, top],
    [c + 0.12, top],
    [c + 0.121, at(c + 0.12)],
  ]
  return [[0, low], ...(i % 2 ? [[0.5, at(0.5)]] : middle), [0.999, low]].map(([u, y]) => [from + u * wide, y])
}).flat()
const sunline = (t) => {
  const i = clamp(
    outline.findIndex(([at]) => at >= t),
    1,
    outline.length - 1,
  )
  const [a, b] = [outline[i - 1], outline[i]]
  return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0])
}
// A front in two parts, dark below that line and bright above it.
function shaded(kit, at, { w, y, turn, index, along, i }, low, high, f) {
  const cuts = [0, ...outline.map(([t]) => t - along).filter((t) => t > 0 && t < w), w]
  const normal = [-Math.sin(turn), 0, Math.cos(turn)]
  const put = (u, h, tint) => {
    const v = (h - low) / (high - low)
    const c = tint ?? dim(washes[i], 0.7 + 0.3 * v)
    return kit.vertex(at(u - w / 2, h, f), normal, c, 0.002 + index * 0.25 + (0.246 * u) / w, 0.002 + 0.996 * v)
  }
  const quad = (a, b, c, d) => kit.index.push(a, b, c, a, c, d)
  for (let n = 1; n < cuts.length; n++) {
    const [a, b] = [cuts[n - 1], cuts[n]]
    const [p, q] = [a + 1e-3, b - 1e-3].map((u) => clamp(sunline(along + u) - y, low, high))
    quad(put(a, low), put(b, low), put(b, q), put(a, p))
    quad(put(a, p, washes[i]), put(b, q, washes[i]), put(b, high, washes[i]), put(a, high, washes[i]))
  }
}

function house(k, one) {
  const { x, y, z, high, turn, w, d, i } = one
  const at = frame(x, y, z, turn)
  const f = 0.1 * high + 0.5,
    back = f - d,
    foot = -14.6,
    half = w / 2
  shaded(k.house, at, one, foot, -0.3, f)
  k.stone.face(at(-half, -26, f), at(half, -26, f), at(half, foot, f), at(-half, foot, f), dim(granite), 0, 0, w / 3, 4)
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [f, back] : [back, f]
    const e = s * half
    k.solid.face(
      at(e, -26, a),
      at(e, -26, b),
      at(e, -0.3, b),
      at(e, -0.3, a),
      walls[i],
      0,
      0,
      1,
      1,
      shade(walls[i], 0.5),
    )
  }
  // The last one shows its side to the start.
  const e = half + 0.03
  if (i === row.length - 1)
    front(k.house, 2, at(e, foot, f), at(e, foot, back), at(e, -0.7, back), at(e, -0.7, f), washes[i])
  // The letter stands on the cornice, between pine cones of glazed clay.
  const ledge = 0.2 * high + 1
  k.solid.block(at(0, -0.32, f + 0.35 - ledge / 2), [w + 0.24, 0.32, ledge], turn, lime)
  k.solid.block(at(0, -0.62, f + 0.1 - ledge / 2), [w + 0.1, 0.3, ledge], turn, shade(lime, 0.85))
  const cone = [0, 0.24, 0.2, 0.24, 0.24, 0.1, 0.34, 0.1, 0.46, 0.23, 0.64, 0.27, 0.9, 0.19, 1.12, 0.07, 1.2, 0.01]
  for (const s of [-1, 1]) lathe(k.solid, frame(...at(s * (half - 0.3), 0, f + 0.05)), cone, glazed, 9)
  // The roof behind it.
  const paint = roofPaint(40 + i, 1.05)
  const eave = f - ledge + 0.4,
    mid = (eave + back) / 2,
    top = 2.6
  const ridge = [at(half, top, mid), at(-half, top, mid)]
  slope(k.roof, at(-half, -0.1, eave), at(half, -0.1, eave), ...ridge, paint, i)
  slope(k.roof, at(half, -0.1, back), at(-half, -0.1, back), ridge[1], ridge[0], paint, i + 9)
  for (const [s, a, b] of [
    [half, eave, back],
    [-half, back, eave],
  ])
    k.solid.face(at(s, -0.3, a), at(s, -0.3, b), at(s, top, mid), at(s, top, mid), walls[i])
  // Struts hold it against the wind.
  for (const s of [-0.22 * high, 0.22 * high])
    k.solid.tube([at(s, 0.62 * high, 0), at(s, 1.9, mid + 1.4)], 0.07, iron, 5)
  chimney(k, at(stacks[i] * w, top - 0.6, mid), turn, 1.6, true)
}
export const houses = (k) => row.forEach((one) => house(k, one))

// Where other houses may stand, and how high they may rise without hiding the name.
export function room(x, z, w) {
  if (z > -5 - 0.3 * w || (Math.abs(x) < 9 && z > -16)) return false
  return row.every((one) => {
    const [dx, dz] = [x - one.x, z - one.z]
    const c = Math.cos(one.turn),
      s = Math.sin(one.turn)
    const [i, j] = [dx * c + dz * s, dz * c - dx * s]
    return Math.abs(i) > (one.w + w) / 2 + 0.4 || j < -17 || j > 9.5
  })
}
const [ex, ey, ez] = opening.wide.eye
export const ceiling = (x, z) => {
  const away = Math.hypot(x - ex, z - ez)
  return ey - 1.6 - away * 0.235 + 14 * smooth(66, 110, away)
}
// The same for the walls along the lane. On the right one looks through the gate down
// into the lane.
export const lookout = (x, z) => ceiling(x, z) - (x > 0 ? 3.2 : 0.6)
// What stands in front of the row lies in the same shade.
const plain = (tint) => tint
export const tone = (x, z) => (x < -2 && Math.hypot(x, z) < 58 ? dim : plain)
