import * as T from 'three/webgpu'
import { Batch } from './geometry.js'
import { rnd } from './utils.js'

const hues = new Map()
const swatch = new T.Color()
// Linear RGB of a paint, darker or lighter by k.
export function hue(hex, k = 1) {
  if (!hues.has(hex)) hues.set(hex, swatch.set(hex).toArray())
  const [r, g, b] = hues.get(hex)
  return [r * k, g * k, b * k]
}
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const lerp = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
export const up = ([x, y, z], h) => [x, y + h, z]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}

// A handful of weathered boulders: spheres dented by low noise and cut by a few
// flat faces, as frost splits granite.
function boulder(seed, detail) {
  const t = (1 + Math.sqrt(5)) / 2
  let points = [
    [-1, t, 0],
    [1, t, 0],
    [-1, -t, 0],
    [1, -t, 0],
    [0, -1, t],
    [0, 1, t],
    [0, -1, -t],
    [0, 1, -t],
    [t, 0, -1],
    [t, 0, 1],
    [-t, 0, -1],
    [-t, 0, 1],
  ].map(unit)
  let faces = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ]
  for (let i = 0; i < detail; i++) {
    const middle = new Map()
    const mid = (a, b) => {
      const key = a < b ? a * 9999 + b : b * 9999 + a
      if (!middle.has(key)) middle.set(key, points.push(unit(add(points[a], points[b]))) - 1)
      return middle.get(key)
    }
    faces = faces.flatMap(([a, b, c]) => {
      const x = mid(a, b),
        y = mid(b, c),
        z = mid(c, a)
      return [
        [a, x, z],
        [b, y, x],
        [c, z, y],
        [x, y, z],
      ]
    })
  }
  const cuts = Array.from({ length: 11 }, (_, i) => {
    const a = i * 2.4 + rnd(seed, i, 1) * 1.6,
      y = rnd(seed, i, 2) * 1.7 - 0.55
    return [unit([Math.cos(a), y, Math.sin(a)]), 0.6 + 0.24 * rnd(seed, i, 3)]
  })
  const o = seed * 1.7
  points = points.map(([x, y, z]) => {
    const swell =
      1.06 +
      0.12 * Math.sin(2.3 * x + o) * Math.sin(2.9 * y + 1.3 * o) +
      0.1 * Math.sin(3.1 * z - o) * Math.cos(2.2 * x + 0.7 * o)
    let p = [x * swell, y * swell, z * swell]
    for (const [n, d] of cuts) {
      const beyond = p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - d
      if (beyond > 0) p = add(p, n, -beyond * 0.96)
    }
    return p
  })
  const normals = points.map(() => [0, 0, 0])
  for (const [a, b, c] of faces) {
    const n = cross(add(points[b], points[a], -1), add(points[c], points[a], -1))
    for (const i of [a, b, c]) normals[i] = add(normals[i], n)
  }
  return { points, normals: normals.map(unit), index: faces.flat() }
}
const boulders = [1, 2].map((detail) => Array.from({ length: 9 }, (_, i) => boulder(i + 3, detail)))

