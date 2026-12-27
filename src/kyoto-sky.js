import * as T from 'three/webgpu'
import {
  Fn,
  attribute,
  cameraPosition,
  cameraProjectionMatrix,
  exp,
  float,
  fract,
  length,
  max,
  mix,
  mrt,
  normalize,
  positionLocal,
  positionWorld,
  pow2,
  smoothstep,
  texture,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { panorama, unrolled } from './sky.js'
import { noise, rnd, smooth } from './utils.js'
import { air } from './kyoto-air.js'

// The painted sky of the evening. The picture shows the hour before sunset. Its
// ridge line is cut out once, so that the sun can sink behind the hills, and its
// colours turn from gold over rose to the deep blue of the lanterns' hour.

const across = 1086
// Where the painted hills end in every column, and two further ranges behind them
// that are only a shape in the haze. Heights are given on the painting, 0 to 1.
function ridges(image) {
  const c = document.createElement('canvas')
  c.width = across
  c.height = 362
  const pen = c.getContext('2d', { willReadFrequently: true })
  pen.drawImage(image, 0, 0, across, 362)
  const { data } = pen.getImageData(0, 0, across, 362)
  const green = (x, y) => data[(y * across + x) * 4 + 1]
  const line = new Float32Array(across)
  for (let x = 0; x < across; x++) {
    let at = 181
    for (let y = 173; y < 187; y++)
      if (green(x, y - 1) - green(x, y + 1) > 17) {
        at = y
        break
      }
    line[x] = 1 - at / 362
  }
  // One row of texels: the painted ridge, a range behind it, a higher one further off.
  const out = new Float32Array(across * 4)
  for (let x = 0; x < across; x++) {
    let sum = 0
    for (let d = -1; d <= 1; d++) sum += line[Math.min(across - 1, Math.max(0, x + d))]
    const u = x / across
    // The hills around Kyoto are old and worn: long backs that rise and sink slowly, one
    // behind the other, and nowhere a peak that stands alone.
    const swell = (seed, k) =>
      0.62 * noise(u * k, seed, 5) + 0.26 * noise(u * k * 2.3 + 3, seed, 6) + 0.1 * noise(u * k * 5.1, seed, 7) + 0.035 * noise(u * k * 13, seed, 8)
    // Lower where the sun goes down, a little higher far to the left and right of it.
    const open = 1 - 0.55 * Math.exp(-(((u - 0.634) / 0.07) ** 2))
    const broad = 0.3 * Math.exp(-(((u - 0.43) / 0.13) ** 2)) + 0.22 * Math.exp(-(((u - 0.84) / 0.12) ** 2))
    out[x * 4] = sum / 3
    out[x * 4 + 1] = 0.5 + 0.0165 * open * (0.9 + 0.75 * swell(2.5, 15) + 0.4 * broad)
    out[x * 4 + 2] = 0.5 + 0.029 * open * (0.74 + 0.8 * swell(7.5, 17) + broad)
    out[x * 4 + 3] = 1
  }
  const half = new Uint16Array(out.length)
  for (let i = 0; i < out.length; i++) half[i] = T.DataUtils.toHalfFloat(out[i])
  const map = new T.DataTexture(half, across, 1, T.RGBAFormat, T.HalfFloatType)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Clouds that catch the last light from below: the painted wisps (red), long bars
// of broken cloud (green) and high ripples (blue).
function clouds(image) {
  const w = 1024,
    h = 256
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const pen = c.getContext('2d', { willReadFrequently: true })
  pen.drawImage(image, 0, 0, image.width, image.height * 0.5, 0, 0, w, h)
  const { data } = pen.getImageData(0, 0, w, h)
  const out = new Uint8Array(w * h * 4)
  const wide = 90
  for (let y = 0; y < h; y++) {
    // Whatever is brighter than its surroundings to the left and right is cloud.
    const at = (x) => data[(y * w + Math.min(w - 1, Math.max(0, x))) * 4 + 0]
    let sum = 0
    for (let x = -wide; x <= wide; x++) sum += at(x)
    const high = 1 - y / h
    for (let x = 0; x < w; x++) {
      const o = ((h - 1 - y) * w + x) * 4
      const u = x / w
      out[o] = Math.max(0, Math.min(255, (at(x) - sum / (2 * wide + 1)) * 4.4)) * smooth(0.05, 0.2, high)
      sum += at(x + wide + 1) - at(x - wide)
      out[o + 3] = 255
      if (x % 2 || y % 2) continue
      // Bars lie flat near the horizon and open up higher in the sky.
      const v = Math.log(0.06 + high) * 4.2
      const bend = noise(u * 9, v * 1.3, 71) * 0.7
      const bars =
        noise(u * 13 + bend, v * 2.1 + bend, 72) * 0.6 +
        noise(u * 34, v * 5 + bend * 2, 73) * 0.3 +
        noise(u * 90, v * 11, 74) * 0.16
      const lot = smooth(0.02, 0.09, high) * smooth(0.86, 0.5, high)
      const g = smooth(0.08, 0.62, bars + 0.24 * noise(u * 4, v, 75)) * lot * 255
      const ripple =
        smooth(0.12, 0.7, noise(u * 60 + high * 26, high * 34 - u * 22, 76) * 0.6 + noise(u * 7, high * 4, 77) * 0.8) *
        smooth(0.2, 0.42, high) *
        smooth(1, 0.7, high) *
        255
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]) {
        const p = (Math.max(0, h - 1 - y - j) * w + x + i) * 4
        out[p + 1] = g
        out[p + 2] = ripple
      }
    }
  }
  const map = new T.DataTexture(out, w, h)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// The painted sun: where it stands across the picture.
const sunset = 0.624

function evening(map) {
  const ridge = ridges(map.image),
    veil = clouds(map.image)
  // The sky in a direction, given on the painting. `crisp` draws the ranges.
  const skyAt = (at, dir, crisp = true) => {
    const edge = texture(ridge, vec2(at.x, 0.5)).level(0)
    const v = at.y
    const height = max(v.sub(0.5).mul(1.823), 0).toVar()
    const from = max(v.sub(air.sink), edge.r.add(0.009))
    // At the start the sun would stand among the buttons in the corner of the screen. Until it
    // comes out behind the first trees the glow on both sides of it covers its place.
    const painted = (x) => texture(map, vec2(x, from)).level(0).rgb
    const spot = length(vec2(at.x.sub(0.6238).mul(5.38 * 260), from.sub(0.5372).mul(474)))
    const cover = smoothstep(11.5, 8, spot).mul(air.disc.oneMinus())
    const paint = mix(painted(at.x), painted(0.6156).add(painted(0.632)).mul(0.5), cover)
    const aside = at.x.sub(sunset).mul(5.38)
    const near = exp(aside.mul(aside).mul(-1.7)).toVar()
    // Rose and violet come up while the sun goes down.
    const deep = smoothstep(0.35, 1, air.dusk).toVar()
    const rose = mix(vec3(1, 0.6, 0.5), vec3(0.62, 0.44, 0.7), smoothstep(0, 0.3, height))
    const sky = paint.mul(mix(vec3(1), mix(rose, vec3(0.42, 0.42, 0.66), smoothstep(0.25, 0.8, height)), deep)).toVar()
    // Over the yard of the shrine the evening is deeper, so that the lanterns stand out. Only
    // around the sun it stays golden.
    const golden = exp(aside.mul(aside).add(pow2(height.sub(air.sink.add(0.037).mul(1.823)))).mul(-26))
    const violet = sky.mul(vec3(0.55, 0.41, 0.7)).mul(0.5).add(vec3(0.08, 0.027, 0.105))
    sky.assign(mix(sky, violet, smoothstep(0, 0.125, height).mul(golden.oneMinus()).mul(air.deep)))
    // The blue hour: a last glow on the hills, then blue up to the first stars.
    const ember = mix(vec3(0.3, 0.1, 0.13), vec3(0.8, 0.24, 0.09), near)
    const blue = mix(vec3(0.07, 0.1, 0.25), vec3(0.028, 0.055, 0.18), smoothstep(0, 0.16, height)).toVar()
    blue.assign(mix(blue, vec3(0.008, 0.018, 0.075), smoothstep(0.12, 0.75, height)))
    blue.addAssign(ember.mul(exp(height.mul(-17))).mul(near.mul(0.85).add(0.15)).mul(air.night.mul(-0.45).add(1)))
    sky.assign(mix(sky, blue, smoothstep(0.02, 0.92, air.night)))
    const c = texture(veil, vec2(at.x, v.sub(0.5).mul(2).add(0.004))).level(0).rgb
    const bars = c.g.mul(0.85).add(c.b.mul(0.35)).mul(smoothstep(0.4, 0.95, air.dusk)).toVar()
    // Lit from below by a sun that has gone.
    const fire = mix(vec3(0.85, 0.26, 0.26), vec3(1.25, 0.5, 0.16), near.mul(smoothstep(0.4, 0, height)))
    const smoke = mix(vec3(0.3, 0.17, 0.27), vec3(0.02, 0.03, 0.09), air.night)
    const lit = smoothstep(0.75, 0.05, air.night)
    sky.assign(mix(sky, mix(smoke, fire, lit.mul(near.mul(0.55).add(0.4))), bars.mul(lit.mul(0.45).add(0.27))))
    sky.addAssign(vec3(0.16, 0.05, 0.07).mul(c.r).mul(deep).mul(lit))
    if (!crisp) return sky
    // The ranges, each a little closer to the colour of the sky behind it.
    const mist = mix(air.cool, air.warm, near.mul(near).mul(0.8)).toVar()
    const cut = (top, soft) => smoothstep(top.add(soft), top.sub(soft), v)
    // The feet of the hills stand in the haze that lies over the end of the plain.
    const low = smoothstep(0.55, 0.42, v).mul(0.4).add(smoothstep(0.462, 0.412, v).mul(0.56))
    const layer = mix(sky, mist.mul(0.92), 0.62)
    const second = mix(sky, mist.mul(0.7), 0.78)
    // Read a little below the crest, or a line of bright sky would run along it.
    const hills = texture(map, vec2(at.x, v.min(edge.r.sub(0.005)))).level(0).rgb
    const land = mix(hills, mist, air.night.mul(0.35).add(0.12))
      .mul(mix(vec3(1), vec3(0.62, 0.5, 0.62), deep))
      .mul(mix(vec3(1), vec3(0.14, 0.18, 0.42), air.night))
    sky.assign(mix(sky, layer, cut(edge.b, 0.0011)))
    sky.assign(mix(sky, second, cut(edge.g, 0.0011)))
    sky.assign(mix(sky, mix(land, mist, low), cut(edge.r, 0.0013)))
    return sky
  }
  return { skyAt, ridge, veil }
}

// The dome over the whole course.
export function heaven(stage, map) {
  const { skyAt, ridge, veil } = evening(map)
  // Hung on the material, because only what hangs there is thrown away with it.
  const material = Object.assign(panorama(stage, map), { _ridge: ridge, _veil: veil })
  material.positionNode = positionLocal.add(cameraPosition).add(vec3(0, air.raise, 0))
  // It is drawn last and covers what is further than this many metres, the ragged end of the
  // plain. A fixed depth would mean one distance to WebGPU and a longer one to WebGL.
  const end = cameraProjectionMatrix.mul(vec4(0, 0, -3200, 1)),
    clip = material.vertexNode
  material.vertexNode = vec4(clip.xy, clip.w.mul(end.z.div(end.w)), clip.w)
  material.colorNode = Fn(() => {
    const dir = normalize(positionWorld.sub(cameraPosition))
    // Behind the rider the two ends of the picture go on mirrored.
    const at = uv()
    const sky = skyAt(at, dir).toVar()
    // The sun itself stays sharp however large the painting is drawn.
    const wide = vec2(at.x.sub(0.6241).mul(5.38 * 260), at.y.sub(0.5372).sub(air.sink).mul(474))
    const disc = smoothstep(5.4, 4.4, length(wide)).mul(smoothstep(0.5, 0.2, air.night)).mul(air.disc)
    const ridge = smoothstep(0.499, 0.503, at.y)
    return vec4(sky.add(vec3(0.5, 0.42, 0.2).mul(disc.mul(ridge))), 1)
  })()
  return skyAt
}

// The colour of the sky seen in a mirror.
export const mirrored = (skyAt, dir) => {
  const at = unrolled(dir)
  const across = at.x.fract()
  return skyAt(vec2(across.clamp(0.003, 0.997), at.y.sub(air.raise.div(474)).clamp(0.503, 0.997)), dir, false)
}

// Stars, and the lights of the city far away: small squares that never get smaller
// than a pixel. `spots` are x, y, z, size and strength, `far` ones hang in the sky.
export function sparks(stage, spots, far) {
  const root = [],
    look = []
  for (const [x, y, z, size, r, g, b, seed] of spots) {
    root.push(x, y, z, size)
    look.push(r, g, b, seed)
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('root', new T.InstancedBufferAttribute(new Float32Array(root), 4))
  g.setAttribute('look', new T.InstancedBufferAttribute(new Float32Array(look), 4))
  g.instanceCount = spots.length
  const material = new T.MeshBasicNodeMaterial({
    name: 'sparks',
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    fog: false,
  })
  const corner = attribute('position', 'vec3'),
    spot = attribute('root', 'vec4'),
    tone = attribute('look', 'vec4')
  const at = far ? cameraPosition.add(spot.xyz) : spot.xyz
  const ray = at.sub(cameraPosition)
  const away = length(ray)
  const ahead = ray.div(max(away, 1))
  const right = normalize(vec3(ahead.z.negate(), 0, ahead.x)),
    top = right.cross(ahead)
  // Against the bright haze of the evening a lamp has to be larger to be seen at all.
  const size = max(spot.w, away.mul(far ? 0.00105 : mix(float(0.0021), float(0.00105), air.night)))
  material.positionNode = at.add(right.mul(corner.x.mul(size))).add(top.mul(corner.y.mul(size)))
  const shape = varying(corner.xy)
  const color = varying(far ? tone.xyz : tone.xyz.mul(mix(vec3(1.1, 0.72, 0.4), vec3(1), air.night)))
  const seed = varying(tone.w)
  const dim = varying(spot.w.div(size).mul(spot.w.div(size)).mul(0.65).add(0.35))
  const haze = varying(exp(away.mul(-0.00022)))
  const soft = smoothstep(1, 0.1, length(shape))
  // They come on one after the other while it gets dark. A seed above one belongs to a lamp
  // in the old quarter: it only shines from afar, down there the real ones take over.
  const old = seed.greaterThan(1).select(1, 0)
  const dark = air.night.mul(1.3).mul(old.oneMinus()).add(air.first.mul(0.32))
  const on = far
    ? smoothstep(0.55, 1, air.night.sub(seed.mul(0.25)))
    : smoothstep(0, 0.3, dark.sub(fract(seed).mul(0.75)))
        .mul(mix(float(4), float(1), air.night))
        .mul(smoothstep(70, 200, varying(away)))
        .mul(old.mul(air.night).oneMinus())
  const twinkle = far ? seed.mul(40).add(air.clock.mul(1.7)).sin().mul(0.22).add(0.78) : float(1)
  material.colorNode = vec4(color.mul(soft).mul(on).mul(twinkle).mul(far ? 1 : dim.mul(haze)), 1)
  material.mrtNode = mrt({ mask: vec4(0) })
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = far ? -50 : 2
  stage.add(mesh)
  return mesh
}

export function stars(stage) {
  const list = []
  for (let i = 0; i < 260; i++) {
    const a = rnd(i, 1, 900) * Math.PI * 2,
      h = 0.16 + 1.1 * rnd(i, 2, 900) ** 1.3
    const bright = 0.25 + 0.75 * rnd(i, 3, 900) ** 5
    const far = 1800
    const warm = rnd(i, 4, 900)
    list.push([
      Math.sin(a) * Math.cos(h) * far,
      Math.sin(h) * far,
      -Math.cos(a) * Math.cos(h) * far,
      1.5 + 1.9 * bright,
      bright * (0.7 + 0.3 * warm),
      bright * 0.82,
      bright * (1.05 - 0.25 * warm),
      rnd(i, 5, 900),
    ])
  }
  return sparks(stage, list, true)
}
