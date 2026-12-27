import * as T from 'three/webgpu'
import {
  Fn,
  attribute,
  cameraPosition,
  dot,
  float,
  length,
  max,
  mix,
  mrt,
  normalLocal,
  normalWorld,
  normalize,
  positionWorld,
  pow,
  pow3,
  pow4,
  reflect,
  smoothstep,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { clamp, rnd, smooth } from './utils.js'
import { kyoto } from './courses/kyoto.js'
import { air } from './kyoto-air.js'
import { heaven, mirrored, sparks, stars } from './kyoto-sky.js'
import { skyline } from './kyoto-city.js'
import { beside, centre, closed, cover, groveAt, hills, nearest, riverLine, seam, shore, yard } from './kyoto-land.js'

// Everything the rider sees but never reaches: the mountainside, the city in its
// basin, the river and the evening sky.

const { jumps, route, finishLine } = kyoto
const paint = (hex) => {
  const c = new T.Color(hex)
  return vec3(c.r, c.g, c.b)
}

// Four kinds of irregularity in one small tile: soft patches, tree crowns, fine
// grain and a random value per cell.
export async function speckle(pause) {
  const size = 256,
    cells = 24
  const data = new Uint8Array(size * size * 4)
  const wrap = (v, n) => ((v % n) + n) % n
  const soft = (x, y, n, seed) => {
    const i = Math.floor(x * n),
      j = Math.floor(y * n)
    const u = x * n - i,
      v = y * n - j
    const p = u * u * (3 - 2 * u),
      q = v * v * (3 - 2 * v)
    const at = (a, b) => rnd(wrap(i + a, n), wrap(j + b, n), seed)
    return (at(0, 0) * (1 - p) + at(1, 0) * p) * (1 - q) + (at(0, 1) * (1 - p) + at(1, 1) * p) * q
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size
      const patch = soft(u, v, 5, 1) * 0.5 + soft(u, v, 11, 2) * 0.3 + soft(u, v, 23, 3) * 0.2
      let best = 9,
        tone = 0
      const cx = u * cells,
        cy = v * cells
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const a = Math.floor(cx) + i,
            b = Math.floor(cy) + j
          const p = wrap(a, cells),
            q = wrap(b, cells)
          const d = Math.hypot(a + 0.15 + 0.7 * rnd(p, q, 5) - cx, b + 0.15 + 0.7 * rnd(p, q, 6) - cy)
          if (d < best) {
            best = d
            tone = rnd(p, q, 7)
          }
        }
      const k = (y * size + x) * 4
      data[k] = patch * 255
      data[k + 1] = clamp(1.05 - best * 1.25, 0, 1) * 255
      data[k + 2] = (soft(u, v, 64, 8) * 0.5 + rnd(x, y, 9) * 0.5) * 255
      data[k + 3] = tone * 255
      if (x === 0) await pause()
    }
  return tiled(data, size, size)
}
function tiled(data, w, h, color = T.NoColorSpace) {
  const map = new T.DataTexture(data, w, h)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.colorSpace = color
  map.needsUpdate = true
  return map
}

// ---------------------------------------------------------------------- city

