import * as T from 'three/webgpu'
import {
  abs,
  cameraPosition,
  clamp as limit,
  dot,
  exp,
  Fn,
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
import { clamp, smooth } from './utils.js'

// One evening on the way down: golden sun at the shrine, sunset on the stage of
// the temple, lanterns in the blue hour. Every light and every material reads its
// share from here, so nothing falls out of tune.
export const air = {
  clock: uniform(0),
  // Direction of the sun. It stays over the painted one, a little to the right of
  // north, and only goes down.
  sun: uniform(new T.Vector3(0.66, 0.2, -0.72)),
  // Direct sunlight, and its colour where it shines through leaves or off tiles.
  shine: uniform(1),
  gold: uniform(new T.Color(1, 0.6, 0.3)),
  // Haze in the basin: thin everywhere, dense near the ground.
  thin: uniform(0.0001),
  dense: uniform(0.0006),
  cool: uniform(new T.Color()),
  warm: uniform(new T.Color()),
  // Mist among the bamboo, smoke in the market street.
  thick: uniform(0),
  veil: uniform(new T.Color()),
  // Colour of the light that comes from the whole sky, for leaves and people that
  // carry their own shading, and what a wet roof mirrors.
  tint: uniform(new T.Color(1, 1, 1)),
  sheen: uniform(new T.Color()),
  // 0 while the sun is up, 1 in the blue hour.
  night: uniform(0),
  // How far the lanterns are lit, the rooms behind their paper windows, and the
  // candles in the lanterns of the shrine and the temple.
  lamps: uniform(0),
  first: uniform(0),
  rooms: uniform(0),
  candles: uniform(0),
  // Wet stone, mossy stone, and red light between the gates.
  damp: uniform(0.5),
  moss: uniform(1),
  gates: uniform(0),
  // The painted sky: how far its picture has sunk, how much it has been raised,
  // and the colours it takes on.
  sink: uniform(0),
  raise: uniform(0),
  dusk: uniform(0),
  // 1 over the yard of the shrine, where the upper sky is darker, and whether the sun itself
  // can be seen.
  deep: uniform(0),
  disc: uniform(1),
  // 1 under the glass roof of the market street.
  inside: uniform(0),
  // The name of the city is a lantern as large as a house: the middle of it, half of its
  // size, and how much light it gives.
  name: uniform(new T.Vector3()),
  span: uniform(new T.Vector3()),
  shown: uniform(0),
}

// Haze thickens towards the floor of the basin and glows towards the sun. Gives what the
// air on the way to a point adds to its colour, and how much of the colour it leaves (w).
const low = -560,
  thickness = 118
export const throughAir = Fn(([at]) => {
  const ray = at.sub(cameraPosition)
  const away = max(length(ray), 0.01)
  const glow = pow(max(dot(ray.div(away), air.sun), 0), 6)
  const haze = mix(air.cool, air.warm, glow.mul(0.9).add(0.1))
  const from = exp(cameraPosition.y.sub(low).div(-thickness)),
    to = exp(at.y.sub(low).div(-thickness))
  const rise = ray.y
  const mean = select(abs(rise).lessThan(1), from, from.sub(to).mul(thickness).div(rise))
  const far = exp(away.mul(air.thin.add(air.dense.mul(limit(mean, 0, 1.2)))).negate()).oneMinus()
  // Mist belongs to the grove: it does not grow any thicker beyond its edge, and there is
  // none over the basin far below.
  const smoke = min(away, 260).mul(air.thick).mul(smoothstep(-95, -30, rise))
  const clear = exp(smoke.mul(smoke).negate())
  return vec4(mix(air.veil.mul(glow.mul(0.8).add(1)), haze.mul(far), clear), far.oneMinus().mul(clear))
})
export const fog = Fn(() => {
  const way = throughAir(positionWorld).toVar()
  return vec4(output.rgb.mul(way.w).add(way.xyz), output.a)
})()

// The moods of the evening by place: colour and power of the sun, how high it
// stands in degrees, light from the sky and from the ground, haze away from the
// sun and towards it, how dense it is, light on leaves and people.
const moods = [
  // Dim under the eaves of the hall and in the yard, so that the lanterns show.
  {
    at: 0,
    sun: [1, 0.64, 0.34],
    power: 4.6,
    high: 15,
    sky: [0.62, 0.66, 0.98],
    ground: [0.84, 0.56, 0.4],
    fill: 1.3,
    cool: [0.29, 0.26, 0.38],
    warm: [0.94, 0.48, 0.2],
    dense: 0.0013,
    tint: [0.92, 0.82, 0.74],
    sheen: [0.5, 0.44, 0.5],
  },
  {
    at: 270,
    sun: [1, 0.68, 0.36],
    power: 5,
    high: 14,
    sky: [0.6, 0.7, 0.98],
    ground: [0.86, 0.6, 0.38],
    fill: 1.5,
    cool: [0.27, 0.27, 0.37],
    warm: [0.92, 0.5, 0.2],
    dense: 0.0008,
    tint: [1, 0.92, 0.82],
    sheen: [0.5, 0.46, 0.5],
  },
  {
    at: 330,
    sun: [1, 0.64, 0.32],
    power: 5.2,
    high: 13,
    sky: [0.66, 0.62, 0.8],
    ground: [1, 0.44, 0.24],
    fill: 1.45,
    cool: [0.27, 0.26, 0.36],
    warm: [0.94, 0.48, 0.18],
    dense: 0.0008,
    tint: [0.98, 0.88, 0.78],
    sheen: [0.5, 0.42, 0.46],
  },
  {
    at: 840,
    sun: [1, 0.62, 0.3],
    power: 5.1,
    high: 12,
    sky: [0.66, 0.6, 0.76],
    ground: [1, 0.46, 0.24],
    fill: 1.4,
    cool: [0.26, 0.25, 0.36],
    warm: [0.95, 0.46, 0.17],
    dense: 0.0008,
    tint: [0.98, 0.86, 0.74],
    sheen: [0.5, 0.42, 0.46],
  },
  {
    at: 900,
    sun: [1, 0.76, 0.4],
    power: 4.6,
    high: 20,
    sky: [0.72, 0.9, 0.5],
    ground: [0.56, 0.6, 0.26],
    fill: 1.55,
    cool: [0.24, 0.26, 0.32],
    warm: [0.95, 0.52, 0.2],
    dense: 0.0008,
    tint: [0.98, 0.98, 0.72],
    sheen: [0.42, 0.46, 0.34],
  },
  {
    at: 1240,
    sun: [1, 0.66, 0.32],
    power: 4.4,
    high: 15,
    sky: [0.7, 0.8, 0.5],
    ground: [0.56, 0.54, 0.26],
    fill: 1.45,
    cool: [0.24, 0.23, 0.33],
    warm: [0.98, 0.44, 0.16],
    dense: 0.0008,
    tint: [0.98, 0.9, 0.66],
    sheen: [0.44, 0.4, 0.38],
  },
  {
    at: 1300,
    sun: [1, 0.55, 0.25],
    power: 5,
    high: 10,
    sky: [0.66, 0.6, 0.84],
    ground: [0.92, 0.56, 0.4],
    fill: 1.35,
    cool: [0.24, 0.21, 0.32],
    warm: [1, 0.4, 0.15],
    dense: 0.0008,
    tint: [1, 0.82, 0.72],
    sheen: [0.56, 0.4, 0.42],
  },
  {
    at: 1470,
    sun: [1, 0.47, 0.2],
    power: 5,
    high: 8,
    sky: [0.64, 0.52, 0.8],
    ground: [0.92, 0.48, 0.38],
    fill: 1.3,
    cool: [0.24, 0.19, 0.31],
    warm: [1, 0.36, 0.13],
    dense: 0.00085,
    tint: [1, 0.76, 0.66],
    sheen: [0.66, 0.36, 0.34],
  },
  {
    at: 1610,
    sun: [1, 0.42, 0.2],
    power: 4.4,
    high: 7,
    sky: [0.6, 0.48, 0.8],
    ground: [0.8, 0.42, 0.4],
    fill: 1.3,
    cool: [0.22, 0.17, 0.3],
    warm: [0.95, 0.31, 0.13],
    dense: 0.00085,
    tint: [0.96, 0.7, 0.64],
    sheen: [0.62, 0.33, 0.34],
  },
  {
    at: 1760,
    sun: [1, 0.4, 0.3],
    power: 1.9,
    high: 9,
    sky: [0.5, 0.48, 0.86],
    ground: [0.5, 0.36, 0.44],
    fill: 1.36,
    cool: [0.17, 0.15, 0.3],
    warm: [0.7, 0.24, 0.15],
    dense: 0.0009,
    tint: [0.76, 0.6, 0.68],
    sheen: [0.5, 0.3, 0.36],
  },
  {
    at: 1960,
    sun: [0.9, 0.4, 0.42],
    power: 0.95,
    high: 14,
    sky: [0.36, 0.41, 0.86],
    ground: [0.32, 0.27, 0.42],
    fill: 1.28,
    cool: [0.1, 0.11, 0.25],
    warm: [0.42, 0.17, 0.16],
    dense: 0.00095,
    tint: [0.5, 0.46, 0.66],
    sheen: [0.32, 0.23, 0.35],
  },
  {
    at: 2180,
    sun: [0.62, 0.36, 0.5],
    power: 0.6,
    high: 20,
    sky: [0.26, 0.35, 0.86],
    ground: [0.2, 0.2, 0.4],
    fill: 1.15,
    cool: [0.055, 0.075, 0.2],
    warm: [0.22, 0.11, 0.15],
    dense: 0.001,
    tint: [0.3, 0.33, 0.58],
    sheen: [0.17, 0.17, 0.33],
  },
  {
    at: 2340,
    sun: [0.42, 0.4, 0.78],
    power: 0.45,
    high: 30,
    sky: [0.2, 0.3, 0.8],
    ground: [0.15, 0.17, 0.38],
    fill: 1.05,
    cool: [0.03, 0.05, 0.15],
    warm: [0.13, 0.08, 0.13],
    dense: 0.001,
    tint: [0.2, 0.25, 0.5],
    sheen: [0.1, 0.13, 0.28],
  },
  {
    at: 2700,
    sun: [0.36, 0.4, 0.8],
    power: 0.42,
    high: 34,
    sky: [0.17, 0.27, 0.74],
    ground: [0.12, 0.15, 0.34],
    fill: 1.05,
    cool: [0.022, 0.042, 0.13],
    warm: [0.11, 0.07, 0.12],
    dense: 0.001,
    tint: [0.17, 0.22, 0.46],
    sheen: [0.08, 0.11, 0.25],
  },
  {
    at: 3110,
    sun: [0.34, 0.4, 0.8],
    power: 0.4,
    high: 34,
    sky: [0.16, 0.26, 0.72],
    ground: [0.12, 0.15, 0.32],
    fill: 1.05,
    cool: [0.02, 0.038, 0.12],
    warm: [0.1, 0.065, 0.115],
    dense: 0.001,
    tint: [0.16, 0.21, 0.44],
    sheen: [0.07, 0.1, 0.24],
  },
]
const now = {}
// The mood at a place. The same object is filled again every time.
function moodAt(s) {
  let i = 1
  while (i < moods.length - 1 && s > moods[i].at) i++
  const a = moods[i - 1],
    b = moods[i]
  const t = clamp((s - a.at) / (b.at - a.at), 0, 1)
  for (const key in a) {
    if (Array.isArray(a[key])) now[key] = a[key].map((v, j) => v + (b[key][j] - v) * t)
    else now[key] = a[key] + (b[key] - a[key]) * t
  }
  return now
}
const set = (color, rgb) => color.setRGB(...rgb)
const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// The sun of the painting stands 41.6 degrees to the right of north.
const side = 0.727
// Where the sun of the painted sky has got to: raised at first, at the ridge when
// the rider leaves the stage of the temple, behind the hills soon after.
const course = (s) => 0.034 - 0.05 * smooth(120, 1560, s) - 0.075 * smooth(1590, 1960, s)

const paper = [1, 0.74, 0.46]
// Called once per frame instead of the light settings of the old town.
export function weather({ sun, sunlight, bounce, lamp }, light, height, clock, first) {
  const { at, tunnel, grove, gates } = light
  const mood = moodAt(at)
  const lift = (mood.high * Math.PI) / 180
  sunlight.set(Math.sin(side) * Math.cos(lift), Math.sin(lift), -Math.cos(side) * Math.cos(lift))
  air.sun.value.copy(sunlight)
  sunlight.multiplyScalar(62)
  const day = 1 - smooth(1700, 1860, at)
  // Once the sun has set there are no shadows left to draw. The first picture of a visit asks
  // for them at any hour, or their shaders would be built in the middle of a later ride. At
  // night the light stands so far away for it that nothing is left in the map.
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = day > 0 || first
  if (first && day <= 0) sunlight.multiplyScalar(1000)
  set(sun.color, mood.sun)
  sun.intensity = mood.power * (1 - tunnel)
  set(bounce.color, blend(mood.sky, paper, tunnel))
  set(bounce.groundColor, blend(mood.ground, paper, tunnel * 0.8))
  bounce.intensity = mood.fill * (1 - 0.12 * gates) * (1 - tunnel) + 1.15 * tunnel
  lamp.color.setRGB(1, 0.8, 0.55)
  lamp.intensity = 0
  air.clock.value = clock
  air.shine.value = day * (1 - tunnel)
  set(air.gold.value, mood.sun)
  air.thin.value = 0.00009
  air.dense.value = mood.dense
  set(air.cool.value, mood.cool)
  set(air.warm.value, mood.warm)
  // Mist hangs between the bamboo, but not over the open ravine.
  air.thick.value = 0.0068 * grove * (1 - 0.88 * smooth(1092, 1112, at) * smooth(1180, 1162, at)) + 0.007 * tunnel
  set(air.veil.value, blend([0.6, 0.62, 0.3], [0.3, 0.17, 0.09], tunnel))
  set(air.tint.value, blend(mood.tint, [0.86, 0.62, 0.42], tunnel))
  set(air.sheen.value, mood.sheen)
  air.night.value = light.night
  // The first lamps in the plain, while the sun is still above the hills.
  air.first.value = smooth(1420, 1620, at)
  air.lamps.value = smooth(1690, 2080, at)
  air.rooms.value = 0.25 * smooth(1300, 1650, at) + 0.75 * smooth(1680, 1990, at)
  air.candles.value = 0.62 * smooth(1700, 1690, at)
  air.damp.value = 0.55 + 0.45 * smooth(1500, 2000, at)
  air.moss.value = 1 - 0.55 * smooth(1690, 1760, at)
  air.gates.value = gates
  // The sky is rose and violet from the start: under a yellow one no lantern would show.
  air.dusk.value = Math.max(0.9, light.dusk)
  air.deep.value = 1 - smooth(60, 330, at)
  air.disc.value = smooth(60, 100, at)
  air.sink.value = course(at)
  // The far hills stand higher the further the rider has come down.
  air.raise.value = 17 + 22 * smooth(-60, -520, height)
  air.inside.value = tunnel
  // The picture for reflections in standing water.
  reflected.setRGB(...blend([1, 0.94, 0.9], mood.tint, smooth(600, 1500, at)))
}
export const reflected = new T.Color(1, 1, 1)

const gloves = new T.Color()
// The rider's gloves and handlebars take part in the evening.
export function lamps({ sun, fill, rim }, light, yaw, clock, lit) {
  const { at, tunnel, gates, grove, night } = light
  const mood = moodAt(at)
  const lift = (mood.high * Math.PI) / 180
  set(sun.color, mood.sun)
  const x = Math.sin(side) * Math.cos(lift),
    z = -Math.cos(side) * Math.cos(lift)
  sun.position.set(x * Math.cos(yaw) + z * Math.sin(yaw), Math.sin(lift) + 0.25, -x * Math.sin(yaw) + z * Math.cos(yaw)).multiplyScalar(10)
  const day = 1 - smooth(1640, 1830, at)
  // Bars of light run over the hands between the gates.
  const bars = 1 - gates * (0.42 + 0.2 * Math.sin(at * 6.9))
  sun.intensity = (3.7 * day * (1 - 0.35 * grove) * bars + 0.5 * mood.power * (1 - day)) * (1 - tunnel)
  gloves.setRGB(...blend(mood.sky, [1, 1, 1], 0.4))
  fill.color.copy(gloves)
  set(fill.groundColor, blend(mood.ground, [1, 1, 1], 0.2))
  fill.intensity = (1.7 - 0.55 * night) * (1 - tunnel) + 1.1 * tunnel
  // Lanterns passing by on either side.
  rim.color.setRGB(1, 0.62, 0.3)
  rim.position.set(lit.side * 3, 1.6, -2)
  rim.intensity = 0.25 + 0.9 * day * (1 - gates * 0.4) + 3.2 * lit.power
}
