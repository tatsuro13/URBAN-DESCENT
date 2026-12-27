import * as T from 'three/webgpu'
import {
  Break,
  Fn,
  If,
  Loop,
  abs,
  attribute,
  cameraPosition,
  clamp as limit,
  cos,
  dot,
  exp,
  exp2,
  float,
  floor,
  fract,
  fwidth,
  length,
  log2,
  max,
  mix,
  mrt,
  normalLocal,
  normalize,
  pow,
  positionLocal,
  positionWorld,
  reflect,
  reflector,
  screenUV,
  smoothstep,
  texture,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { panorama, unrolled } from './sky.js'
import { clamp, noise, rnd, smooth } from './utils.js'
import { douro } from './courses/douro.js'
import { air, billow, depth } from './valley-air.js'
import { stained } from './valley-wine.js'
import { douro as opening } from './openings/douro.js'
import {
  beside,
  centre,
  closed,
  crown,
  ground,
  mistTop,
  nearest,
  riverLine,
  seam,
  shore,
  waterLevel,
} from './valley-land.js'

// From the summit the river lies behind the shoulder of the spur. The distant
// valley is therefore drawn less deep, which lifts the water and the pier into
// view. The effect fades with height and nothing within 1700 m is moved.
export const settled = (at) => {
  const f = smoothstep(1700, 2650, length(at.xz.sub(cameraPosition.xz))).mul(air.squash)
  return vec3(at.x, mix(at.y, at.y.sub(waterLevel).mul(0.42).sub(555), f), at.z)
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
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

const paint = (hex) => {
  const c = new T.Color(hex)
  return vec3(c.r, c.g, c.b)
}

// Beside the lane the trail brings its own ground. The wide grid cannot follow
// its walls and terraces, so it ducks below the lowest place nearby.
const { jumps, route, finishLine } = douro
const walls = jumps.map(({ lip, gap }) => [lip - 20, lip + gap + 20])
function under(x, z, y) {
  if (Math.abs(x) > 170 || z > -crown) return y
  const { s, n } = nearest(x, z)
  const k = n < 0 ? -1 : 1,
    away = Math.abs(n)
  const inside = closed(s, k) && away < centre(s, k)
  if (s > 3004 || (away > seam && !inside)) return y
  const pit = walls.some(([a, b]) => s > a && s < b)
  let low = y
  for (const d of pit ? [-18, -9, 0, 9, 18] : [-9, 0, 9])
    low = Math.min(low, beside(clamp(s + d, 0, 3004), k, Math.max(0, away - route(s).w))[1])
  return low - 4 * (inside ? 1 : smooth(seam, 32, away))
}

// Bare rock at the top, woods on the shoulder and in the hollows, vines on
// everything below that is not too steep.
function covered(x, z, y, steep, bank) {
  const patchy = noise(x / 330, z / 330, 41) + 0.4 * noise(x / 120, z / 120, 42)
  // Painted woods do not bear a close look: none beside the lower course.
  const aside = z < -1150 && bank.near ? smooth(90, 170, Math.abs(x)) : 1
  const rock = clamp(smooth(-215, -120, y + 30 * patchy) + 0.5 * smooth(0.85, 1.2, steep), 0, 1)
  const belt = smooth(-330, -285, y + 26 * patchy) * (1 - smooth(-200, -150, y + 26 * patchy))
  const wood =
    clamp(
      belt + 0.9 * smooth(0.16, 0.42, patchy) + smooth(70, 12, bank.d) * 0.7 + smooth(0.75, 1, steep) * 0.6,
      0,
      1,
    ) * aside
  // The flat land at the foot of the spur is pasture and olive groves.
  const vine =
    smooth(-290, -325, y) *
    (1 - 0.9 * wood) *
    smooth(26, 60, bank.d) *
    (bank.near ? smooth(0.1, 0.2, steep) : 1)
  return [rock, wood * (1 - Math.min(rock, 0.8)), vine]
}

// The open country in one mesh. Its grid is fine near the spur and wider
// towards the edges, where the haze and the painted hills take over.
async function country(pause) {
  const xs = [],
    zs = []
  for (let i = -78; i <= 78; i++) {
    const t = i / 78
    xs.push(3900 * (0.24 * t + 0.76 * t * t * t))
  }
  for (let z = 760; z > -4900; z -= z > -3300 ? 17 : 17 + (-3300 - z) * 0.09) zs.push(z)
  const w = xs.length,
    h = zs.length
  const pos = new Float32Array(w * h * 3),
    normals = new Float32Array(w * h * 3),
    cover = new Float32Array(w * h * 4)
  const index = new Uint32Array((w - 1) * (h - 1) * 6)
  const height = new Float32Array(w * h),
    banks = new Array(w * h)
  for (let j = 0; j < h; j++) {
    await pause()
    for (let i = 0; i < w; i++) {
      const x = xs[i],
        z = zs[j]
      // Drop the rim out of sight.
      const rim = Math.max(smooth(3300, 3900, Math.abs(x)), smooth(-4300, -4900, z), smooth(500, 760, z))
      const bank = (banks[j * w + i] = shore(x, z))
      height[j * w + i] = ground(x, z, bank) - 420 * rim
    }
  }
  let k = 0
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
      const steep = Math.hypot(dx, dz)
      normals.set([-dx / size, 1 / size, -dz / size], o * 3)
      pos.set([x, under(x, z, y), z], o * 3)
      // The last number says how deep a place lies below the sea of mist.
      const [, thick, wood] = y < -150 ? misty(x, z, banks[o], y) : [0, 0, 0]
      cover.set([...covered(x, z, y, steep, banks[o]), clamp(thick - 60 * wood, 0, 200)], o * 4)
      if (i < w - 1 && j < h - 1) {
        // Leave out what lies under the river.
        const deep = waterLevel - 5
        if (Math.max(y, height[o + 1], height[o + w], height[o + w + 1]) < deep) continue
        index[k++] = o
        index[k++] = o + 1
        index[k++] = o + w
        index[k++] = o + 1
        index[k++] = o + w + 1
        index[k++] = o + w
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.BufferAttribute(normals, 3))
  g.setAttribute('cover', new T.BufferAttribute(cover, 4))
  g.setIndex(new T.BufferAttribute(index.slice(0, k), 1))
  // Height and share of woods anywhere on the map, read back from the grid.
  const find = (list, v, down) => {
    let a = 0,
      b = list.length - 1
    while (b - a > 1) {
      const m = (a + b) >> 1
      if (down ? list[m] >= v : list[m] <= v) a = m
      else b = m
    }
    return [a, clamp((v - list[a]) / (list[a + 1] - list[a]), 0, 1)]
  }
  const survey = (x, z) => {
    const [i, u] = find(xs, x, false),
      [j, v] = find(zs, z, true)
    const read = (list, step, at) => {
      const o = j * w + i
      const top = list[o * step + at] * (1 - u) + list[(o + 1) * step + at] * u,
        low = list[(o + w) * step + at] * (1 - u) + list[(o + w + 1) * step + at] * u
      return top * (1 - v) + low * v
    }
    return [read(height, 1, 0), read(cover, 4, 1)]
  }
  return { form: g, survey }
}

// Terraces follow the contour lines: a dark wall, then two rows of vines. Lines
// double their spacing with distance, so they stay lines instead of shimmering.
// `share` is the part of a step that its wall takes up.
const terraces = (height, away, bend, share) => {
  const level = log2(max(away.div(230), 1)).toVar()
  const lines = (step) => {
    const q = height.div(step).add(bend)
    const aa = fwidth(q).mul(0.9).add(0.001)
    const f = fract(q)
    const wall = smoothstep(0, aa, f).mul(smoothstep(share, aa.add(share), f).oneMinus())
    const rows = cos(f.mul(12.566)).mul(0.5).add(0.5)
    const clear = smoothstep(0.55, 0.18, aa)
    return vec2(wall.mul(clear).add(clear.oneMinus().mul(share)), mix(0.5, rows, clear))
  }
  const near = floor(level),
    step = exp2(near).mul(3)
  return mix(lines(step), lines(step.mul(2)), smoothstep(0.35, 1, fract(level)))
}

function landMaterial(grain) {
  const material = new T.MeshLambertNodeMaterial()
  material.positionNode = settled(positionLocal)
  const height = varying(positionLocal.y)
  const land = varying(attribute('cover', 'vec4'))
  const slope = varying(normalLocal)
  const at = positionWorld.xz
  const shape = Fn(() => {
    const away = length(positionWorld.sub(cameraPosition))
    const patch = texture(grain, at.div(760)).r
    const mid = texture(grain, at.div(171))
    const small = texture(grain, at.div(37))
    const crowns = texture(grain, at.div(216).add(patch.mul(0.2)))
    const plot = texture(grain, at.add(vec2(patch.mul(90), mid.r.mul(40))).div(2900)).a
    // Dry grass and heath, bare granite, woods, then the vineyards.
    const color = mix(paint(0x8b7440), paint(0x6d6a37), smoothstep(0.35, 0.65, mid.r)).toVar()
    color.mulAssign(small.b.mul(0.5).add(0.75))
    const stone = mix(paint(0x8d8a83), paint(0x6a6456), smoothstep(0.3, 0.7, small.r)).mul(
      small.b.mul(0.5).add(0.75),
    )
    color.assign(mix(color, stone, smoothstep(0.5, 0.62, mid.r.mul(0.6).add(small.r.mul(0.4))).mul(land.x)))
    const leaf = mix(paint(0x1d2611), paint(0x57602a), crowns.g.mul(crowns.a.mul(0.5).add(0.6)))
    const wooded = smoothstep(0.35, 0.6, land.y.add(crowns.a.sub(0.5).mul(0.35)))
    // Walls only where the slope needs them, and thinner where it is gentle;
    // level ground has plain rows.
    const steep = smoothstep(0.988, 0.95, slope.y)
    const share = limit(slope.y.mul(slope.y).reciprocal().sub(1).max(0).sqrt().mul(0.45), 0.05, 0.2)
    const lines = mix(
      terraces(at.dot(vec2(0.5, 0.33)), away, 0, 0.2).mul(vec2(0, 1)),
      terraces(height, away, mid.r.mul(0.7).add(small.r.mul(0.12)), share),
      steep,
    ).toVar()
    const gold = mix(paint(0xc2922f), paint(0x8f8038), smoothstep(0.25, 0.45, plot)).toVar()
    gold.assign(mix(gold, paint(0xb56a38), smoothstep(0.8, 0.9, plot)))
    // The level fields along the railway are mown.
    gold.assign(mix(paint(0x97894e), gold, steep.mul(0.75).add(0.25)))
    const rows = mix(paint(0x8a6a42), gold.mul(small.b.mul(0.5).add(0.8)), lines.y.mul(0.75).add(0.2))
    const vines = mix(rows, paint(0x3a2f28), lines.x.mul(0.8))
    color.assign(mix(color, vines, smoothstep(0.35, 0.6, land.z.add(mid.r.sub(0.5).mul(0.3)))))
    color.assign(mix(color, leaf, wooded))
    return vec4(color, wooded.mul(0.5))
  })().toVar()
  // Below the sea of mist the ground is lost in it, wherever the sheet above is thin.
  const sunk = exp(land.w.mul(-0.05)).oneMinus().mul(air.sea).toVar()
  material.colorNode = vec4(shape.rgb.mul(sunk.oneMinus()), 1)
  // Light that slopes throw back at each other.
  const thrown = shape.rgb.mul(vec3(0.3, 0.24, 0.17)).mul(air.early.oneMinus().mul(0.6).add(0.2))
  const toward = pow(max(dot(normalize(positionWorld.sub(cameraPosition)), air.sun), 0), 4)
  material.emissiveNode = mix(thrown, billow(0.75, toward), sunk)
  return material
}

// The sky in a direction, given on the painting and in space. The painting shows
// first light. Further down the day has come: clear blue with the painted wisps
// of cloud, white around the sun.
const skyAt = (bay, at, dir) => {
  const morning = texture(bay, at).level(0).rgb.toVar()
  const height = at.y.sub(0.551)
  const blue = mix(vec3(0.6, 0.74, 0.86), vec3(0.16, 0.38, 0.77), smoothstep(-0.03, 0.46, height))
  // The left edge of the painting is free of clouds.
  const plain = texture(bay, vec2(0.012, at.y)).level(0).r
  const wisps = max(morning.r.sub(plain), 0).mul(smoothstep(0.12, 0.2, height))
  const glow = pow(max(dot(dir, air.sun), 0), 5).mul(0.4)
  const day = blue.add(wisps.mul(1.3)).add(vec3(1, 0.93, 0.8).mul(glow))
  return mix(morning, day, smoothstep(-0.17, -0.13, height).mul(air.early.oneMinus()))
}

// A small chart of the country around the river: its colour in daylight and in
// alpha its height above the water. The mirror image in the water is read from
// it, so the hills stand on their heads wherever the rider looks from.
const chartArea = { x: -2500, z: -4300, w: 5000, h: 3400 }
const steepest = 640
async function chart(survey, pause) {
  const w = 320,
    h = 256
  const data = new Uint8Array(w * h * 4)
  const sun = [0.482, 0.719, -0.499]
  const cell = [chartArea.w / w, chartArea.h / h]
  const spots = []
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) spots.push(survey(chartArea.x + (i + 0.5) * cell[0], chartArea.z + (j + 0.5) * cell[1]))
    await pause()
  }
  for (let j = 0; j < h; j++) {
    await pause()
    for (let i = 0; i < w; i++) {
      const o = j * w + i
      const tall = (a, b) => spots[clamp(b, 0, h - 1) * w + clamp(a, 0, w - 1)][0]
      const dx = (tall(i + 1, j) - tall(i - 1, j)) / (2 * cell[0]),
        dz = (tall(i, j + 1) - tall(i, j - 1)) / (2 * cell[1])
      const light = 0.5 + 0.75 * Math.max(0, (-dx * sun[0] + sun[1] - dz * sun[2]) / Math.hypot(dx, 1, dz))
      const [y, wood] = spots[o]
      const tone = [0.36 + (0.06 - 0.36) * wood, 0.24 + (0.085 - 0.24) * wood, 0.08 + (0.03 - 0.08) * wood]
      for (let c = 0; c < 3; c++) data[o * 4 + c] = Math.sqrt(Math.min(1, tone[c] * light)) * 255
      data[o * 4 + 3] = Math.sqrt(clamp((y - waterLevel) / steepest, 0, 1)) * 255
    }
  }
  const map = new T.DataTexture(data, w, h)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// The two ends of the pier.
const quay = route(3006),
  head = route(finishLine + 40)

function riverMaterial(bay, grain, relief, mirror) {
  const material = new T.MeshBasicNodeMaterial({ side: T.DoubleSide })
  material.positionNode = settled(positionLocal)
  const flat = varying(positionLocal)
  const read = (p) =>
    texture(relief, vec2(p.x.sub(chartArea.x).div(chartArea.w), p.z.sub(chartArea.z).div(chartArea.h))).level(
      0,
    )
  const shape = Fn(() => {
    const ray = positionWorld.sub(cameraPosition)
    const away = length(ray).toVar()
    const eye = ray.div(away)
    // A slow swell and fine ripples, both weaker with distance, and broad
    // patches where a breath of wind roughens the water.
    const drift = vec2(air.clock.mul(0.35), air.clock.mul(-0.2))
    const a = texture(grain, flat.xz.add(drift).div(23)).rb,
      c = texture(grain, flat.xz.sub(drift.mul(1.7)).div(7.1).add(0.4)).rb
    const wind = smoothstep(0.42, 0.66, texture(grain, flat.xz.add(drift.mul(4)).div(vec2(900, 520))).r)
    const calm = float(1).div(away.mul(0.012).add(1))
    const sway = a
      .sub(vec2(0.5, 0.5))
      .mul(0.06)
      .add(c.sub(vec2(0.5, 0.5)).mul(0.05))
      .mul(calm)
      .mul(wind.mul(1.6).add(0.55))
    const up = normalize(vec3(sway.x, 1, sway.y))
    const back = reflect(eye, up).toVar()
    back.y.assign(max(back.y, 0.012))
    const image = vec3(0).toVar()
    if (mirror) {
      // Ripples draw the picture out towards the rider more than sideways.
      const ahead = normalize(ray.xz)
      const along = sway.dot(ahead),
        across = sway.dot(vec2(ahead.y.negate(), ahead.x))
      // Always a little away from the waterline, or the sky would show beneath
      // the bank as a bright line.
      const shift = vec2(across.mul(0.35), abs(along).mul(1.15).add(0.004))
      image.assign(mirror.sample(vec2(screenUV.x.oneMinus(), screenUV.y).add(shift)).rgb)
    } else {
      // Follow the mirrored ray over the chart until it runs into a hill.
      const reach = float(12).toVar(),
        nearer = float(0).toVar(),
        found = float(0).toVar()
      const inside = (t) => {
        const h = read(flat.add(back.mul(t))).a
        return h.mul(h).mul(steepest).greaterThan(back.y.mul(t))
      }
      Loop(17, () => {
        If(inside(reach), () => {
          found.assign(1)
          Break()
        })
        nearer.assign(reach)
        reach.mulAssign(1.34)
      })
      If(found.greaterThan(0.5), () => {
        Loop(5, () => {
          const middle = nearer.add(reach).mul(0.5).toVar()
          If(inside(middle), () => {
            reach.assign(middle)
          }).Else(() => {
            nearer.assign(middle)
          })
        })
      })
      const land = read(flat.add(back.mul(reach))).rgb
      const day = mix(vec3(1), vec3(0.62, 0.5, 0.5), air.early)
      const hills = mix(
        land.mul(land).mul(day),
        mix(air.cool, air.warm, 0.3),
        exp(reach.mul(air.thin).mul(-1.6)).oneMinus(),
      )
      // From the ridge the river has to catch the eye far below: there it keeps
      // most of the light of the sky.
      const kept = found.mul(air.squash.mul(0.7).oneMinus())
      image.assign(mix(skyAt(bay, limit(unrolled(back), 0.002, 0.998), back), hills, kept))
    }
    const facing = max(dot(eye.negate(), up), 0)
    const gloss = pow(facing.oneMinus(), 3).mul(0.82).add(0.14)
    // Green river water below the mirror, a little brighter where wind breaks it.
    const deep = mix(vec3(0.02, 0.06, 0.055), vec3(0.05, 0.04, 0.05), air.early).mul(wind.mul(0.5).add(1))
    const glint = pow(max(dot(back, air.sun), 0), 90)
      .mul(air.shine)
      .mul(0.9)
    const water = mix(deep, image, gloss).add(vec3(1, 0.8, 0.5).mul(glint))
    if (mirror) return water
    // From the ridge the pier is thinner than a pixel, so a dark stroke stands
    // for it until the rider has come down.
    const foot = vec2(quay.x, quay.z),
      run = vec2(head.x - quay.x, head.z - quay.z)
    const from = flat.xz.sub(foot)
    const aside = length(from.sub(run.mul(limit(dot(from, run).div(dot(run, run)), 0, 1))))
    const wide = away.mul(0.0022)
    return mix(water, vec3(0.05, 0.035, 0.03), smoothstep(wide.mul(1.6), wide, aside).mul(air.squash))
  })()
  material.colorNode = vec4(shape, 1)
  return material
}

// The river as a ribbon along its course. It runs on under both banks for as far
// as the wide grid of the ground can be off the true line of the shore.
const hidden = 26
function river() {
  const pos = [],
    side = [],
    index = []
  const across = 8
  let row = 0
  for (let i = 1; i < riverLine.length; i++) {
    const [ax, az, aw] = riverLine[i - 1],
      [bx, bz, bw] = riverLine[i]
    const size = Math.hypot(bx - ax, bz - az)
    const steps = Math.ceil(size / 46)
    for (let j = i === 1 ? 0 : 1; j <= steps; j++) {
      const t = j / steps
      const x = ax + (bx - ax) * t,
        z = az + (bz - az) * t,
        w = aw + (bw - aw) * t + hidden
      // Average the direction of both joints, or bends would leave gaps.
      const next = riverLine[Math.min(i + 1, riverLine.length - 1)],
        last = riverLine[Math.max(i - 2, 0)]
      const dx = (bx - last[0]) * (1 - t) + (next[0] - ax) * t,
        dz = (bz - last[1]) * (1 - t) + (next[1] - az) * t
      const l = Math.hypot(dx, dz)
      for (let k = 0; k <= across; k++) {
        const u = (k / across) * 2 - 1
        pos.push(x - (dz / l) * u * w, waterLevel, z + (dx / l) * u * w)
        side.push(u)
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
  g.setAttribute('side', new T.Float32BufferAttribute(side, 1))
  g.setIndex(index)
  return g
}

// The name of the valley stands where the river would keep the mist open, once for the wide
// picture and once for the upright one. `side` and `ahead` tell where a place lies as seen
// from the middle of its foot. The mist closes around the letters at `level`, give or take
// a `swell`, and has no straight edge anywhere. Before a word that stands askew it reaches
// `front` times as far, or a gap would open up to the mist below the ridge.
const names = [
  [opening.wide, -270, 20, 420, 170, 2],
  [opening.tall, -236, 9, 430, 70, 1],
].map(([{ words }, level, swell, from, to, front]) => {
  const [, [x0, , z0], turn, high] = words.at(-1)
  const side = (x, z) => (x - x0) * Math.cos(turn) - (z - z0) * Math.sin(turn),
    ahead = (x, z) => (x - x0) * Math.sin(turn) + (z - z0) * Math.cos(turn)
  const bed = (x, z) => {
    const d = ahead(x, z)
    const away = Math.hypot(Math.max(0, Math.abs(side(x, z)) - 2.7 * high), d > 0 ? d / front : d)
    return smooth(from, to, away * (1 + 0.55 * noise(x / 160, z / 160, 66)))
  }
  // What is not in front of the letters, which are a third as thick as high.
  const behind = (x, z) => ahead(x, z) < 0.15 * high + 70
  return { level, swell, behind, bed }
})

// The top of the mist at a place, how thick it lies on the ground, less than nothing where
// there is none, and whether that is the forest.
function misty(x, z, bank, floor) {
  let top = mistTop(x, z),
    filled = 0
  for (const { level, swell, bed } of names) {
    const share = bed(x, z)
    if (!share) continue
    top += (level + swell * noise(x / 210, z / 170, 65) - top) * share
    filled = Math.max(filled, share)
  }
  // Open over the water, closed again where river and hills leave the map, and where the
  // name of the valley stands in it.
  const edge = Math.max(smooth(1900, 2900, Math.abs(x)), smooth(-3500, -4000, z), filled)
  const clear = Math.max(smooth(-1500, -1080, z) * smooth(40, 420, bank.near ? bank.d : 0), edge)
  if (clear <= 0) return [top, -30, 0]
  const among = smooth(-600, -650, z) * smooth(-1190, -1130, z)
  const wood = among && Math.abs(x) < 400 ? among * smooth(100, 58, Math.abs(nearest(x, z).n)) : 0
  return [top, (top - floor) * clear - 26 * (1 - clear), wood]
}

// The sea of mist, one soft sheet over the ground. It is thin where the hills
// rise towards it, so its shores fade instead of cutting into the slopes.
async function mist(grain, pause, hidden) {
  const xs = [],
    zs = []
  for (let i = -44; i <= 44; i++) {
    const t = i / 44
    xs.push(3900 * (0.24 * t + 0.76 * t * t * t))
  }
  for (let z = 740; z > -4880; z -= z > -1500 ? 26 : 130) zs.push(z)
  const pos = [],
    depth = [],
    woods = [],
    index = []
  // The mist behind the glass letters is drawn before them, so that it shows through. They
  // stand elsewhere in an upright picture.
  const beyond = names.map(() => []),
    before = names.map(() => [])
  const w = xs.length
  for (const [j, z] of zs.entries()) {
    await pause()
    for (const [i, x] of xs.entries()) {
      const bank = shore(x, z)
      const [y, thick, wood] = misty(x, z, bank, ground(x, z, bank))
      pos.push(x, y, z)
      depth.push(thick)
      woods.push(wood)
      if (i && j) {
        const o = j * w + i
        if (Math.max(depth[o], depth[o - 1], depth[o - w], depth[o - w - 1]) <= -24) continue
        const quad = [o - w - 1, o - w, o - 1, o - w, o, o - 1]
        for (const [k, { behind }] of names.entries()) (behind(x, z) ? beyond : before)[k].push(quad)
      }
    }
  }
  // The far billows first, or they would be drawn over the ones that hide them.
  for (const [k, list] of before.entries()) index.push(list.reverse(), beyond[k].reverse())
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('depth', new T.Float32BufferAttribute(depth, 1))
  g.setAttribute('wood', new T.Float32BufferAttribute(woods, 1))
  g.setIndex(index.flat(2))
  const material = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  material.positionNode = settled(positionLocal)
  g.computeVertexNormals()
  // It opens above the forest before the rider gets there, or it would draw a sharp line
  // across the crowns. The mist between the trees is part of the air.
  const open = attribute('wood', 'float').mul(air.wood).mul(60)
  const thick = varying(attribute('depth', 'float').sub(open))
  const swell = varying(normalLocal)
  const stain = stained(hidden)
  const at = positionWorld.xz.add(vec2(air.clock.mul(1.1), air.clock.mul(-0.5)))
  const shape = Fn(() => {
    const soft = texture(grain, at.div(980))
      .r.mul(0.6)
      .add(texture(grain, at.div(300).add(0.37)).r.mul(0.4))
      .toVar()
    const up = normalize(swell.mul(vec3(1.7, 1, 1.7)))
    const lit = dot(up, air.sun).mul(0.95).add(0.3).add(soft.sub(0.5).mul(0.5))
    const ray = positionWorld.sub(cameraPosition)
    const away = length(ray)
    const toward = pow(max(dot(ray.div(away), air.sun), 0), 4)
    const color = billow(smoothstep(0.02, 0.95, lit), toward).toVar()
    color.mulAssign(mix(vec3(1), vec3(0.86, 0.2, 0.17), stain(positionWorld).mul(0.65)))
    const cover = smoothstep(-0.2, 1.1, thick.div(26).add(soft.sub(0.5).mul(1.7)))
    return vec4(color, cover.mul(smoothstep(10, 95, away)).mul(air.sea))
  })().toVar()
  material.colorNode = vec4(shape.rgb, 1)
  material.opacityNode = shape.a
  material.mrtNode = mrt({ mask: vec4(0, 0, 0, shape.a) })
  // One group for the wide picture and one for the upright one.
  const sea = new T.Group()
  let from = 0
  for (const [i, list] of index.entries()) {
    const count = list.length * 6
    const part = i ? g.clone() : g
    part.setDrawRange(from, count)
    from += count
    const mesh = new T.Mesh(part, material)
    mesh.frustumCulled = false
    mesh.renderOrder = i % 2 ? -1 : 2
    if (i % 2 === 0) sea.add(new T.Group())
    sea.children.at(-1).add(mesh)
  }
  return sea
}

export async function openCountry(stage, bay, grain, pause, hidden) {
  const { form, survey } = await country(pause)
  const land = new T.Mesh(form, landMaterial(grain))
  land.frustumCulled = false
  // From afar the river reads its mirror image from the chart. On the pier the
  // scene is drawn once more from below the water, with boats, posts and all.
  const relief = await chart(survey, pause)
  const mirror = reflector({ resolutionScale: 0.5, bounces: false })
  hidden.push(relief, mirror)
  mirror.target.rotateX(-Math.PI / 2)
  mirror.target.position.y = waterLevel
  // Lamps, drops and natas also write to the mask of the optics pass. The mirror
  // image has none, so they stay out of it.
  const { reflector: glass } = mirror
  const draw = glass.updateBefore
  const without = (scene, work) => {
    const hidden = []
    scene.traverseVisible((o) => o.material?.mrtNode && hidden.push(o))
    for (const o of hidden) o.visible = false
    const result = work()
    for (const o of hidden) o.visible = true
    return result
  }
  // Only the full quality looks into the mirror.
  const looks = ({ quality, lean }) => quality !== 'low' && !lean
  let held = false
  glass.updateBefore = (frame) => !held && without(frame.scene, () => draw.call(glass, frame))
  // The mirror image needs shaders of its own for everything on the banks. They are
  // built side by side from where the rider stands, before the first picture asks
  // for them one after the other. Until the call that is returned, nothing is drawn
  // into the mirror: it would not find any shadows yet.
  const prepare = async (renderer, scene, camera, options, report) => {
    if (!looks(options)) return
    const eye = glass.getVirtualCamera(camera)
    eye.position.copy(camera.position)
    eye.quaternion.copy(camera.quaternion)
    eye.projectionMatrix.copy(camera.projectionMatrix)
    const target = glass.getRenderTarget(eye),
      { x, y } = renderer.getDrawingBufferSize(new T.Vector2())
    target.setSize(Math.round(x * glass.resolutionScale), Math.round(y * glass.resolutionScale))
    const before = [renderer.getRenderTarget(), renderer.getMRT()]
    renderer.setRenderTarget(target)
    renderer.setMRT(null)
    held = true
    close.visible = false
    const built = without(scene, () =>
      renderer.compileAsync(scene, eye, null, ({ loaded, total }) => report(loaded / total)),
    )
    close.visible = true
    await built
    renderer.setRenderTarget(before[0])
    renderer.setMRT(before[1])
    return () => (held = false)
  }
  const distant = riverMaterial(bay, grain, relief),
    close = riverMaterial(bay, grain, relief, mirror)
  const water = new T.Mesh(river(), distant)
  water.frustumCulled = false
  stage.add(land, water, mirror.target)

  const material = panorama(stage, bay)
  material.colorNode = Fn(() => {
    const ray = positionWorld.sub(cameraPosition)
    const dir = normalize(ray)
    const sky = skyAt(bay, uv(), dir).mul(attribute('color', 'vec3')).toVar()
    // The painted hills lie in the same haze as the ones in front of them.
    const hill = smoothstep(0.4, 0.14, dot(sky, vec3(0.3, 0.6, 0.1))).mul(smoothstep(0.03, -0.05, dir.y))
    const haze = mix(air.cool, air.warm, pow(max(dot(dir, air.sun), 0), 5).mul(0.85).add(0.15))
    sky.assign(mix(sky, haze, hill.mul(air.early).mul(0.7)))
    // Above the first light the night has not quite gone: first comes rose, then a deep blue,
    // on which the white type of the page can be read.
    const high = dir.y.add(air.night)
    sky.mulAssign(mix(vec3(1), vec3(0.84, 0.6, 0.78), smoothstep(-0.05, 0.06, high).mul(air.early)))
    sky.mulAssign(mix(vec3(1), vec3(0.36, 0.52, 0.84), smoothstep(0, 0.18, high).mul(air.early)))
    // Thin clouds very high up, drawn out by the wind. The sun reaches them first.
    const layer = dir.xz.div(max(dir.y.add(0.04), 0.02))
    const drawn = vec2(layer.dot(vec2(0.95, -0.31)), layer.dot(vec2(0.31, 0.95))).toVar()
    const veil = texture(grain, drawn.mul(vec2(0.031, 0.1)).add(vec2(0.13, 0.4))).r
      .mul(0.55)
      .add(texture(grain, drawn.mul(vec2(0.083, 0.29)).add(0.3)).r.mul(0.3))
      .add(texture(grain, drawn.mul(vec2(0.21, 0.8))).r.mul(0.15))
    const gold = pow(max(dot(dir, vec3(0.7, 0, -0.72)), 0), 6)
    const thin = smoothstep(0.47, 0.72, veil).mul(smoothstep(0.02, 0.11, dir.y)).mul(smoothstep(0.8, 0.3, dir.y))
    sky.assign(mix(sky, mix(vec3(0.8, 0.36, 0.38), vec3(1.1, 0.62, 0.4), gold), thin.mul(0.34).mul(air.early)))
    // The mist hides the sky as well, least of all straight above.
    const deep = depth(ray.mul(16), length(ray).mul(16)).toVar()
    const glow = pow(max(dot(dir, air.sun), 0), 7)
    return vec4(mix(air.veil.mul(glow.mul(0.45).add(1)), sky, exp(deep.mul(deep).negate())), 1)
  })()
  await pause()
  const sea = await mist(grain, pause, hidden)
  stage.add(sea)

  const mirrored = new T.Mesh(water.geometry, close)
  const update = (camera, distance, options) => {
    mirrored.visible = looks(options)
    water.material = distance > 2700 && mirrored.visible ? close : distant
    sea.visible = air.sea.value > 0.01
    sea.children.forEach((group, i) => (group.visible = i === (camera.aspect < 1 ? 1 : 0)))
    air.night.value = camera.aspect < 1 ? 0.035 : 0
    air.wood.value = smooth(250, 430, distance)
  }
  return { update, prepare, mirrored }
}
