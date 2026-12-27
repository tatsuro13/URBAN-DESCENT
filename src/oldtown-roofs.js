import * as T from 'three/webgpu'
import { paint } from './geometry.js'
import { hue } from './kit.js'
import { rnd } from './utils.js'

// Roofs of round clay tiles. One picture shows 12 rows side by side and 8 tiles down the
// slope, so that a tile is 21 cm wide and 36 cm long.
const rows = 12,
  courses = 8
const across = rows * 0.21,
  along = courses * 0.36
const size = 512

const clay = ['#c8693f', '#b95732', '#d07a4c', '#a84d2f', '#c2623a', '#d98c5c', '#9c4a31', '#bd6a45']
// Rows run down the picture. Each tile is a half pipe that ends on top of the next one.
function tiles() {
  const w = size / rows,
    h = size / courses
  const map = paint(size, size, (c) => {
    c.fillStyle = '#8a4129'
    c.fillRect(0, 0, size, size)
    for (let j = courses; j >= -1; j--)
      for (let i = 0; i < rows; i++) {
        const row = (j + courses) % courses
        const r = (n) => rnd(i, row, n)
        // The ends of neighbours do not line up quite.
        const x = i * w,
          y = j * h + (r(1) - 0.5) * 7
        c.save()
        c.beginPath()
        c.moveTo(x, y - 12)
        c.lineTo(x + w, y - 12)
        c.lineTo(x + w, y + h)
        c.quadraticCurveTo(x + w / 2, y + h + 9, x, y + h)
        c.closePath()
        c.clip()
        c.fillStyle = clay[Math.floor(r(2) * clay.length)]
        c.fillRect(x, y - 14, w, h + 30)
        // Weather: soot towards the upper end, pale lichen here and there.
        const soot = c.createLinearGradient(0, y - 12, 0, y + h + 8)
        soot.addColorStop(0, `rgba(52,24,16,${0.3 + 0.25 * r(3)})`)
        soot.addColorStop(0.5, 'rgba(70,32,20,0)')
        soot.addColorStop(0.9, 'rgba(255,206,160,0.12)')
        soot.addColorStop(1, 'rgba(255,220,180,0.3)')
        c.fillStyle = soot
        c.fillRect(x, y - 14, w, h + 30)
        for (let n = 0; n < 9; n++) {
          const pale = r(20 + n) < 0.4
          c.fillStyle = pale
            ? `rgba(226,205,160,${0.05 + 0.16 * r(30 + n)})`
            : `rgba(58,30,22,${0.05 + 0.14 * r(30 + n)})`
          c.beginPath()
          c.ellipse(x + r(40 + n) * w, y + r(50 + n) * h, 1 + 5 * r(60 + n), 1 + 7 * r(70 + n), 0, 0, 7)
          c.fill()
        }
        // The hollow between two rows lies in the shade.
        const round = c.createLinearGradient(x, 0, x + w, 0)
        round.addColorStop(0, 'rgba(34,13,8,0.78)')
        round.addColorStop(0.16, 'rgba(48,19,11,0.3)')
        round.addColorStop(0.42, 'rgba(255,226,190,0.13)')
        round.addColorStop(0.62, 'rgba(255,226,190,0.08)')
        round.addColorStop(0.86, 'rgba(48,19,11,0.3)')
        round.addColorStop(1, 'rgba(34,13,8,0.78)')
        c.fillStyle = round
        c.fillRect(x, y - 14, w, h + 30)
        c.restore()
        // Its shadow on the tile below.
        c.strokeStyle = 'rgba(28,10,6,0.62)'
        c.lineWidth = 3.4
        c.beginPath()
        c.moveTo(x, y + h + 1.5)
        c.quadraticCurveTo(x + w / 2, y + h + 10.5, x + w, y + h + 1.5)
        c.stroke()
      }
  })
  const relief = paint(256, 256, (c) => {
    const data = c.createImageData(256, 256)
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const u = ((x / 256) * rows) % 1
        const v = ((y / 256) * courses) % 1
        const pipe = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2))
        const k = (y * 256 + x) * 4
        const value = 255 * (0.8 * pipe + 0.2 * v)
        data.data.set([value, value, value, 255], k)
      }
    c.putImageData(data, 0, 0)
  })
  relief.colorSpace = T.NoColorSpace
  for (const one of [map, relief]) {
    one.wrapS = one.wrapT = T.RepeatWrapping
    one.anisotropy = 8
  }
  return { map, relief }
}
export function roofing() {
  const { map, relief } = tiles()
  return new T.MeshPhongMaterial({
    map,
    bumpMap: relief,
    bumpScale: 1.6,
    vertexColors: true,
    side: T.DoubleSide,
    specular: 0x1c1512,
    shininess: 12,
  })
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
// One slope of a roof: its eave from `a` to `b`, seen from outside, and its upper edge
// from `d` to `c`. The rows of tiles run straight down to the eave.
export function slope(kit, a, b, c, d, tint, seed = 0) {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const l = Math.hypot(...e)
  const n = cross(e, [d[0] - a[0], d[1] - a[1], d[2] - a[2]])
  const m = Math.hypot(...n) || 1
  const normal = [n[0] / m, n[1] / m, n[2] / m]
  const shift = Math.floor(rnd(seed, 1, 9) * rows) / rows
  const at = (p) => {
    const v = [p[0] - a[0], p[1] - a[1], p[2] - a[2]]
    const u = (v[0] * e[0] + v[1] * e[1] + v[2] * e[2]) / l
    const h = Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - u * u))
    return kit.vertex(p, normal, tint, u / across + shift, h / along)
  }
  const i = [a, b, c, d].map(at)
  kit.index.push(i[0], i[1], i[2], i[0], i[2], i[3])
}
// Paints of whole roofs, laid over the picture: fresh, old, sooty, sunburnt.
const paints = [0xffffff, 0xf2d9c8, 0xd9b8a6, 0xffe6cf, 0xe9c3ac, 0xc9a99a, 0xffd9bd]
export const roofPaint = (seed, k = 1) =>
  hue(paints[Math.floor(rnd(seed, 2, 9) * paints.length)], k * (0.82 + 0.4 * rnd(seed, 3, 9)))