// A few blocks of the city from above, 240 m of streets and grey roofs. Alpha
// holds the windows and street lamps that light up in the evening.
const tract = 240
async function blocks(pause) {
  const size = 1024,
    m = size / tract
  const layer = async (draw) => {
    const c = document.createElement('canvas')
    c.width = c.height = size
    const pen = c.getContext('2d', { willReadFrequently: true })
    await draw(pen)
    await pause(true)
    return pen.getImageData(0, 0, size, size).data
  }
  const roofs = []
  for (let by = 0; by < 4; by++)
    for (let bx = 0; bx < 3; bx++) {
      const x0 = bx * 80 + 3,
        y0 = by * 60 + 2.5
      // Two rows of deep, narrow houses back to back in every block.
      for (let row = 0; row < 2; row++) {
        let x = x0,
          i = 0
        while (x < x0 + 73) {
          const r = (n) => rnd(bx * 40 + i, by * 9 + row, 610 + n)
          const w = Math.min(x0 + 74 - x, 5.5 + 7 * r(1) ** 1.6 + (r(2) > 0.92 ? 9 : 0))
          const d = 13 + 11 * r(3)
          const y = row ? y0 + 55 - d : y0
          roofs.push([x, y, w - 0.4, d, r(4), r(5), row])
          x += w
          i++
        }
      }
    }
  const colour = await layer(async (c) => {
    c.fillStyle = '#3a3d3a'
    c.fillRect(0, 0, size, size)
    for (let i = 0; i < 1500; i++) {
      const g = rnd(i, 1, 640)
      c.fillStyle = g < 0.55 ? '#39452e' : g < 0.75 ? '#4a5230' : g < 0.88 ? '#8a5a2c' : '#8c3b22'
      c.beginPath()
      c.arc(rnd(i, 2, 640) * size, rnd(i, 3, 640) * size, (1 + 2.2 * rnd(i, 4, 640)) * m * 0.7, 0, 7)
      c.fill()
      if (i % 500 === 499) await pause(true)
    }
    for (let bx = 0; bx <= 3; bx++) {
      c.fillStyle = '#56565a'
      c.fillRect((bx * 80 - 2.5) * m, 0, 5 * m, size)
    }
    for (let by = 0; by <= 4; by++) {
      c.fillStyle = '#525257'
      c.fillRect(0, (by * 60 - 2) * m, size, 4 * m)
    }
    for (const [x, y, w, d, a, b, row] of roofs) {
      const modern = a > 0.86
      const k = 0.72 + 0.5 * b
      const tone = (r, g, bl, f) => 'rgb(' + [r, g, bl].map((v) => Math.min(255, Math.round(v * k * f))).join() + ')'
      if (modern) {
        c.fillStyle = tone(142, 138, 132, 1)
        c.fillRect(x * m, y * m, w * m, d * m)
        c.fillStyle = tone(110, 110, 112, 1)
        c.fillRect((x + w * 0.55) * m, (y + d * 0.3) * m, w * 0.3 * m, d * 0.2 * m)
        continue
      }
      // The front house with its ridge along the street, then the wings behind.
      const front = d * (0.42 + 0.16 * a)
      const parts = [
        [y + (row ? d - front : 0), front],
        [y + (row ? 0 : front + 1), d - front - 1],
      ]
      for (const [py, pd] of parts) {
        c.fillStyle = tone(112, 116, 124, 0.8)
        c.fillRect(x * m, py * m, w * m, pd * 0.5 * m)
        c.fillStyle = tone(112, 116, 124, 1.16)
        c.fillRect(x * m, (py + pd * 0.5) * m, w * m, pd * 0.5 * m)
        c.fillStyle = tone(74, 76, 84, 1)
        c.fillRect(x * m, (py + pd * 0.5 - 0.25) * m, w * m, 0.5 * m)
        c.fillStyle = 'rgba(20, 20, 26, 0.5)'
        c.fillRect(x * m, (py + pd - 0.5) * m, w * m, 0.5 * m)
        c.fillRect((x + w - 0.3) * m, py * m, 0.3 * m, pd * m)
      }
    }
  })
  await pause()
  const light = await layer((c) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, size, size)
    const dot = (x, y, r, v) => {
      const g = c.createRadialGradient(x * m, y * m, 0, x * m, y * m, r * m)
      g.addColorStop(0, 'rgba(255,255,255,' + v + ')')
      g.addColorStop(0.35, 'rgba(255,255,255,' + v * 0.4 + ')')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g
      c.fillRect((x - r) * m, (y - r) * m, 2 * r * m, 2 * r * m)
    }
    for (let i = 0; i < 10; i++)
      for (let k = 0; k < 4; k++) {
        dot(((i + 0.5) * tract) / 10, k * 60 + 1, 5, 0.75)
        if (k < 3) dot(k * 80 + 1.4, ((i + 0.5) * tract) / 10, 5, 0.9)
      }
    for (const [x, y, w, d, a, b, row] of roofs)
      if (b > 0.45) dot(x + w * a, row ? y + d + 0.4 : y - 0.4, 2.4, 0.95)
  })
  await pause()
  const data = new Uint8Array(colour)
  for (let i = 0; i < size * size; i++) data[i * 4 + 3] = light[i * 4]
  return tiled(data, size, size, T.SRGBColorSpace)
}

// ------------------------------------------------------------------ the land