// Adds the shapes of the countryside to the plain batch. Colours are linear RGB.
export class Kit extends Batch {
  vertex(p, n, c, u, v) {
    this.pos.push(p[0], p[1], p[2])
    this.normals.push(n[0], n[1], n[2])
    this.rgb.push(c[0], c[1], c[2])
    this.uv.push(u, v)
    return this.pos.length / 3 - 1
  }
  // A flat face with its own corner colours and texture coordinates.
  face(a, b, c, d, tint, u0 = 0, v0 = 0, u1 = 1, v1 = 1, low = tint) {
    const n = unit(cross(add(b, a, -1), add(c, a, -1)))
    const i = this.vertex(a, n, low, u0, v0)
    this.vertex(b, n, low, u1, v0)
    this.vertex(c, n, tint, u1, v1)
    this.vertex(d, n, tint, u0, v1)
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  // Rows of points with shared, smoothed normals. `info(i, j)` gives colour and uv.
  sheet(rows, info, flip = false) {
    const h = rows.length,
      w = rows[0].length
    const first = this.pos.length / 3
    for (let i = 0; i < h; i++)
      for (let j = 0; j < w; j++) {
        const across = add(rows[i][Math.min(j + 1, w - 1)], rows[i][Math.max(j - 1, 0)], -1)
        const ahead = add(rows[Math.min(i + 1, h - 1)][j], rows[Math.max(i - 1, 0)][j], -1)
        let n = cross(across, ahead)
        if (flip) n = [-n[0], -n[1], -n[2]]
        const [c, u, v] = info(i, j)
        this.vertex(rows[i][j], unit(n), c, u, v)
      }
    for (let i = 1; i < h; i++)
      for (let j = 1; j < w; j++) {
        const o = first + i * w + j
        if (flip) this.index.push(o - w - 1, o - 1, o - w, o - w, o - 1, o)
        else this.index.push(o - w - 1, o - w, o - 1, o - w, o, o - 1)
      }
  }
  rock(x, y, z, [rx, ry, rz], turn, seed, tint, fine = true) {
    const form = boulders[fine ? 1 : 0][Math.abs(seed) % 9]
    const first = this.pos.length / 3
    const cs = Math.cos(turn),
      sn = Math.sin(turn)
    for (let i = 0; i < form.points.length; i++) {
      const p = form.points[i],
        n = form.normals[i]
      const px = p[0] * rx,
        pz = p[2] * rz
      const nx = n[0] / rx,
        ny = n[1] / ry,
        nz = n[2] / rz
      const l = Math.hypot(nx, ny, nz)
      // Darker towards the ground, where moss and shade gather.
      const k = 0.62 + 0.38 * Math.min(1, Math.max(0, p[1] * 0.9 + 0.75))
      this.vertex(
        [x + px * cs - pz * sn, y + p[1] * ry, z + px * sn + pz * cs],
        [(nx * cs - nz * sn) / l, ny / l, (nx * sn + nz * cs) / l],
        [tint[0] * k, tint[1] * k, tint[2] * k],
        0,
        0,
      )
    }
    for (const i of form.index) this.index.push(first + i)
  }
  // A bent round bar: ropes, roots, trunks, posts. `wide` is a radius or a list.
  tube(path, wide, tint, sides = 6, u = 1, v = 1, v0 = 0) {
    const first = this.pos.length / 3
    let side = null
    for (let i = 0; i < path.length; i++) {
      const dir = unit(add(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)], -1))
      if (!side) side = unit(cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
      side = unit(add(side, dir, -(side[0] * dir[0] + side[1] * dir[1] + side[2] * dir[2])))
      const other = cross(dir, side)
      const r = Array.isArray(wide) ? wide[i] : wide
      const c = Array.isArray(tint[0]) ? tint[i] : tint
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2
        const n = add(
          [side[0] * Math.cos(a), side[1] * Math.cos(a), side[2] * Math.cos(a)],
          other,
          Math.sin(a),
        )
        this.vertex(add(path[i], n, r), n, c, (j / sides) * u, v0 + (i / (path.length - 1)) * v)
        if (i && j) {
          const o = first + i * (sides + 1) + j
          this.index.push(o - 1, o - sides - 2, o, o, o - sides - 2, o - sides - 1)
        }
      }
    }
  }
  // For things that move on their own: sails, boats, the train.
  geometry() {
    const g = new T.BufferGeometry()
    for (const [name, values, size] of [
      ['position', this.pos, 3],
      ['normal', this.normals, 3],
      ['color', this.rgb, 3],
      ['uv', this.uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(values, size))
    g.setIndex(this.index)
    return g
  }
  // A slab laid on four corners, so that cap stones follow the slope of a wall.
  slab(foot, high, tint, scale = 2.6) {
    const top = foot.map((p) => up(p, high))
    const size = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2]) / scale
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.face(foot[i], foot[j], top[j], top[i], tint, 0, 0, size(foot[i], foot[j]), high / scale)
    }
    this.face(...top, tint, 0, 0, size(foot[0], foot[1]), size(foot[1], foot[2]))
  }
  // A squared block with texture in true size. Origin in the middle of its base.
  block([x, y, z], [w, h, d], turn, tint, scale = 1.6, low = tint) {
    const cs = Math.cos(turn),
      sn = Math.sin(turn)
    const at = (i, j, k) => [
      x + i * w * 0.5 * cs - k * d * 0.5 * sn,
      y + j * h,
      z + i * w * 0.5 * sn + k * d * 0.5 * cs,
    ]
    const s = (v) => v / scale
    this.face(at(-1, 0, 1), at(1, 0, 1), at(1, 1, 1), at(-1, 1, 1), tint, 0, 0, s(w), s(h), low)
    this.face(at(1, 0, -1), at(-1, 0, -1), at(-1, 1, -1), at(1, 1, -1), tint, 0, 0, s(w), s(h), low)
    this.face(at(1, 0, 1), at(1, 0, -1), at(1, 1, -1), at(1, 1, 1), tint, 0, 0, s(d), s(h), low)
    this.face(at(-1, 0, -1), at(-1, 0, 1), at(-1, 1, 1), at(-1, 1, -1), tint, 0, 0, s(d), s(h), low)
    this.face(at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), tint, 0, 0, s(w), s(d))
  }
}
