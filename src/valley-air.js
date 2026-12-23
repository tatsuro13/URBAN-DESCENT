import * as T from 'three/webgpu'
import {
  Fn,
  abs,
  cameraPosition,
  clamp as limit,
  dot,
  exp,
  length,
  max,
  min,
  mix,
  output,
  positionWorld,
  pow,
  select,
  smoothstep,
  uniform,
  vec4,
} from 'three/tsl'
import { douro } from './courses/douro.js'
import { clamp, smooth } from './utils.js'

// Light and air of the valley: a low golden sun over a sea of mist at the top,
// white glowing mist in the forest, clear morning light from the terraces down.
// The materials read the same values as the lamps, so nothing falls out of tune.
export const air = {
  clock: uniform(0),
  sun: uniform(new T.Vector3(0.6, 0.3, -0.7)),
  // Share of direct sunlight that reaches the ground.
  shine: uniform(1),
  thin: uniform(0.0002),
  cool: uniform(new T.Color()),
  warm: uniform(new T.Color()),
  thick: uniform(0),
  veil: uniform(new T.Color()),
  soot: uniform(new T.Color(0.03, 0.02, 0.014)),
  // 1 in the wine cellar.
  inside: uniform(0),
  // Above the mist the distant valley is drawn less deep, see `settled`.
  squash: uniform(1),
  // First light at the top, 0 once the day has come.
  early: uniform(1),
  // How much of the sea of mist is seen from above.
  sea: uniform(1),
  // The mood of the painted sky, trees and vines, which carry their own light.
  tint: new T.Color(1, 1, 1),
}
air.tintNode = uniform(air.tint)

// The bank of mist that holds the forest. It lies on the falling back of the
// spur between the saddle and the first terraces and gets thinner at both ends.
// `depth` sums it up along the line of sight, so the rider sees it coming, rides
// in and sees the light through it before the last trees.
const bank = { from: 612, to: 1000, ramp: 100, fade: 130, density: 0.0225 }
const total = (x) => {
  const t = limit(x, 0, 1)
  return t
    .mul(t)
    .mul(t)
    .mul(t.mul(0.5).oneMinus())
    .add(max(x.sub(1), 0))
}
const sum = (d) =>
  total(d.sub(bank.from).div(bank.ramp))
    .mul(bank.ramp)
    .sub(total(d.sub(bank.to).div(bank.fade)).mul(bank.fade))
// Height above the sloping top of the bank.
const above = (at) => at.y.add(161).sub(at.z.add(654).mul(0.255))
export const depth = Fn(([ray, away]) => {
  const from = above(cameraPosition),
    to = above(cameraPosition.add(ray))
  // The part of the line below the top, as shares of its length.
  const cross = from.div(from.sub(to).add(select(abs(from.sub(to)).lessThan(0.001), 0.002, 0)))
  const start = select(from.greaterThan(0), select(to.greaterThan(0), 1, cross), 0),
    end = select(to.greaterThan(0), select(from.greaterThan(0), 1, cross), 1)
  const near = cameraPosition.z.negate().sub(ray.z.mul(start)),
    far = cameraPosition.z.negate().sub(ray.z.mul(end))
  const run = far.sub(near)
  const level = abs(run).lessThan(0.6)
  const mean = sum(select(level, near.add(0.6), far))
    .sub(sum(near))
    .div(select(level, 0.6, run))
  // It is as wide as the back of the spur.
  const aside = abs(cameraPosition.x.add(ray.x.mul(start.add(end).mul(0.5))))
  const forest = mean
    .mul(end.sub(start))
    .mul(away)
    .mul(bank.density)
    .mul(smoothstep(330, 170, aside))
  // On the ridge the sea of mist begins just below the lane.
  const high = cameraPosition.y.add(186),
    low = high.add(ray.y)
  const under = limit(low.negate().div(max(high.sub(low), 0.01)), 0, 1)
  const pool = under
    .mul(min(away, 170))
    .mul(0.013)
    .mul(smoothstep(430, 170, away))
    .mul(air.sea)
    .mul(smoothstep(-6, 8, high))
  return forest.add(pool)
})

// Haze thickens with distance and glows towards the sun. Mist closes in much
// faster and hides everything beyond a few dozen metres.
const throughAir = Fn(([color, at]) => {
  const ray = at.sub(cameraPosition)
  const away = max(length(ray), 0.01)
  const glow = pow(max(dot(ray.div(away), air.sun), 0), 5)
  const haze = mix(air.cool, air.warm, glow.mul(0.85).add(0.15))
  const far = exp(away.mul(air.thin).negate()).oneMinus()
  const deep = depth(ray, away)
  const smoke = away.mul(air.thick)
  const mist = exp(deep.mul(deep).negate())
  return mix(
    mix(mix(color, haze, far), air.veil.mul(glow.mul(0.5).add(1)), mist.oneMinus()),
    air.soot,
    exp(smoke.mul(smoke).negate()).oneMinus(),
  )
})
export const fog = vec4(throughAir(output.rgb, positionWorld), output.a)