// Beside the lane the course brings its own ground. The wide grid cannot follow
// it, so it ducks below the lowest place nearby.
const pits = jumps.map(({ lip, gap }) => [lip - 22, lip + gap + 22])
function under(x, z, y) {
  // The hall at the start reaches back over the first rows of it.
  if (z > 0 && z < 22 && Math.abs(x) < 17) return Math.min(y, -4)
  if (x < -90 || x > 240 || z > 6 || z < -2885 - yard) return y
  const { s, n } = nearest(x, z)
  const k = n < 0 ? -1 : 1,
    away = Math.abs(n)
  const inside = closed(s, k) && away < centre(s, k)
  if (away > seam && !inside) return y
  const pit = pits.some(([a, b]) => s > a && s < b)
  let low = y
  for (const d of pit ? [-18, -9, 0, 9, 18] : [-9, 0, 9]) {
    const at = clamp(s + d, 0, finishLine + 39)
    low = Math.min(low, beside(at, k, Math.max(0, away - route(at).w))[1])
  }
  return low - 3.5 * (inside ? 1 : smooth(seam, 32, away))
}

async function country(pause) {
  const xs = [],
    zs = []
  for (let i = -76; i <= 80; i++) {
    const t = i / 78
    xs.push(70 + 4300 * (0.2 * t + 0.8 * t * t * t))
  }
  for (let z = 420; z > -6200; z -= z > -3000 ? 15 : 15 + (-3000 - z) * 0.08) zs.push(z)
  const w = xs.length,
    h = zs.length
  const pos = new Float32Array(w * h * 3),
    normals = new Float32Array(w * h * 3),
    share = new Float32Array(w * h * 4)
  const height = new Float32Array(w * h),
    banks = new Array(w * h)
  for (let j = 0; j < h; j++) {
    await pause()
    for (let i = 0; i < w; i++) {
      const x = xs[i],
        z = zs[j]
      const wet = z < -2360 || Math.abs(x) > 500
      const bank = (banks[j * w + i] = wet ? shore(x, z) : undefined)
      height[j * w + i] = hills(x, z, bank)
    }
  }
  const index = []
  for (let j = 0; j < h; j++) {
    await pause()
    for (let i = 0; i < w; i++) {
      const o = j * w + i
      const x = xs[i],
        z = zs[j],
        y = height[o]
      const l = Math.max(0, i - 1),
        r = Math.min(w - 1, i + 1),
        f = Math.max(0, j - 1),
        b = Math.min(h - 1, j + 1)
      const dx = (height[j * w + r] - height[j * w + l]) / (xs[r] - xs[l]),
        dz = (height[b * w + i] - height[f * w + i]) / (zs[b] - zs[f])
      const size = Math.hypot(dx, 1, dz)
      normals.set([-dx / size, 1 / size, -dz / size], o * 3)
      pos.set([x, under(x, z, y), z], o * 3)
      const [wood, city] = cover(x, z, y, banks[o])
      share.set([wood, city, smooth(0.35, 0.9, Math.hypot(dx, dz)), z < -2380 || x < -345 || x > 485 ? groveAt(x, z) : 0], o * 4)
      if (i < w - 1 && j < h - 1) index.push(o, o + 1, o + w, o + 1, o + w + 1, o + w)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.BufferAttribute(normals, 3))
  g.setAttribute('cover', new T.BufferAttribute(share, 4))
  g.setIndex(index)
  return g
}

function landMaterial(grain, town) {
  const material = new T.MeshLambertNodeMaterial({ name: 'land' })
  const share = varying(attribute('cover', 'vec4'))
  const slope = varying(normalLocal)
  const at = positionWorld.xz
  const shape = Fn(() => {
    const away = length(positionWorld.sub(cameraPosition))
    const patch = texture(grain, at.div(610)).r
    const mid = texture(grain, at.div(190).add(patch.mul(0.3)))
    // The woods in their autumn colours: dark cedars, and among them maples,
    // cherries and oaks from yellow to crimson.
    const crown = texture(grain, at.div(205))
    const lit = crown.g.sub(texture(grain, at.add(air.sun.xz.mul(5)).div(205)).g)
    const kind = crown.a.mul(0.72).add(patch.mul(0.34)).add(mid.r.mul(0.2)).sub(0.13)
    const leaf = mix(paint(0x16200f), paint(0x2b3a18), crown.g).toVar()
    leaf.assign(mix(leaf, paint(0x6d6a26), smoothstep(0.6, 0.63, kind)))
    leaf.assign(mix(leaf, paint(0xb0641c), smoothstep(0.68, 0.71, kind)))
    leaf.assign(mix(leaf, paint(0xa8321a), smoothstep(0.79, 0.82, kind)))
    leaf.mulAssign(crown.g.mul(0.75).add(0.42).mul(lit.mul(0.9).add(1)))
    // Close by, the ground under the trees: moss and fallen leaves in the shade.
    const small = texture(grain, at.div(9))
    const litter = smoothstep(0.35, 0.7, small.r.mul(0.6).add(mid.r.mul(0.5)))
    // Under the stage of the temple only maples stand, and the ground is as red as they.
    const red = smoothstep(150, 70, length(at.sub(vec2(150, -1425))))
    const floor = mix(mix(paint(0x232d15), paint(0x5c3419), litter), mix(paint(0x6a2412), paint(0xa23a18), litter), red).mul(
      small.b.mul(0.7).add(0.6),
    )
    const wood = mix(floor, leaf, smoothstep(170, 420, away))
    // No two quarters look the same from afar: some streets are paler, some darker.
    const quarter = texture(grain, at.div(vec2(1900, 1100))).a.mul(0.5).add(texture(grain, at.div(vec2(700, 520))).r.mul(0.9)).add(0.3)
    const roofs = texture(town, at.div(tract).mul(vec2(1, -1))).mul(vec4(vec3(mix(float(1), quarter, smoothstep(500, 1300, away))), 1))
    const grass = mix(paint(0x3c4422), paint(0x57532c), small.r).mul(small.b.mul(0.5).add(0.7))
    const grown = smoothstep(0.35, 0.6, share.x.add(crown.a.sub(0.5).mul(0.4)))
    const built = smoothstep(0.4, 0.6, share.y.add(mid.r.sub(0.5).mul(0.3)))
    // Groves and gardens inside the city.
    const park = max(smoothstep(0.69, 0.73, mid.r.mul(0.7).add(patch.mul(0.42))), smoothstep(0.4, 0.6, share.w))
    // Seen from close by the painted roofs would be giants: plain ground there.
    const near = smoothstep(330, 170, away)
    const yard = mix(paint(0x2c2d28), paint(0x3a3a2c), small.r).mul(small.b.mul(0.5).add(0.7))
    const color = mix(grass, mix(mix(roofs.rgb, leaf, park), yard, near), built).toVar()
    color.assign(mix(color, wood, grown))
    const glow = roofs.a.mul(built).mul(park.oneMinus()).mul(grown.oneMinus()).mul(near.oneMinus())
    return vec4(color, glow)
  })().toVar()
  material.colorNode = vec4(shape.rgb, 1)
  // Tiles mirror the sky at a flat angle, and the sun runs over the wet roofs.
  const ray = normalize(positionWorld.sub(cameraPosition))
  const flat = pow4(max(dot(ray, normalWorld).negate(), 0).oneMinus())
  const glint = pow(max(dot(reflect(ray, normalize(slope.mul(vec3(0.4, 1, 0.4)))), air.sun), 0), 14).mul(air.shine)
  const built = share.y
  material.emissiveNode = air.sheen
    .mul(flat)
    .mul(0.3)
    .add(air.gold.mul(glint).mul(0.5))
    .mul(built)
    .mul(shape.g.mul(3).min(1))
    .add(vec3(1, 0.56, 0.22).mul(shape.a).mul(air.lamps).mul(1.5))
  return material
}

// --------------------------------------------------------------------- water

// Running or standing water with ripples, the mirrored sky and the sun on it. The
// optics pass adds what stands around it.
export function waterMaterial(skyAt, grain, { flow = [0.35, -0.2], scale = 1, rough = 1, deep = 0x0a1a1a, mask = 1, white = false } = {}) {
  const material = new T.MeshBasicNodeMaterial({ name: 'river', side: T.DoubleSide })
  const shape = Fn(() => {
    const ray = positionWorld.sub(cameraPosition)
    const away = length(ray).toVar()
    const eye = ray.div(away)
    // Brooks that cross the lane run to the right, which the green of their colour says.
    const run = white ? mix(vec2(...flow), vec2(-1.3, 0.25), attribute('color', 'vec3').g) : vec2(...flow)
    const drift = run.mul(air.clock)
    const at = positionWorld.xz
    const a = texture(grain, at.add(drift).div(19 * scale)).rb,
      c = texture(grain, at.sub(drift.mul(1.7)).div(5.3 * scale).add(0.4)).rb
    const calm = float(1).div(away.mul(0.012).add(1))
    const waves = a
      .sub(vec2(0.5, 0.5))
      .mul(white ? 0.09 : 0.06)
      .add(c.sub(vec2(0.5, 0.5)).mul(white ? 0.07 : 0.06))
      .toVar()
    // Small ripples break up the long swell of the river close to the eye.
    const small = white ? null : texture(grain, at.sub(drift.mul(2.6)).div(vec2(3.4, 2.1)).add(0.7)).rb.sub(vec2(0.5, 0.5)).mul(smoothstep(120, 20, away)).toVar()
    if (small) waves.addAssign(small.mul(0.075))
    const sway = waves.mul(calm).mul(rough)
    const up = normalize(vec3(sway.x, 1, sway.y))
    const back = reflect(eye, up).toVar()
    back.y.assign(max(back.y, 0.015))
    const image = mirrored(skyAt, back)
    const facing = max(dot(eye.negate(), up), 0)
    // A brook lies in the shade of its banks and of the wood, so little sky gets into it.
    const brook = white ? attribute('color', 'vec3').g : null
    const gloss = white ? pow4(facing.oneMinus()).mul(brook.mul(-0.3).add(0.86)).add(0.03) : pow3(facing.oneMinus()).mul(0.8).add(0.12)
    const glint = pow(max(dot(back, air.sun), 0), 60)
      .mul(air.shine)
      .mul(1.4)
    // Shallow water shows the pebbles of its bed.
    const pebbles = white ? texture(grain, at.add(sway.mul(2)).div(6.3)) : null
    const ground = white ? mix(paint(deep), mix(paint(0x3d3826), paint(0x6f6a52), pebbles.a), pebbles.g.mul(pebbles.r).mul(1.1)) : paint(deep)
    const bed = ground.mul(air.tint.mul(0.8).add(0.1))
    const seen = white ? image.mul(brook.mul(-0.74).add(1)).add(vec3(0.035, 0.05, 0.022).mul(air.tint).mul(brook)) : image
    const water = mix(bed, seen, gloss).add(air.gold.mul(glint)).toVar()
    // Their backs are darker than their crests, which keeps the river alive at night.
    if (small) water.mulAssign(small.x.add(small.y).add(a.x.sub(0.5).mul(0.8)).mul(1.5).add(1).clamp(0.45, 2.2))
    if (white) {
      // Foam where the water breaks, given in the vertex colours, in short torn lines.
      const own = attribute('color', 'vec3')
      const torn = texture(grain, at.add(drift.mul(5)).div(vec2(1.3, 2.9))).b.mul(0.55).add(c.x.mul(0.65))
      const foam = smoothstep(0.5, 0.8, own.r.mul(torn.add(0.42)))
      // And a thin broken seam of it along the banks.
      const seam = smoothstep(0.7, 0.95, own.b.mul(torn.mul(0.5).add(0.62)))
      water.assign(mix(water, air.tint.mul(0.72).add(0.05), max(foam, seam.mul(0.7))))
    }
    return water
  })()
  material.colorNode = vec4(shape, 1)
  // Tracing reflections costs time for every pixel. Looking down on the river there is
  // nothing but sky to find, so only the flat glance across it is worth the effort.
  const ray = positionWorld.sub(cameraPosition)
  const away = length(ray)
  const flat = white ? 1 : smoothstep(0.36, 0.2, ray.y.negate().div(away))
  const near = smoothstep(230, 110, away).mul(white ? attribute('color', 'vec3').g.mul(-0.8).add(1).mul(mask) : mask).mul(flat)
  material.mrtNode = mrt({ mask: vec4(0, near, 0, 1) })
  return material
}

function ribbon() {
  const pos = [],
    index = []
  const across = 6
  let row = 0
  for (let i = 1; i < riverLine.length; i++) {
    const [ax, az, aw, al] = riverLine[i - 1],
      [bx, bz, bw, bl] = riverLine[i]
    const size = Math.hypot(bx - ax, bz - az)
    const steps = Math.ceil(size / 40)
    for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
      const t = j / steps
      const x = ax + (bx - ax) * t,
        z = az + (bz - az) * t,
        w = aw + (bw - aw) * t + 9
      const next = riverLine[Math.min(i + 1, riverLine.length - 1)],
        last = riverLine[Math.max(i - 2, 0)]
      const dx = (bx - last[0]) * (1 - t) + (next[0] - ax) * t,
        dz = (bz - last[1]) * (1 - t) + (next[1] - az) * t
      const l = Math.hypot(dx, dz)
      for (let k = 0; k <= across; k++) {
        const u = (k / across) * 2 - 1
        pos.push(x - (dz / l) * u * w, al + (bl - al) * t, z + (dx / l) * u * w)
        if (row && k) {
          const o = row * (across + 1) + k
          index.push(o - 1, o, o - across - 2, o, o - across - 1, o - across - 2)
        }
      }
      row++
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  return g
}

// Street lamps and windows of the city, and lamps along the river.
function lights() {
  const list = []
  const add = (x, y, z, size, k, seed, tone) => {
    const hue = tone < 0.72 ? [1, 0.62, 0.28] : tone < 0.9 ? [1, 0.82, 0.58] : [0.72, 0.86, 1]
    list.push([x, y, z, size, hue[0] * k, hue[1] * k, hue[2] * k, seed])
  }
  for (let i = 0; i < 2600; i++) {
    const r = (n) => rnd(i, n, 700)
    // Closer together near the rider, strung along the streets.
    const far = 60 + 3300 * r(1) ** 1.35
    const side = (r(2) - 0.5) * (900 + far * 1.9)
    let x = 120 + side,
      z = -2560 - far
    if (r(3) < 0.75) {
      if (r(4) < 0.5) x = Math.round(x / 80) * 80
      else z = Math.round(z / 60) * 60
    }
    const bank = shore(x, z)
    if (bank.d < 8) continue
    const y = hills(x, z, bank)
    const [wood] = cover(x, z, y, bank)
    if (wood > 0.4) continue
    // Close to the lane they would hang there like moons.
    const { s, n } = nearest(x, z)
    if (Math.abs(n) < 150 && z > route(s).z - 150) continue
    add(x, y + 4 + 9 * r(5) ** 3, z, 0.42 + 0.5 * r(6) ** 2, 0.5 + 0.7 * r(7), r(8), r(9))
  }
  // The old quarter as the rider sees it from the stage of the temple.
  for (let i = 0; i < 420; i++) {
    const r = (n) => rnd(i, n, 701)
    const x = -60 + 900 * r(1),
      z = -1640 - 980 * r(2)
    const [, built] = cover(x, z, hills(x, z), shore(x, z))
    if (built < 0.6 || Math.abs(nearest(x, z).n) < 24) continue
    add(x, hills(x, z) + 6.5 + 2 * r(3), z, 0.42 + 0.4 * r(6) ** 2, 0.7 + 0.6 * r(7), 1 + 0.99 * r(8), 0.8 * r(9))
  }
  let run = 0
  for (let i = 1; i < riverLine.length; i++) {
    const [ax, az, aw, al] = riverLine[i - 1],
      [bx, bz, bw] = riverLine[i]
    const size = Math.hypot(bx - ax, bz - az)
    for (; run < size; run += 26)
      for (const k of [-1, 1]) {
        const t = run / size,
          w = aw + (bw - aw) * t + 7
        const x = ax + (bx - ax) * t - (k * (bz - az) * w) / size,
          z = az + (bz - az) * t + (k * (bx - ax) * w) / size
        // None along the thread of water far away, where both banks would run together.
        if (w < 44 && ax > 700) continue
        if (Math.abs(nearest(x, z).n) < 120) continue
        add(x, al + 6.5, z, 0.34, 0.95, rnd(i, run, 4) * 0.5, 0.1)
      }
    run -= size
  }
  return list
}

export async function basin(stage, map, grain, pause) {
  const skyAt = heaven(stage, map)
  const town = await blocks(pause)
  town.anisotropy = 12
  // Hung on the material, because only what hangs there is thrown away with it.
  const land = new T.Mesh(await country(pause), Object.assign(landMaterial(grain, town), { _town: town }))
  land.frustumCulled = false
  const water = new T.Mesh(ribbon(), waterMaterial(skyAt, grain, { mask: 0.55, deep: 0x060d14, scale: 0.6 }))
  water.frustumCulled = false
  stage.add(land, water)
  await pause()
  skyline(stage)
  await pause()
  const sky = stars(stage),
    city = sparks(stage, lights(), false)
  return {
    skyAt,
    update(warm) {
      sky.visible = warm || air.night.value > 0.5
      city.visible = warm || air.first.value > 0
    },
  }
}
