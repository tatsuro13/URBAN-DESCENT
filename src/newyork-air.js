import * as T from 'three/webgpu'
import {
  Fn,
  If,
  abs,
  atan,
  attribute,
  cameraPosition,
  cameraWorldMatrix,
  clamp as clip,
  dFdx,
  dFdy,
  dot,
  exp,
  faceDirection,
  float,
  floor,
  fract,
  fwidth,
  hash,
  length,
  max,
  mix,
  normalWorld,
  normalize,
  output,
  positionWorld,
  pow,
  select,
  smoothstep,
  sqrt,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { paint } from './geometry.js'
import { panorama, unrolled } from './sky.js'
import { inside, painted } from './surface.js'
import { clamp, rnd, smooth } from './utils.js'

const degrees = Math.PI / 180
const towards = (turn, lift) =>
  new T.Vector3(
    Math.sin(turn * degrees) * Math.cos(lift * degrees),
    Math.sin(lift * degrees),
    -Math.cos(turn * degrees) * Math.cos(lift * degrees),
  )
// The last light lies in the north-west, where the painting has it. Opposite, the
// harvest moon has just come up over the river. In the opening picture it stands between
// the end of the name and the edge of the screen, well below the buttons in the corner.
const west = towards(-46, 4)
export const moon = towards(117, 0.2)

// The night, shared by all materials of the course. Nothing here uses the lights
// of the scene: this way lamps cost nothing and no shadows have to be drawn.
export const air = {
  clock: uniform(0),
  // What falls from the sky, and what the streets send up.
  above: uniform(new T.Color()),
  below: uniform(new T.Color()),
  dusk: uniform(new T.Color()),
  // Strength of all baked lamps.
  lamps: uniform(1),
  // The headlamp: place, direction and strength.
  torch: uniform(new T.Vector3()),
  aim: uniform(new T.Vector3(0, 0, -1)),
  beam: uniform(0),
  // Haze per metre, its own colour and how much of it replaces the open sky.
  thin: uniform(0.0003),
  thick: uniform(0),
  veil: uniform(new T.Color()),
  close: uniform(0),
  // How much coloured light stands around, for whatever is polished.
  neon: uniform(0),
  // Drops the painted horizon to where the eye expects it.
  sink: uniform(0),
  // How much of the sky is seen from the lane.
  open: uniform(1),
}

// Lamp light laid on the geometry, see `newyork-light.js`.
export const baked = inside(max(length(attribute('normal', 'vec3')).sub(1), 0))
export const tint = painted

const torchlight = Fn(([normal]) => {
  const ray = positionWorld.sub(air.torch)
  const away = max(length(ray), 0.1)
  const dir = ray.div(away)
  const cone = smoothstep(0.84, 0.985, dot(dir, air.aim))
  const facing = max(dot(normal, dir.negate()), 0).mul(0.8).add(0.2)
  return cone.mul(facing).mul(air.beam).div(away.mul(away).mul(0.045).add(1))
})
// All light that reaches a surface. `grain` is how the relief of the picture
// catches the lamps, around 1.
export const light = (normal = normalWorld, grain = 1) =>
  mix(air.below, air.above, normal.y.mul(0.5).add(0.5))
    .add(air.dusk.mul(max(dot(normal, vec3(west.x, west.y, west.z)), 0)))
    .add(baked.mul(air.lamps).mul(grain))
    .add(vec3(0.9, 0.96, 1).mul(torchlight(normal)))

// The surface tilts where its picture gets lighter or darker. Gives the world
// normal and how much more or less lamp light it catches.
export const relief = Fn(([color, depth]) => {
  const height = dot(color, vec3(0.33, 0.5, 0.17)).mul(depth)
  const sx = dFdx(positionWorld),
    sy = dFdy(positionWorld)
  const r1 = sy.cross(normalWorld),
    r2 = normalWorld.cross(sx)
  const det = sx.dot(r1).mul(faceDirection)
  const tilt = r1
    .mul(dFdx(height))
    .add(r2.mul(dFdy(height)))
    .mul(det.sign())
  const near = smoothstep(26, 5, length(positionWorld.sub(cameraPosition)))
  const n = normalize(det.abs().mul(normalWorld).sub(tilt.mul(near)))
  const side = normalize(normalWorld.add(vec3(0.42, 0.36, -0.3)))
  return vec4(n, dot(n, side).max(0).div(max(dot(normalWorld, side), 0.2)))
})

// ----------------------------------------------------------------------- air

// The sky just above the rooftops in a direction. Far away everything turns
// into this colour.
export const horizon = Fn(([dir]) => {
  const flat = dir.xz.div(max(length(dir.xz), 0.001))
  const glow = pow(max(dot(flat, normalize(vec2(west.x, west.z))).mul(0.5).add(0.5), 0), 9)
  const height = abs(dir.y.add(0.03))
  const warm = glow.mul(exp(height.mul(-9)))
  const night = mix(vec3(0.052, 0.046, 0.066), vec3(0.016, 0.028, 0.082), smoothstep(-0.06, 0.2, dir.y))
  return mix(night, vec3(0.5, 0.12, 0.075), warm.mul(0.75))
})
// What a wet floor mirrors of the painted sky. Between houses it sees little of it.
export const overhead = (map, dir) =>
  mix(air.veil, texture(map, clip(unrolled(dir).sub(vec2(0, air.sink)), 0.002, 0.998)).level(4).rgb, air.open)
const through = Fn(([color, at]) => {
  const ray = at.sub(cameraPosition)
  const away = max(length(ray), 0.01)
  const dir = ray.div(away)
  const deep = away.mul(air.thick)
  const share = exp(away.mul(air.thin).add(deep.mul(deep)).negate()).oneMinus()
  return mix(color, mix(horizon(dir), air.veil, air.close), share)
})
export const fog = vec4(through(output.rgb, positionWorld), output.a)

// The face of the full moon: its seas from the west to the east, and the rays round
// two of its craters. Place, half the width and the height, the disc being 1.
const seas = [
  [-0.62, 0.34, 0.3, 0.46], [-0.5, -0.06, 0.32, 0.32], [-0.26, 0.5, 0.4, 0.34], [0, 0.78, 0.5, 0.09],
  [-0.56, -0.4, 0.17, 0.16], [-0.2, -0.32, 0.34, 0.26], [0.27, 0.44, 0.27, 0.24], [0.46, 0.15, 0.33, 0.28],
  [0.53, -0.14, 0.17, 0.2], [0.72, -0.04, 0.17, 0.28], [0.79, 0.3, 0.1, 0.14],
]
const craters = [[-0.13, -0.68, 0.62], [-0.33, 0.17, 0.26]]
function face() {
  const n = 256,
    r = n * 0.5
  return paint(n, n, (c) => {
    c.fillStyle = '#fff6e2'
    c.fillRect(0, 0, n, n)
    const blot = (x, y, w, h, color, turn = 0) => {
      c.save()
      c.translate(r + x * r, r - y * r)
      c.rotate(turn)
      c.scale(w * r, h * r)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, `rgba(${color}, 1)`)
      g.addColorStop(0.5, `rgba(${color}, 0.75)`)
      g.addColorStop(1, `rgba(${color}, 0)`)
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    // Seas are not round: each is laid down in several blots.
    c.globalAlpha = 0.115
    for (const [i, [x, y, w, h]] of seas.entries())
      for (let j = 0; j < 7; j++) {
        const [dx, dy, k] = [0, 1, 2].map((q) => rnd(i, j, q))
        const [u, v] = [x + (dx - 0.5) * w * 0.9, y + (dy - 0.5) * h * 0.9]
        blot(u, v, w * (0.7 + k * 0.5), h * (1.2 - k * 0.5), '122, 74, 50')
      }
    c.globalAlpha = 0.07
    for (let i = 0; i < 150; i++) {
      const [u, v, size] = [3, 4, 5].map((q) => rnd(i, q))
      blot(u * 2 - 1, v * 2 - 1, 0.03 + 0.1 * size, 0.03 + 0.1 * size, i % 3 ? '136, 92, 64' : '255, 252, 240')
    }
    for (const [i, [x, y, far]] of craters.entries()) {
      c.globalAlpha = 0.16
      for (let j = 0; j < 13; j++) {
        const a = (j + rnd(i, j, 7)) * 0.483,
          long = far * (0.35 + 0.65 * rnd(i, j, 8))
        blot(x + Math.cos(a) * long * 0.5, y + Math.sin(a) * long * 0.5, long * 0.55, 0.022, '255, 248, 230', -a)
      }
      c.globalAlpha = 0.6
      blot(x, y, 0.06, 0.06, '255, 252, 240')
    }
  })
}

// The painting holds for the sky. Its districts lie right above the built houses,
// though, and from the tower each of their painted lamps would be a blot beside those
// small windows. So only their glow is taken from the painting, and wherever it has
// light, small sharp lamps are set into it.
const brim = 0.4935 // the height of its horizon on the painting
const wide = 5.38,
  tall = 474 / 260 // what it spans, see `sky.js`: radians across, slope upwards
const districts = (map, at, low, px) => {
  const warm = (c) => max(dot(c, vec3(1, 0.35, -0.6)), 0)
  const glow = texture(map, at).level(4).rgb.toVar()
  const sum = mix(glow, texture(map, at).level(5.5).rgb, 0.7).mul(0.8).toVar()
  const ground = smoothstep(-0.002, 0.006, low)
  // On the ground there is a lamp here and there everywhere. Above the horizon stand
  // the skylines of other towns, and the last light behind them is no lamp.
  const some = smoothstep(0.012, 0.11, warm(glow)).mul(0.42).add(0.05).mul(ground)
  const sunset = warm(glow).mul(1.4).mul(ground.oneMinus())
  // Rows and lamps get closer to each other towards the horizon.
  const flat = 0.0022
  const near = sqrt(abs(low).add(flat)),
    side = select(low.greaterThan(0), 1, -1)
  for (const [rows, apart, seed] of [[92, 0.021, 0], [71, 0.029, 60000], [46, 0.047, 120000]]) {
    const line = near.mul(rows)
    const row = floor(line)
    const size = row.add(0.5).div(rows)
    const pitch = size.mul(apart)
    const column = at.x.mul(wide).div(pitch)
    const cell = floor(column)
    const id = row.mul(4099).add(cell).add(side.mul(300000)).add(seed + 500000).toUint()
    const dice = hash(id),
      other = hash(id.add(7000001))
    const height = float(brim).sub(size.mul(size).sub(flat).mul(side).div(tall))
    const there = texture(map, vec2(cell.add(0.5).mul(pitch).div(wide), height)).level(1).rgb
    const off = vec2(
      fract(column).sub(other.mul(0.6).add(0.2)).mul(pitch),
      fract(line).sub(fract(dice.mul(17)).mul(0.6).add(0.2)).mul(size.mul(2 / rows)),
    )
    // Never smaller than a pixel, so that nothing twinkles, but weaker by as much.
    const r = size.mul(0.0024),
      seen = max(r, px.mul(0.6))
    const spot = smoothstep(seen.add(px.mul(0.5)), seen.sub(px.mul(0.5)), length(off)).mul(r.div(seen).pow(2))
    const lit = smoothstep(0.01, 0.3, warm(there).sub(sunset)).mul(0.8).add(some)
    const kind = fract(dice.mul(53))
    const tone = select(
      kind.lessThan(0.05),
      vec3(1, 0.16, 0.08),
      mix(vec3(1, 0.52, 0.2), vec3(1, 0.88, 0.72), smoothstep(0.5, 0.95, kind)),
    )
    sum.addAssign(tone.mul(spot).mul(lit).mul(dice.pow(5).mul(6).add(0.55)))
  }
  return sum
}
// The painted city lies a little below the horizon of the ride. Its picture is
// lifted, so that more of the far districts shows beyond the built ones.
export function sky(stage, map) {
  const material = panorama(stage, map)
  // The view gives back what it finds on the material.
  material.moon = face()
  const surface = texture(material.moon)
  const right = new T.Vector3(0, 1, 0).cross(moon).normalize()
  const above = moon.clone().cross(right).normalize()
  const at = (v) => vec3(v.x, v.y, v.z)
  material.colorNode = Fn(() => {
    const dir = normalize(positionWorld.sub(cameraPosition))
    // The two ends of the painting meet behind the start. They fade into each other.
    const turn = atan(dir.x, dir.z.negate()).sub(0.06)
    const behind = abs(turn.add(select(turn.lessThan(-Math.PI), Math.PI * 2, 0)))
    const at0 = uv().sub(vec2(0, air.sink))
    const painted = mix(
      texture(map, at0).rgb,
      texture(map, vec2(at0.x.oneMinus(), at0.y)).rgb,
      smoothstep(Math.PI - 0.5, Math.PI, behind).mul(0.5),
    )
    const color = painted.mul(vec3(1.02, 1, 1.04)).toVar()
    // Only from the tower does the eye reach so far over the roofs. The skylines before
    // the last light in the west stay as they are painted.
    const low = float(brim).sub(at0.y).mul(tall).toVar(),
      px = fwidth(at0.y).mul(tall).toVar()
    const high = smoothstep(-38, -28, cameraPosition.y)
    If(high.greaterThan(0).and(low.greaterThan(-0.045)).and(low.lessThan(0.3)), () => {
      const from = mix(smoothstep(0, 0.012, low), smoothstep(-0.045, -0.02, low), smoothstep(0.57, 0.61, at0.x))
      color.assign(mix(color, districts(map, at0, low, px), from.mul(smoothstep(0.3, 0.2, low)).mul(high)))
    })
    // The moon: a warm disc, as large as it feels so low over a city, in a soft halo.
    const across = vec2(dot(dir, at(right)), dot(dir, at(above))).div(0.0256).toVar()
    // A lens draws a ball at the edge of the picture as an egg. The eye knows that
    // the moon is round, so it is drawn narrower by as much.
    const ahead = cameraWorldMatrix.mul(vec4(0, 0, -1, 0)).xyz
    const lean = vec2(dot(ahead, at(right)), dot(ahead, at(above)))
    const out = lean.div(max(length(lean), 0.001))
    across.addAssign(out.mul(dot(across, out)).mul(max(dot(ahead, at(moon)), 0.35).reciprocal().sub(1)))
    const off = length(across)
    const front = smoothstep(0, 0.4, dot(dir, at(moon)))
    const disc = smoothstep(1.03, 0.97, off).mul(front)
    // It rises lying on its side, and what is lowest shines through the most haze.
    const [cs, sn] = [Math.cos(0.8), Math.sin(0.8)]
    const place = vec2(across.y.mul(sn).sub(across.x.mul(cs)), across.y.mul(cs).add(across.x.mul(sn)))
    const pale = surface.sample(place.mul(0.5).add(0.5)).level(0).rgb
    const grey = pale.mul(mix(vec3(1, 0.64, 0.31), vec3(1, 0.8, 0.5), across.y.mul(0.5).add(0.5)))
    const halo = exp(off.mul(-0.48)).mul(0.36).add(exp(off.mul(-0.07)).mul(0.055))
    color.addAssign(vec3(1, 0.55, 0.25).mul(halo).mul(front))
    color.assign(mix(color, grey, disc))
    // Through haze and steam the sky fades as well.
    return vec4(mix(color, air.veil, air.close), 1)
  })()
  return material
}

// ------------------------------------------------------------------- weather

const set = (color, rgb, k = 1) => color.setRGB(rgb[0] * k, rgb[1] * k, rgb[2] * k)
const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

const open = { above: [0.074, 0.104, 0.192], below: [0.115, 0.078, 0.055], dusk: [0.16, 0.062, 0.05] }
const alleyway = { above: [0.088, 0.1, 0.15], below: [0.105, 0.08, 0.062] }
const square = { above: [0.125, 0.12, 0.15], below: [0.16, 0.115, 0.095] }
const underground = { above: [0.2, 0.2, 0.18], below: [0.17, 0.16, 0.14] }

let torch = null
// Called once per frame before the scenery is updated. The lights of the scene
// only reach the treats, which hang in the light of the headlamp.
export function weather({ sun, sunlight, bounce, lamp }, { under: tunnel, dust, neon, alley }, height, clock) {
  torch = lamp
  sunlight.set(-30, 40, -30)
  sun.intensity = 0
  sun.shadow.autoUpdate = sun.shadow.needsUpdate = false
  bounce.color.setRGB(1, 0.9, 0.78)
  bounce.groundColor.setRGB(0.9, 0.62, 0.4)
  bounce.intensity = 1.9
  lamp.color.setRGB(1, 0.97, 0.9)
  lamp.intensity = 60

  air.clock.value = clock
  air.neon.value = neon
  const mood = (key) =>
    blend(blend(blend(open[key], alleyway[key], alley), square[key], neon), underground[key], tunnel)
  set(air.above.value, mood('above'))
  set(air.below.value, mood('below'))
  air.open.value = (1 - tunnel) * (1 - 0.8 * alley) * (1 - 0.7 * neon)
  set(air.dusk.value, open.dusk, air.open.value)
  air.beam.value = 0.62 + 0.75 * alley + 0.3 * tunnel - 0.2 * neon
  air.thin.value = 0.00034 * (1 - dust)
  // Steam behind the houses, bright mist between the signs, dust underground.
  air.thick.value = 0.0045 * alley + 0.0016 * neon + 0.0055 * dust
  set(
    air.veil.value,
    blend(blend(blend([0.03, 0.036, 0.07], [0.075, 0.06, 0.055], alley), [0.085, 0.066, 0.082], neon), [0.1, 0.1, 0.085], dust),
  )
  air.close.value = clamp(Math.max(alley * 0.75, neon * 0.3, dust), 0, 1)
  air.sink.value = 0.03 + 0.026 * smooth(-150, -420, height)
}
// The headlamp follows the bars.
export function follow() {
  if (!torch) return
  air.torch.value.copy(torch.position)
  air.aim.value.copy(torch.target.position).sub(torch.position).normalize()
}

// The handlebars and gloves catch the light of the street.
export function lamps({ sun, fill, rim }, { under: tunnel, neon, alley }, yaw) {
  sun.color.setRGB(1, 0.86, 0.68)
  sun.intensity = 0.95 + 0.7 * neon + 0.5 * tunnel - 0.25 * alley
  sun.position.set(-3, 7, -1.5)
  fill.color.setRGB(0.55, 0.68, 1).lerp(new T.Color(1, 0.8, 0.72), 0.6 * neon)
  fill.groundColor.setRGB(0.75, 0.52, 0.36)
  fill.intensity = 0.62 + 0.5 * neon + 0.4 * tunnel
  rim.color.setRGB(1, 0.5, 0.22)
  rim.intensity = 0.85 * (1 - tunnel) + 0.6 * neon
  rim.position.set(-3 * Math.cos(yaw) - 4 * Math.sin(yaw), 1, 3 * Math.sin(yaw) - 4 * Math.cos(yaw))
}