// Lamps hang along the wine cellar. Their light is laid into the colours of the
// vault, the floor and the casks: bright pools with dark stretches in between.
export const [cellar] = douro.tunnels
export const lamps = []
for (let s = cellar[0] + 4; s < cellar[1]; s += 9) lamps.push(s)
export function lampLight(s, k = 1) {
  const d = Math.min(...lamps.map((l) => Math.abs(l - s)))
  const f = k * (0.2 + 1.3 * Math.exp(-((d / 2.4) ** 2)))
  // Daylight reaches in a little way from both gates.
  const door = k * Math.max(0, 0.9 - (s - cellar[0]) / 9, 1.1 - (cellar[1] - s) / 11)
  return [f + door, f * 0.8 + door * 0.94, f * 0.56 + door * 0.84]
}

const set = (color, rgb) => color.setRGB(...rgb)
const ember = new T.Color(1, 0.84, 0.62)
const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

const dawn = {
  sun: [1, 0.6, 0.28],
  sky: [0.56, 0.68, 1],
  ground: [0.92, 0.62, 0.4],
  cool: [0.13, 0.2, 0.37],
  warm: [0.62, 0.3, 0.16],
  tint: [1, 0.86, 0.72],
}
const day = {
  sun: [1, 0.87, 0.68],
  sky: [0.7, 0.83, 1],
  ground: [0.86, 0.68, 0.48],
  cool: [0.36, 0.48, 0.62],
  warm: [0.78, 0.72, 0.58],
  tint: [1, 0.98, 0.94],
}
const white = {
  veil: [0.9, 0.86, 0.77],
  sun: [1, 0.86, 0.66],
  sky: [0.98, 0.97, 0.94],
  ground: [0.84, 0.78, 0.62],
}

// Called once per frame instead of the light settings of the old town.
export function weather({ sun, sunlight, bounce, lamp }, { tunnel, dusk, shade, mist }, height, clock) {
  const early = clamp(dusk / 0.62, 0, 1)
  const hidden = 0.86 * mist
  const pick = (key) => blend(day[key], dawn[key], early)
  // The sun climbs from 17 to 46 degrees and stays over the painted one.
  const lift = ((46 - 29 * early) * Math.PI) / 180,
    side = 0.77
  sunlight.set(Math.sin(side) * Math.cos(lift), Math.sin(lift), -Math.cos(side) * Math.cos(lift))
  air.sun.value.copy(sunlight)
  sunlight.multiplyScalar(58)
  // The mirror in the river shares the shadows of the frame.
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  set(sun.color, blend(pick('sun'), white.sun, mist))
  sun.intensity = (3.9 + 0.7 * early) * (1 - tunnel) * (1 - hidden)
  set(bounce.color, blend(pick('sky'), white.sky, mist))
  set(bounce.groundColor, blend(pick('ground'), white.ground, mist))
  // Underground only the lamps are left.
  bounce.color.lerp(ember, tunnel)
  bounce.groundColor.lerp(ember, tunnel)
  bounce.intensity =
    (1.7 - 0.25 * shade * (1 - mist) + 1.5 * mist - 0.2 * early) * (1 - tunnel) + 1.35 * tunnel
  lamp.color.setRGB(1, 0.86, 0.66)
  lamp.intensity = tunnel * 14
  air.inside.value = tunnel
  air.clock.value = clock
  air.shine.value = (1 - tunnel) * (1 - hidden)
  air.thin.value = 0.00013 + 0.00007 * early
  air.early.value = early
  air.sea.value = 1 - smooth(0.42, 0.9, mist) * (1 - tunnel)
  set(air.cool.value, pick('cool'))
  set(air.warm.value, pick('warm'))
  air.thick.value = 0.027 * tunnel
  // Mist is rosy at first light, white in the forest and by day.
  set(air.veil.value, blend([0.88, 0.63, 0.5], white.veil, smooth(0.1, 0.8, Math.max(mist, 1 - early))))
  air.squash.value = smooth(-292, -196, height)
  set(air.tint, blend(blend(pick('tint'), [0.8, 0.82, 0.8], mist), [0.5, 0.4, 0.3], tunnel))
}
