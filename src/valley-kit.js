import * as T from 'three/webgpu'
import {
  Fn,
  abs,
  attribute,
  cameraPosition,
  clamp as limit,
  dFdx,
  dFdy,
  dot,
  faceDirection,
  fwidth,
  length,
  max,
  mix,
  normalLocal,
  normalView,
  normalWorld,
  normalize,
  positionLocal,
  positionView,
  positionWorld,
  pow,
  sin,
  smoothstep,
  texture,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { Batch, paint } from './geometry.js'
import { air } from './valley-air.js'
import { settled } from './valley-far.js'
import { rnd } from './valley-land.js'
import { glows } from './rush.js'
import { puddleMaterial } from './puddles.js'
import groundArt from './art/valley/ground.avif'
import corkArt from './art/valley/cork.avif'
import vineArt from './art/valley/vines.avif'
import villageArt from './art/valley/village.avif'
import townArt from './art/stone.avif'
import peopleArt from './art/supporters.avif'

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

// Banners and boards of the race: port wine, cream and gold. The first strip
// closes the course, then the common one, then one per stretch.
const strips = [
  'CHEGADA',
  'VALE DO DOURO',
  'MOINHOS',
  'SOBREIRAL',
  'SOCALCOS',
  'ALDEIA',
  'CAIS',
  'DESCIDA  ·  DOURO',
]
export const strip = (name) => {
  const i = Math.max(0, strips.indexOf(name))
  return [1 - (i + 0.97) / 16, 1 - (i + 0.03) / 16]
}
// Below the strips lies the sail that hangs over the finish.
const boards = () =>
  paint(1024, 2048, (c, w) => {
    c.textAlign = 'center'
    c.fillStyle = '#f3e7cc'
    c.fillRect(0, 1024, w, 1024)
    for (let i = 1; i < 8; i++) {
      c.fillStyle = i % 2 ? '#e4d3ae' : '#eadbb9'
      c.fillRect(i * 128 - 2, 1024, 4, 1024)
    }
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 16; x++) {
        c.fillStyle = (x + y) % 2 ? '#1c1a1a' : '#f8f0de'
        c.fillRect(x * 64, 1024 + 852 + y * 58, 64, 58)
      }
    c.fillStyle = '#6f1730'
    c.fillRect(0, 1024 + 846, w, 8)
    c.fillRect(0, 1024, w, 26)
    c.font = 'italic 900 232px Barlow, sans-serif'
    c.fillText('CHEGADA', 512, 1024 + 790, 960)
    // A bunch of grapes with its leaf, the mark of the valley.
    for (let y = 0; y < 5; y++)
      for (let x = 0; x <= 4 - y; x++) {
        c.beginPath()
        c.arc(512 + (x - (4 - y) / 2) * 78, 1024 + 228 + y * 68, 41, 0, 7)
        c.fillStyle = (x + y) % 2 ? '#6f1730' : '#8a2341'
        c.fill()
        c.beginPath()
        c.arc(500 + (x - (4 - y) / 2) * 78, 1024 + 214 + y * 68, 10, 0, 7)
        c.fillStyle = '#c77c90'
        c.fill()
      }
    c.fillStyle = '#d99a2b'
    c.beginPath()
    c.moveTo(512, 1024 + 190)
    c.bezierCurveTo(560, 1024 + 60, 700, 1024 + 50, 742, 1024 + 120)
    c.bezierCurveTo(690, 1024 + 190, 590, 1024 + 210, 512, 1024 + 190)
    c.fill()
    c.strokeStyle = '#7a5a2a'
    c.lineWidth = 14
    c.beginPath()
    c.moveTo(512, 1024 + 200)
    c.quadraticCurveTo(500, 1024 + 120, 440, 1024 + 80)
    c.stroke()
    for (const [i, word] of strips.entries()) {
      const pale = i === 0 || i === 7
      c.fillStyle = pale ? '#f6ecd4' : '#6f1730'
      c.fillRect(0, i * 128, w, 128)
      c.fillStyle = pale ? '#6f1730' : '#e6b04a'
      c.fillRect(0, i * 128 + 7, w, 5)
      c.fillRect(0, i * 128 + 116, w, 5)
      c.fillStyle = pale ? '#6f1730' : '#fbf1dc'
      c.font = 'italic 900 ' + (i === 0 ? 92 : 82) + 'px Barlow, sans-serif'
      c.fillText(word, 512, i * 128 + (i === 0 ? 96 : 93), 760)
      if (i) continue
      for (let y = 0; y < 5; y++)
        for (let x = 0; x < 6; x++)
          if ((x + y) % 2) for (const at of [6, 886]) c.fillRect(at + x * 22, 14 + y * 20, 22, 20)
    }
  })
