import * as T from 'three/webgpu'
import {
  Fn,
  abs,
  atan,
  attribute,
  cameraPosition,
  dot,
  exp,
  float,
  floor,
  fract,
  fwidth,
  hash,
  length,
  max,
  min,
  mix,
  mrt,
  mx_noise_float,
  normalize,
  positionWorld,
  pow,
  select,
  smoothstep,
  step,
  texture,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { air, baked, horizon, light, moon, tint } from './newyork-air.js'
import { rnd } from './utils.js'

// The materials of everything that is only ever seen from afar or from above:
// house walls full of windows, flat roofs, streets with traffic, rivers.
const plain = (color, glow = float(0)) => {
  const material = new T.NodeMaterial()
  material.colorNode = vec4(color, 1)
  material.mrtNode = mrt({ mask: vec4(glow, 0, 0, 1) })
  return material
}
// Bright lamps roll off like on film instead of being cut at white.
const film = (c) => vec3(1).sub(exp(c.negate()))
const sodium = vec3(1, 0.56, 0.22)

// 64 x 64 windows. Red: lit rooms behind small windows, green: lit floors of
// offices, blue: how warm the light is, alpha: panes between the walls. A picture
// with mipmaps, so nothing shimmers however far away it is.
function windows() {
  const n = 64,
    px = 16,
    size = n * px
  const data = new Uint8Array(size * size * 4)
  for (let j = 0; j < n; j++) {
    const late = rnd(j, 5) < 0.1
    for (let i = 0; i < n; i++) {
      const awake = rnd(i, j, 1) < 0.34
      const a = awake ? 0.3 + 0.7 * rnd(i, j, 2) ** 1.4 : rnd(i, j, 6) < 0.14 ? 0.08 : 0
      const blind = rnd(i, j, 8) < 0.45 ? 6 + ((rnd(i, j, 9) * 4) | 0) : 99
      const shift = rnd((i / (4 + (j % 5))) | 0, j, 3)
      const g = shift < (late ? 0.85 : 0.2) ? 0.24 + 0.5 * rnd(i, j, 4) ** 2 : rnd(i, j, 10) < 0.07 ? 0.3 : 0.035
      const warm = rnd(i, j, 7)
      for (let y = 0; y < px; y++)
        for (let x = 0; x < px; x++) {
          const o = ((j * px + y) * size + i * px + x) * 4
          const pane = x > 3 && x < 12 && y > 2 && y < 13
          const wide = x > 1 && x < 15 && y > 3 && y < 13
          data[o] = pane ? a * 255 * (x === 7 || x === 8 ? 0.6 : 1) * (y > blind ? 0.5 : 1) : 0
          data[o + 1] = wide ? g * 255 * (y > 9 ? 1 : 0.62) : 0
          data[o + 2] = warm * 255
          data[o + 3] = pane ? 255 : 0
        }
    }
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}

// The light of lamps, shops and cars that a street throws on its houses. `v` is
// the height above the street in metres. It ends a little below the street, because the
// rims of far walls are read at places deep under ground.
export const uplight = (v) => {
  const h = max(v, -3)
  return sodium.mul(exp(h.div(-6.5)).mul(1.5).add(exp(h.div(-30)).mul(0.3)))
}

// House walls: uv in metres, u from 4096 on are offices.
export function walls() {
  const at = uv()
  const u = at.x.mod(4096)
  const office = step(4096, at.x)
  const pane = texture(windows(), vec2(u.div(3.2), at.y.div(3.7)).div(64))
  const house = hash(floor(u.div(38)).add(office.mul(977)).toUint())
  const lit = mix(pane.r, pane.g, office).mul(house.mul(1.5).add(0.55))
  const warm = mix(vec3(1, 0.47, 0.14), vec3(1, 0.72, 0.4), pane.b)
  const cool = mix(vec3(1, 0.76, 0.46), vec3(0.86, 0.94, 1), step(0.78, house))
  // Shops, some of them still open.
  const trade = hash(floor(u.div(7)).add(31000).toUint())
  const shop = smoothstep(0.3, 0.8, at.y)
    .mul(smoothstep(4.6, 4, at.y))
    .mul(step(trade, 0.66))
    .mul(fract(trade.mul(17)).mul(0.9).add(0.45))
  const paint = tint.mul(mix(mix(float(1), 0.3, pane.a), 0.5, office))
  // Curtain walls of glass hold a dull picture of the sky.
  const sheen = vec3(0.02, 0.028, 0.052).mul(at.y.div(90).min(1).mul(0.8).add(0.45)).mul(office)
  const color = paint
    .mul(light().add(uplight(at.y)))
    .add(sheen)
    .add(mix(warm, cool, office).mul(lit).mul(2.2))
    .add(mix(vec3(1, 0.6, 0.26), vec3(1, 0.88, 0.68), fract(trade.mul(5))).mul(shop).mul(1.5))
  return plain(film(color), lit.mul(0.26).add(shop.mul(0.2)).add(baked.mul(0.04)))
}

// Flat roofs. The normal holds half the width and depth of the roof, uv the
// distance from its middle: a parapet runs along the edge, and between tar and
// gravel stand vents, hatches and now and then a lit skylight.
export function lids() {
  const half = attribute('normal', 'vec3')
  const at = uv()
  const px = max(fwidth(at.x), fwidth(at.y)).add(0.02)
  const inside = min(half.x.sub(abs(at.x)), half.z.sub(abs(at.y)))
  const coping = smoothstep(px, px.negate(), inside.sub(0.7))
  const foot = smoothstep(0.7, 3.4, inside).mul(0.4).add(0.6)
  const world = positionWorld.xz
  const grime = mx_noise_float(world.mul(0.17)).mul(0.24).add(mx_noise_float(world.mul(0.9)).mul(0.14)).add(1)
  const grid = world.div(vec2(5.3, 6.1))
  const cell = floor(grid)
  const dice = hash(cell.x.mul(157).add(cell.y.mul(31)).add(400000).toUint())
  const within = fract(grid).sub(0.5).mul(vec2(5.3, 6.1)).sub(vec2(fract(dice.mul(7)).sub(0.5), fract(dice.mul(13)).sub(0.5)).mul(1.8))
  const large = vec2(fract(dice.mul(29)).mul(0.9).add(0.5), fract(dice.mul(37)).mul(1).add(0.5))
  const edge = max(abs(within.x).sub(large.x), abs(within.y).sub(large.y))
  const thing = smoothstep(px, px.negate(), edge).mul(step(dice, 0.3)).mul(step(1.6, inside))
  const shade = smoothstep(px.add(1), 0, edge).mul(step(dice, 0.3)).mul(thing.oneMinus())
  const lamp = thing.mul(step(dice, 0.028)).mul(smoothstep(6, 1.5, px))
  const sky = air.above.mul(1.9).add(air.below.mul(0.25))
  const color = tint
    .mul(sky)
    .mul(grime)
    .mul(foot)
    .mul(mix(float(1), 1.9, coping))
    .mul(mix(float(1), 1.7, thing))
    .mul(shade.mul(0.35).oneMinus())
    .add(vec3(1, 0.62, 0.28).mul(lamp).mul(1.4))
  return plain(film(color), lamp.mul(0.3))
}

// The ground between the houses: yards in the dim light of the streets.
export function yards() {
  const world = positionWorld.xz
  const glow = mx_noise_float(world.mul(0.021)).mul(0.5).add(0.5)
  return plain(vec3(0.014, 0.013, 0.014).add(sodium.mul(glow.mul(glow)).mul(0.05)))
}

// Asphalt far below: pools under the lamps, painted lanes, and cars as moving
// lights. uv.x is metres from the middle, uv.y metres along; the red paint holds
// half the width of the road, the green one the dice of the street.
export function roads() {
  const at = uv()
  const half = tint.r.mul(100)
  const dice = tint.g.mul(97)
  const px = fwidth(at.y).add(0.001),
    wide = fwidth(at.x).add(0.001)
  const color = Fn(() => {
    const x = abs(at.x)
    const kerb = smoothstep(half.sub(4.2).sub(wide), half.sub(4.2).add(wide), x)
    const asphalt = mix(vec3(0.034, 0.035, 0.041), vec3(0.1, 0.09, 0.078), kerb)
    // Lamps stand every 28 m on both sides.
    const along = fract(at.y.div(28).add(step(0, at.x).mul(0.5))).sub(0.5).mul(28)
    const aside = x.sub(half.sub(4.6))
    const gone = along.mul(along).add(aside.mul(aside))
    const pool = exp(gone.mul(-0.024))
    const even = exp(aside.mul(aside).mul(-0.024)).mul(0.42)
    const far = smoothstep(4, 16, px)
    const lamp = mix(pool, even, far)
    const c = asphalt.mul(sodium.mul(lamp.mul(3.6).add(0.75))).add(sodium.mul(lamp).mul(0.075)).toVar()
    // The lamps themselves, seen from above.
    const bulb = exp(gone.div(px.mul(px).mul(0.5).add(0.35)).negate()).mul(min(float(1.6).div(px.mul(px).add(0.4)), 1))
    c.addAssign(vec3(1, 0.74, 0.44).mul(bulb).mul(far.oneMinus()).mul(1.3))
    // Shop windows throw their light over the pavement.
    const shops = hash(floor(at.y.div(9)).add(dice.mul(31)).add(step(0, at.x).mul(700)).add(70000).toUint())
    c.addAssign(mix(vec3(1, 0.6, 0.28), vec3(1, 0.85, 0.66), fract(shops.mul(9))).mul(kerb).mul(step(shops, 0.6)).mul(0.085))
    // Paint on the wet road.
    const line = smoothstep(0.16, 0.05, abs(fract(x.div(3.4)).sub(0.5).abs().sub(0.5)).mul(3.4).sub(wide))
    c.addAssign(vec3(0.12, 0.1, 0.07).mul(line).mul(step(fract(at.y.div(7)), 0.45)).mul(kerb.oneMinus()).mul(smoothstep(1.6, 0.4, wide)))
    // Traffic comes in waves, as the lights change. In every lane the cars keep
    // their distance and their speed.
    const lane = floor(x.div(3.4))
    const inside = step(x, half.sub(5)).mul(step(0.5, half.sub(5).div(3.4)))
    const way = select(at.x.greaterThan(0), float(1), float(-1))
    const speed = hash(lane.add(dice).add(way.mul(3)).add(40).toUint()).mul(5).add(9)
    const run = at.y.sub(way.mul(speed).mul(air.clock))
    const wave = smoothstep(-0.45, 0.3, mx_noise_float(vec2(run.div(72), lane.mul(3.7).add(dice.mul(11)).add(way))))
    const gap = float(12)
    const slot = floor(run.div(gap))
    const there = step(hash(slot.add(5000).add(lane.mul(911)).add(dice.mul(17)).add(way.mul(50)).toUint()), wave.mul(0.62).add(0.16))
    const spot = fract(run.div(gap)).sub(0.5).mul(gap)
    const across = fract(x.div(3.4)).sub(0.5).mul(3.4)
    const off = across.abs().sub(0.62)
    const lampRow = exp(off.mul(off).mul(float(-7).div(wide.mul(wide).mul(2).add(1))))
    const size = max(px.mul(0.55), 0.7)
    const point = spot.div(size)
    const head = exp(point.mul(point).negate()).mul(min(float(1.25).div(size), 1))
    // The beam lies on the asphalt in front of the car.
    const beam = exp(across.mul(across).mul(-0.9)).mul(smoothstep(0, 1.4, spot.mul(way))).mul(exp(spot.mul(way).max(0).mul(-0.34)))
    const from = normalize(positionWorld.sub(cameraPosition).xz)
    // Whoever comes towards us shows white lamps, whoever leaves red ones.
    const facing = select(tint.b.greaterThan(0.5), from.x, from.y.negate()).mul(way)
    const shown = mix(vec3(1, 0.9, 0.72), vec3(1, 0.06, 0.03), smoothstep(-0.12, 0.12, facing))
    const near = there.mul(inside)
    const dots = near.mul(lampRow).mul(head).mul(2.4)
    // On the wet asphalt every lamp draws a long streak towards the eye.
    const trail = inside.mul(lampRow).mul(wave).mul(0.17)
    const ribbon = inside.mul(wave.mul(0.24).add(0.1))
    c.addAssign(mix(shown.mul(dots.add(trail)).add(vec3(0.34, 0.29, 0.22).mul(near).mul(beam)), mix(vec3(1, 0.7, 0.4), shown, 0.6).mul(ribbon), far))
    return vec4(film(c), mix(dots, ribbon.mul(0.6), far).add(lamp.mul(0.12)).add(bulb.mul(0.4)))
  })()
  return plain(color.rgb, color.a.mul(0.5))
}

// Water between the shores. It mirrors the last light of the sky, the lamps of
// the other bank as long trembling streaks, the moon, and the strings of light on
// the bridge from `a` to `b`. uv.x runs from the near shore to the far one.
export function rivers(a, b) {
  const color = Fn(() => {
    const ray = positionWorld.sub(cameraPosition)
    const flat = max(length(ray.xz), 1)
    const dir = normalize(ray)
    const turn = atan(ray.x, ray.z.negate())
    const time = air.clock
    const px = fwidth(flat).add(0.01)
    const swell = mx_noise_float(vec3(positionWorld.xz.mul(0.032), time.mul(0.22))).mul(0.6)
    // Crests lie across the wind and are seen from high above: short dashes, not dots.
    // Whatever gets finer than the picture fades before it can flicker.
    const flow = vec2(dot(positionWorld.xz, vec2(moon.z, -moon.x)), dot(positionWorld.xz, vec2(moon.x, moon.z)))
    const chop = mx_noise_float(vec3(flow.div(vec2(27, 8)), time.mul(0.35))).mul(smoothstep(7, 2.5, px))
    const crest = mx_noise_float(vec3(flow.div(vec2(8.5, 2.1)), time.mul(0.6))).mul(smoothstep(2.1, 0.8, px))
    const wave = swell.add(chop.mul(0.5))
    const grazing = pow(abs(dir.y).oneMinus(), 4)
    const sky = horizon(normalize(vec3(dir.x, abs(dir.y).mul(0.7).add(0.03), dir.z)))
    const c = vec3(0.007, 0.012, 0.024).add(sky.mul(grazing.mul(0.8).add(0.08)).mul(wave.mul(0.5).add(0.85))).toVar()
    // Broken into glints by the chop.
    const broken = smoothstep(0.02, 0.5, crest.mul(1.05).add(chop.mul(0.55)).add(swell.mul(0.5)).add(0.08))
    const f = turn.mul(58)
    const cell = floor(f)
    const dice = hash(cell.add(3000).toUint())
    const off = fract(f).sub(0.5).add(wave.mul(0.26))
    const reach = uv().x
    const streak = exp(off.mul(off).mul(reach.mul(30).add(11)).negate())
      .mul(step(0.3, dice))
      .mul(fract(dice.mul(11)).mul(0.9).add(0.25))
      .mul(exp(reach.oneMinus().mul(fract(dice.mul(23)).mul(-3).sub(1.1))))
    const paint = select(dice.greaterThan(0.93), vec3(1, 0.16, 0.1), select(dice.greaterThan(0.86), vec3(0.9, 0.93, 1), vec3(1, 0.55, 0.2)))
    const glints = streak.mul(broken.mul(0.85).add(0.15)).toVar()
    c.addAssign(paint.mul(glints))
    // The path of the moon.
    const away = turn.sub(Math.atan2(moon.x, -moon.z)).div(0.05)
    const path = exp(away.mul(away).negate()).mul(broken.mul(0.9).add(0.06))
    c.addAssign(vec3(1, 0.66, 0.32).mul(path).mul(0.6))
    // Look along the ray to the line of the bridge. Its lamps hang high, so their
    // image lies well in front of it.
    const d = ray.xz.div(flat)
    const line = vec2(b[0] - a[0], b[1] - a[1])
    const to = vec2(a[0], a[1]).sub(positionWorld.xz)
    const det = d.x.mul(line.y).sub(d.y.mul(line.x))
    const ahead = to.x.mul(line.y).sub(to.y.mul(line.x)).div(det).clamp(0, 4000)
    const share = to.x.mul(d.y).sub(to.y.mul(d.x)).div(det).clamp(0, 1)
    const on = smoothstep(20, 150, ahead).mul(smoothstep(0.02, 0.16, share)).mul(smoothstep(0.98, 0.84, share))
    const bead = fract(share.mul(30)).sub(0.5).add(wave.mul(0.34))
    const strings = on.mul(exp(ahead.div(-190))).mul(exp(bead.mul(bead).mul(-16)).add(0.05)).mul(broken)
    c.addAssign(vec3(1, 0.6, 0.24).mul(strings).mul(1.5))
    return vec4(film(c), glints.add(strings).add(path.mul(0.6)))
  })()
  return plain(color.rgb, color.a.mul(0.14))
}
