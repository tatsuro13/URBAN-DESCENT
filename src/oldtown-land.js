import { route } from './courses/porto.js'
import { clamp, noise, profile, rnd, smooth } from './utils.js'

// The land that the start looks out over: an old town on a round hill, the river at its
// foot, the far bank and the sea. It is told as a bearing in degrees to the right of
// north and a distance from the start line. Arithmetic only.
export const water = -112
const deg = Math.PI / 180
export const place = (bearing, r) => [r * Math.sin(bearing * deg), -r * Math.cos(bearing * deg)]
export const polar = (x, z) => [Math.atan2(x, -z) / deg, Math.hypot(x, z)]

// Where the town ends at the river, and where the other bank begins. To the left the
// river opens into the sea, to the right it comes out of a gorge.
export const bend = 640,
  mouth = 13.5,
  corner = 7.5
export const quay = profile([
  [-90, 420],
  [-62, 455],
  [-40, 505],
  [-24, 535],
  [-8, 552],
  [3, 580],
  [9, 612],
  [mouth, bend],
])
// The other bank begins here at the river. Its coast turns away with the distance.
export const head = -23
export const coast = (r) => head + 11 * smooth(900, 2700, r)
export const shore = profile([
  [head, 960],
  [-19.5, 838],
  [-14, 770],
  [-6, 735],
  [1, 738],
  [corner, 780],
])
// Both sides of the gorge as bearings, by distance.
export const cliff = profile([
  [bend, mouth],
  [700, 16.6],
  [800, 19.2],
  [900, 20.6],
  [1100, 22],
  [1500, 23],
  [2700, 23.6],
])
export const bluff = profile([
  [760, corner],
  [830, 8.9],
  [900, 10],
  [1100, 13],
  [1500, 17.4],
  [2000, 20.6],
  [2700, 23.2],
])

// The lane as far as it can be seen from the start. Everything keeps clear of it.
const step = 2
const lane = Array.from({ length: 116 }, (_, i) => ({ ...route(i * step), s: i * step }))
export function nearest(x, z) {
  let best = Infinity,
    at = lane[0]
  for (const p of lane) {
    const d = (x - p.x) ** 2 + (z - p.z) ** 2
    if (d < best) {
      best = d
      at = p
    }
  }
  return { d: Math.sqrt(best), y: at.y, s: at.s }
}

const fall = profile([
  [0, -1],
  [6, -4.5],
  [18, -13],
  [44, -25],
  [70, -31],
  [100, -36],
  [150, -47],
  [200, -58],
  [270, -71],
  [350, -82],
  [440, -95],
])
const hill = (b, r, cb, cr, wide, long) => Math.exp(-(((b - cb) / wide) ** 2) - ((r - cr) / long) ** 2)
// The town's side of the river.
export function town(bearing, r) {
  const [x, z] = place(bearing, r)
  let y = fall(Math.min(r, 440))
  // A knoll to the left and a hollow to the right keep the slope from looking like a cone.
  y +=
    15 * hill(bearing, r, -35, 215, 12, 75) -
    9 * hill(bearing, r, 12, 215, 9, 80) +
    9 * hill(bearing, r, 42, 190, 16, 80)
  y += noise(x / 90, z / 90, 71) * 5 * smooth(60, 200, r)
  // Down to the street along the river.
  if (bearing < mouth) y += (water + 4.4 - y) * smooth(quay(bearing) - 210, quay(bearing) - 14, r)
  // The heights above the gorge.
  const high = water + 66 + 26 * smooth(900, 2200, r) + 8 * noise(x / 260, z / 260, 72)
  const back = r > 420 ? smooth(7, 20, bearing) * smooth(430, 760, r) : 0
  y += (high - y) * back
  if (r > bend - 60) {
    const edge = r < bend ? bearing - mouth + (bend - r) * 0.05 : bearing - cliff(r)
    const wide = edge * deg * r
    y = Math.min(y, water - 3 + 4 * smooth(-4, 2, wide) + 70 * smooth(2, 58, wide) ** 0.8)
  }
  // Around the lane the ground lies just below it.
  const { d, y: level, s } = nearest(x, z)
  if (d < 60 && r > 1) y += (level - (s < 16 ? 2.7 : 0.55) - y) * smooth(46, 15, d)
  return y
}
// The other side.
export function beyond(bearing, r) {
  const [x, z] = place(bearing, r)
  const inland = r - shore(clamp(bearing, head, corner))
  const side = (bearing - coast(r)) * deg * r
  const gorge = (bluff(r) - bearing) * deg * r
  let y = water + 4.2 + 26 * smooth(26, 190, inland) + 34 * smooth(150, 520, inland) + 28 * smooth(500, 1500, inland)
  y += noise(x / 210, z / 210, 73) * 11 * smooth(80, 400, inland)
  // Steep above the gorge, flat towards the sea.
  const cape = smooth(2, 60, gorge) ** 0.8 * smooth(230, 20, gorge) * smooth(1400, 900, r)
  y = Math.max(y, water + 4.2 + 66 * cape * smooth(0, 75, inland))
  y = water + 3 + (y - water - 3) * smooth(0, 330, side)
  return Math.min(y, water - 3 + 7.2 * smooth(-3, 3, Math.min(gorge, side + 4)) + 75 * smooth(3, 55, gorge))
}
export { clamp, noise, rnd, smooth }