// Blue and white tiles, sixteen to a picture: a quartered rose with corner leaves.
const azulejo = () => {
  const map = paint(256, 256, (c) => {
    c.fillStyle = '#eef0ea'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(128, 128)
      c.rotate((i * Math.PI) / 2)
      c.fillStyle = '#1d4aa0'
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(18, -40, 60, -46, 58, -92)
      c.bezierCurveTo(34, -78, 10, -70, 0, -100)
      c.bezierCurveTo(-10, -70, -34, -78, -58, -92)
      c.bezierCurveTo(-60, -46, -18, -40, 0, 0)
      c.fill()
      c.fillStyle = '#5b8bd0'
      c.beginPath()
      c.arc(0, -58, 11, 0, 7)
      c.fill()
      c.fillStyle = '#17387f'
      c.beginPath()
      c.moveTo(128, -128)
      c.bezierCurveTo(74, -124, 62, -104, 66, -66)
      c.bezierCurveTo(104, -62, 124, -74, 128, -128)
      c.fill()
      c.restore()
    }
    c.fillStyle = '#e2ab3d'
    c.beginPath()
    c.arc(128, 128, 15, 0, 7)
    c.fill()
    c.strokeStyle = '#c9ccc4'
    c.lineWidth = 3
    c.strokeRect(1, 1, 254, 254)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
// Hollow clay tiles in rows, light on their backs and dark in the channels.
const clay = () => {
  const map = paint(256, 256, (c) => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 8; x++) {
        const k = 0.78 + 0.34 * rnd(x, y, 31)
        const g = c.createLinearGradient(x * 32, 0, x * 32 + 32, 0)
        const tone = (f) =>
          'rgb(' + [196, 104, 66].map((v) => Math.min(255, Math.round(v * k * f))).join() + ')'
        g.addColorStop(0, tone(0.36))
        g.addColorStop(0.28, tone(0.86))
        g.addColorStop(0.55, tone(1.12))
        g.addColorStop(0.86, tone(0.72))
        g.addColorStop(1, tone(0.36))
        c.fillStyle = g
        c.fillRect(x * 32, y * 64, 32, 64)
        c.fillStyle = 'rgba(38, 16, 10, 0.55)'
        c.fillRect(x * 32, y * 64 + 58, 32, 6)
      }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

// The surface tilts where its picture gets lighter or darker, which is enough
// relief for gravel, slate and bark under a low sun.
const relief = (color, depth) => {
  const height = dot(color, vec3(0.33, 0.5, 0.17)).mul(depth)
  const sx = dFdx(positionView),
    sy = dFdy(positionView)
  const r1 = sy.cross(normalView),
    r2 = normalView.cross(sx)
  const det = sx.dot(r1).mul(faceDirection)
  const tilt = r1
    .mul(dFdx(height))
    .add(r2.mul(dFdy(height)))
    .mul(det.sign())
  const near = smoothstep(55, 12, length(positionView))
  return normalize(det.abs().mul(normalView).sub(tilt.mul(near)))
}

export async function materials(grain) {
  const loader = new T.TextureLoader()
  const load = async (url) => {
    const map = await loader.loadAsync(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  const [soil, cork, vine, village, town, crowd] = await Promise.all(
    [groundArt, corkArt, vineArt, villageArt, townArt, peopleArt].map(load),
  )
  // The painted row of vines goes on for ever.
  vine.wrapS = T.RepeatWrapping
  const quarter = (map, x, y, wrap = T.RepeatWrapping) => {
    const size = map.image.width / 2
    const tile = paint(640, 640, (c) =>
      c.drawImage(map.image, x * size, y * size, size, size, 0, 0, 640, 640),
    )
    tile.wrapS = tile.wrapT = wrap
    return tile
  }
  const gravel = quarter(soil, 0, 0),
    granite = quarter(soil, 1, 0),
    straw = quarter(soil, 0, 1),
    schist = quarter(soil, 1, 1)
  const paving = quarter(town, 0, 0, T.MirroredRepeatWrapping),
    pine = quarter(town, 1, 1, T.MirroredRepeatWrapping)
  soil.dispose()
  town.dispose()

  const lit = (options = {}) => {
    const material = new T.MeshLambertNodeMaterial({ vertexColors: true, side: T.DoubleSide, ...options })
    material.positionNode = settled(positionLocal)
    return material
  }
  const surfaced = (map, depth, glow = 1) => {
    const material = lit()
    const color = texture(map, uv()).rgb.mul(glow).toVar()
    material.colorNode = vec4(color, 1)
    material.normalNode = relief(color, depth)
    return material
  }

  // Trail, straw, bare rock and leaf litter grow into each other. The red and
  // green texture coordinates say how much rock and how much trail there is.
  const earth = lit()
  {
    const at = positionWorld.xz
    const share = uv()
    const color = Fn(() => {
      const patch = texture(grain, at.div(17)).r
      const bits = texture(grain, at.div(2.6)).b
      const loose = patch.mul(0.9).add(bits.mul(0.35)).sub(0.62)
      const path = texture(gravel, at.div(2.3)).rgb
      const grass = texture(straw, at.div(2.9).add(patch.mul(0.12))).rgb
      const rock = texture(granite, at.div(3.1)).rgb
      const c = mix(grass, path, smoothstep(0.38, 0.62, share.y.add(loose.mul(0.8)))).toVar()
      c.assign(mix(c, rock, smoothstep(0.42, 0.58, share.x.add(loose.mul(0.9)))))
      return c.mul(patch.mul(0.5).add(0.76))
    })().toVar()
    earth.colorNode = vec4(color, 1)
    earth.normalNode = relief(color, 0.055)
  }
  // Granite is mapped from three sides, so boulders need no coordinates.
  const rock = lit()
  {
    const p = positionWorld.div(2.4)
    const share = pow(normalWorld.abs(), vec3(4)).toVar()
    const grit = texture(granite, p.zy)
      .rgb.mul(share.x)
      .add(texture(granite, p.xz).rgb.mul(share.y))
      .add(texture(granite, p.xy).rgb.mul(share.z))
      .div(share.x.add(share.y).add(share.z))
    // Rain has streaked the old faces. Lift the speckle towards its mean tone.
    const old = texture(grain, vec2(positionWorld.x.add(positionWorld.z).div(5), positionWorld.y.div(13))).r
    const color = mix(grit, vec3(0.36, 0.34, 0.31), 0.42)
      .mul(old.mul(0.9).add(0.72))
      .toVar()
    rock.colorNode = vec4(color, 1)
    rock.normalNode = relief(color, 0.06)
  }
  // Limewash with rain streaks and a little sunlight gathered in its bumps.
  const lime = lit()
  {
    const p = positionWorld
    const stain = texture(grain, vec2(p.x.add(p.z).div(3.1), p.y.div(9))).r
    const bits = texture(grain, vec2(p.x.add(p.z).div(1.3), p.y.div(1.3))).b
    lime.colorNode = vec4(vec3(1).mul(stain.mul(0.34).add(0.74)).mul(bits.mul(0.12).add(0.92)), 1)
  }

  // Sailcloth and flags: the sun shines through from behind.
  const canvas = lit()
  {
    const ray = normalize(positionWorld.sub(cameraPosition))
    const through = pow(max(dot(ray, air.sun), 0), 2).mul(air.shine)
    canvas.emissiveNode = attribute('color', 'vec3').mul(through.mul(0.6).add(0.05))
  }

  // Painted leaves and people carry their own light. Their outline is measured
  // against the pixel, or thin leaves would vanish in the distance.
  const cutout = (map, sway = 0, sheer = 0, crown = false, tone = (rgb) => rgb) => {
    const material = new T.MeshBasicNodeMaterial({
      map,
      vertexColors: true,
      side: T.DoubleSide,
      alphaTest: 0.5,
      alphaToCoverage: true,
    })
    const local = positionLocal
    if (sway) {
      const gust = sin(air.clock.mul(1.7).add(local.x.mul(0.35)).add(local.z.mul(0.27)))
      const free = uv().y
      material.positionNode = settled(
        local.add(vec3(gust.mul(free).mul(sway), 0, gust.mul(free).mul(sway * 0.6))),
      )
    } else material.positionNode = settled(local)
    const image = texture(map, uv())
    const size = vec2(map.image.width, map.image.height)
    const blur = max(
      length(fwidth(uv().mul(size)))
        .mul(0.5)
        .log2(),
      0,
    )
    const ray = normalize(positionWorld.sub(cameraPosition))
    // A bough seen edge-on would turn into a dark splinter.
    const broad = crown ? smoothstep(0.1, 0.34, abs(dot(ray, varying(normalLocal)))) : 1
    const cover = limit(image.a.mul(blur.mul(0.22).add(1)), 0, 1).mul(broad)
    // Leaves between the rider and the sun light up.
    const through = pow(max(dot(ray, air.sun), 0), 3)
      .mul(air.shine)
      .mul(sheer)
    // Around a cut-out the picture is black, which must not darken its rim.
    const paint = crown ? image.rgb.div(max(image.a, 0.3)) : image.rgb
    material.colorNode = vec4(tone(paint).mul(through.add(1)).mul(air.tintNode), cover)
    return material
  }
  // Boughs for the crowns near the rider, cut from the painted oak in ragged
  // outlines, so that no straight edge shows. The first is the top of the crown.
  const boughs = paint(1536, 1024, (c) => {
    const unit = cork.image.width / 700
    const cut = (x, y, w, h, [sx, sy, sw, sh], blobs) => {
      const layer = document.createElement('canvas')
      layer.width = w
      layer.height = h
      const d = layer.getContext('2d')
      d.drawImage(cork.image, sx * unit, sy * unit, sw * unit, sh * unit, 0, 0, w, h)
      d.globalCompositeOperation = 'destination-in'
      d.beginPath()
      for (const [u, v, r] of blobs) {
        d.moveTo(u + r, v)
        d.arc(u, v, r, 0, 7)
      }
      d.fill()
      c.drawImage(layer, x, y)
    }
    const fringe = Array.from({ length: 13 }, (_, i) => [
      40 + i * 79,
      330 + 46 * rnd(i, 21),
      76 + 34 * rnd(i, 22),
    ])
    cut(
      0,
      0,
      1024,
      512,
      [0, 0, 700, 350],
      [...fringe, ...[90, 270, 450, 620, 800, 950].map((u) => [u, 150, 250])],
    )
    const cloud = (seed) => [
      [256, 256, 176],
      ...Array.from({ length: 15 }, (_, i) => {
        const a = (i / 15) * 6.283,
          r = 34 + 34 * rnd(i, seed, 23)
        return [256 + Math.cos(a) * (236 - r), 256 + Math.sin(a) * (236 - r), r]
      }),
    ]
    cut(1024, 0, 512, 512, [115, 6, 230, 205], cloud(1))
    cut(0, 512, 512, 512, [442, 36, 245, 235], cloud(2))
    cut(512, 512, 512, 512, [482, 262, 212, 212], cloud(3))
    cut(1024, 512, 512, 512, [6, 150, 228, 236], cloud(4))
  })
  // Two strips cut from the cork oak: the bare red trunk and the rough grey bark.
  const bark = paint(256, 512, (c) => {
    const cut = (x, y, w, h, top) => {
      for (let i = 0; i < 2; i++) {
        c.save()
        c.translate(i ? 256 : 0, top)
        c.scale(i ? -1 : 1, 1)
        c.drawImage(cork.image, x, y, w, h, 0, 0, 128, 256)
        c.restore()
      }
    }
    cut(404, 640, 96, 150, 0)
    cut(412, 1180, 100, 340, 256)
  })
  bark.wrapS = T.RepeatWrapping

  const mats = {
    earth,
    rock,
    lime,
    schist: surfaced(schist, 0.075, vec3(1.62, 1.42, 1.24)),
    cobble: surfaced(paving, 0.05),
    timber: surfaced(pine, 0.016),
    bark: surfaced(bark, 0.05),
    house: lit({ map: village }),
    solid: lit(),
    tile: lit({ map: azulejo() }),
    roof: surfaced(clay(), 0.05),
    print: lit({ map: boards() }),
    cloth: canvas,
    glow: glows(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })),
    leaves: cutout(cork, 0.05, 0.35),
    boughs: cutout(boughs, 0.05, 0.35, true),
    // The same boughs in the grey green of olive leaves.
    olive: cutout(boughs, 0.05, 0.5, true, (rgb) =>
      pow(dot(rgb, vec3(0.35, 0.55, 0.1)), 0.72).mul(vec3(1.02, 1.1, 0.74)),
    ),
    vines: cutout(vine, 0.045, 0.75),
    people: cutout(crowd),
    puddle: puddleMaterial(),
  }
  return mats
}