// A roof with four slopes over a rectangle `w` wide and `d` deep whose walls end at
// `y`. `at(i, j, k)` gives a point right of, above and in front of the middle. Without
// `back` it has no slope where nobody sees it. Tells how high the ridge is.
export function hip(kit, at, w, d, y, tint, { over = 0.4, pitch = 0.5, seed = 0, back = true } = {}) {
  const a = w / 2 + over,
    b = d / 2 + over
  const half = Math.min(a, b)
  const top = y + half * pitch,
    low = y - 0.1
  const [p, q] = [a - half, b - half]
  const corner = (i, k) => at(i * a, low, k * b)
  const ridge = (i, k) => at(i * p, top, k * q)
  slope(kit, corner(-1, 1), corner(1, 1), ridge(1, 1), ridge(-1, 1), tint, seed)
  slope(kit, corner(1, 1), corner(1, -1), ridge(1, -1), ridge(1, 1), tint, seed + 1)
  slope(kit, corner(-1, -1), corner(-1, 1), ridge(-1, 1), ridge(-1, -1), tint, seed + 2)
  if (back) slope(kit, corner(1, -1), corner(-1, -1), ridge(-1, -1), ridge(1, -1), tint, seed + 3)
  return top
}
// Two slopes. The ridge runs from the front to the back.
export function gable(kit, at, w, d, y, tint, { over = 0.4, pitch = 0.5, seed = 0 } = {}) {
  const a = w / 2 + over,
    b = d / 2 + 0.25
  const top = y + a * pitch,
    low = y - 0.1
  slope(kit, at(a, low, b), at(a, low, -b), at(0, top, -b), at(0, top, b), tint, seed)
  slope(kit, at(-a, low, -b), at(-a, low, b), at(0, top, b), at(0, top, -b), tint, seed + 1)
  return top
}
