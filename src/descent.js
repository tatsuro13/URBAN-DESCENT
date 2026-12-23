// Arc length on the map, lateral offset and altitude are in metres.
// Heading is positive clockwise from the river (-Z). Physics and rendering
// sample the same path so railings and landing edges agree with the tyres.
import { clamp } from './utils.js'
// Beyond the historic stairs the route crosses the gorge, runs through the
// viaduct, climbs onto the outer ramparts and descends to the wharf.
export const finishLine = 2600
// Rise above the start of a parabolic kicker, drop below it at the landing.
// The lip tangent sets takeoff velocity independently of the far edge.
export const jumps = [
  { lip: 110, gap: 17, rise: 0.56, drop: 3.32 },
  { lip: 254, gap: 8, rise: 0.3, drop: 0.46 },
  { lip: 404, gap: 9, rise: 0.33, drop: 0.54 },
  { lip: 658, gap: 26, rise: 0.56, drop: 6.1 },
  { lip: 974, gap: 11, rise: 0.28, drop: 0.61 },
  { lip: 1308, gap: 9, rise: 0.29, drop: 0.51 },
  { lip: 1526, gap: 27, rise: 0.5, drop: 5.6 },
  { lip: 1820, gap: 10, rise: 0.32, drop: 0.58 },
  { lip: 2104, gap: 25, rise: 0.54, drop: 5.2 },
  { lip: 2340, gap: 13, rise: 0.34, drop: 0.69 },
  { lip: 2430, gap: 64, rise: 0.83, drop: 15.4 },
]
export const riverJump = jumps.at(-1)
export const steps = [
  [16, 40],
  [66, 76],
  [144, 166],
  [206, 220],
  [290, 318],
  [354, 374],
  [438, 458],
  [482, 516],
  [606, 632],
  [718, 738],
  [846, 880],
  [918, 940],
  [1048, 1076],
  [1164, 1188],
  [1214, 1244],
  [1368, 1404],
  [1488, 1510],
  [1590, 1606],
  [1736, 1768],
  [1878, 1908],
  [1968, 2000],
  [2056, 2084],
  [2180, 2220],
  [2276, 2308],
]
const squares = [
  [80, 140],
  [224, 276],
  [378, 434],
  [458, 480],
  [636, 710],
  [880, 906],
  [944, 1018],
  [1120, 1160],
  [1280, 1356],
  [1432, 1472],
  [1512, 1580],
  [1788, 1868],
  [2012, 2052],
  [2088, 2156],
  [2312, 2376],
  [2560, finishLine + 40],
]
const inSection = (s, ranges) => ranges.some(([a, b]) => s >= a && s < b)
export const stair = (s) => inSection(s, steps)
export const plaza = (s) => inSection(s, squares)
export const bridge = (s) => (s >= 516 && s < 604) || (s >= 1608 && s < 1692) || (s >= 2220 && s < 2276)
export const tunnels = [
  [756, 836],
  [1080, 1116],
  [1912, 1964],
]
export const tunnel = (s) => inSection(s, tunnels)
export const river = (s) => s >= 2376 && s < 2560
export const wood = (s) =>
  s < 16 || bridge(s) || river(s) || jumps.some((j) => s >= j.lip - 6 && s < j.lip + j.gap + 6)
export const gapAt = (s) => jumps.find((j) => s >= j.lip && s < j.lip + j.gap)

export const gates = [
  72, 184, 212, 324, 364, 478, 610, 742, 850, 922, 1022, 1118, 1214, 1280, 1412, 1498, 1590, 1706, 1784, 1898,
  1998, 2070, 2196, 2294, 2378,
]

export const turns = [
  [24, 42, 38],
  [46, 64, -48],
  [71, 90, 16],
  [138, 156, 58],
  [157, 180, -52],
  [185, 205, 42],
  [211, 230, -22],
  [283, 301, -58],
  [310, 329, 36],
  [333, 351, -47],
  [356, 377, 10],
  [436, 453, 61],
  [455, 475, 0],
  [480, 508, -30],
  [530, 572, 11],
  [596, 624, 52],
  [625, 641, 24],
  [704, 729, -49],
  [732, 751, 7],
  [758, 798, 23],
  [808, 836, -8],
  [840, 862, 62],
  [864, 884, -10],
  [910, 943, -63],
  [1009, 1034, 36],
  [1037, 1064, -53],
  [1066, 1082, -21],
  [1090, 1115, 18],
  [1150, 1176, 58],
  [1179, 1205, -50],
  [1208, 1234, 20],
  [1237, 1250, 4],
  [1274, 1294, -42],
  [1346, 1370, 28],
  [1374, 1396, -27],
  [1400, 1428, 58],
  [1440, 1465, 31],
  [1470, 1502, -38],
  [1574, 1604, 14],
  [1608, 1664, -12],
  [1688, 1716, -53],
  [1718, 1744, 57],
  [1746, 1772, -24],
  [1774, 1796, 12],
  [1860, 1886, -54],
  [1888, 1910, 17],
  [1916, 1960, 32],
  [1962, 1986, -40],
  [1988, 2010, 9],
  [2014, 2040, 28],
  [2048, 2074, -46],
  [2078, 2095, -18],
  [2150, 2178, 50],
  [2182, 2209, -34],
  [2220, 2266, 4],
  [2276, 2306, 39],
  [2307, 2322, 33],
  [2380, 2400, 6],
]
// Measured from the centreline to the nearest solid face, including rails.
// At 0.59 m the 860 mm bars have 16 cm of clearance on either side.
export const halfBar = 0.43
const widths = [
  [0, 1.47],
  [10, 1.14],
  [16, 0.79],
  [22, 0.64],
  [27, 0.64],
  [38, 0.91],
  [45, 1.04],
  [54, 0.88],
  [62, 0.7],
  [69, 0.61],
  [74, 0.71],
  [82, 1.88],
  [96, 2.06],
  [107, 1.36],
  [129, 1.78],
  [138, 1.54],
  [146, 0.87],
  [154, 0.63],
  [162, 0.69],
  [169, 0.87],
  [179, 0.84],
  [184, 1],
  [192, 0.77],
  [201, 0.83],
  [209, 0.65],
  [216, 0.62],
  [226, 1.72],
  [238, 2.14],
  [250, 1.37],
  [271, 1.84],
  [281, 1.16],
  [290, 0.86],
  [302, 0.62],
  [309, 0.59],
  [315, 0.69],
  [324, 0.97],
  [335, 0.76],
  [345, 0.89],
  [354, 0.71],
  [362, 0.66],
  [371, 0.76],
  [383, 1.86],
  [396, 1.78],
  [403, 1.33],
  [426, 1.93],
  [434, 0.98],
  [442, 0.84],
  [453, 0.66],
  [460, 1.26],
  [471, 1.87],
  [481, 0.91],
  [489, 0.67],
  [500, 0.62],
  [510, 0.78],
  [519, 1.38],
  [545, 1.11],
  [583, 0.89],
  [600, 1.24],
  [608, 0.87],
  [619, 0.71],
  [626, 0.64],
  [631, 0.74],
  [645, 2.14],
  [660, 1.51],
  [692, 1.85],
  [710, 1.48],
  [718, 0.84],
  [728, 0.72],
  [740, 0.78],
  [749, 0.67],
  [760, 1.23],
  [787, 0.92],
  [807, 0.82],
  [829, 1.23],
  [842, 0.93],
  [850, 0.75],
  [861, 0.68],
  [871, 0.64],
  [878, 0.87],
  [889, 1.98],
  [900, 1.83],
  [910, 0.89],
  [920, 0.75],
  [932, 0.61],
  [939, 0.85],
  [951, 2.17],
  [969, 1.38],
  [1002, 1.98],
  [1016, 1.46],
  [1027, 0.79],
  [1036, 0.73],
  [1048, 0.87],
  [1060, 0.64],
  [1071, 0.67],
  [1085, 1.14],
  [1108, 0.84],
  [1124, 1.92],
  [1153, 1.78],
  [1166, 0.77],
  [1175, 0.61],
  [1181, 0.68],
  [1191, 0.87],
  [1204, 0.75],
  [1213, 0.82],
  [1221, 0.63],
  [1236, 0.61],
  [1245, 0.78],
  [1261, 0.82],
  [1274, 0.73],
  [1289, 2.05],
  [1303, 1.39],
  [1338, 1.94],
  [1354, 1.23],
  [1367, 0.77],
  [1383, 0.64],
  [1398, 0.69],
  [1408, 0.86],
  [1417, 0.81],
  [1427, 1.15],
  [1443, 1.93],
  [1462, 1.62],
  [1476, 0.91],
  [1490, 0.74],
  [1501, 0.61],
  [1509, 0.78],
  [1522, 1.84],
  [1532, 1.4],
  [1566, 2.03],
  [1578, 1.37],
  [1590, 0.77],
  [1599, 0.65],
  [1613, 1.36],
  [1634, 1.15],
  [1657, 0.85],
  [1680, 1.11],
  [1692, 0.98],
  [1703, 0.76],
  [1715, 0.81],
  [1728, 0.86],
  [1743, 0.77],
  [1754, 0.67],
  [1764, 0.61],
  [1776, 0.92],
  [1798, 2.23],
  [1814, 1.35],
  [1844, 1.84],
  [1866, 1.31],
  [1878, 0.77],
  [1891, 0.64],
  [1904, 0.69],
  [1917, 1.28],
  [1938, 0.83],
  [1955, 1.04],
  [1965, 0.87],
  [1976, 0.67],
  [1990, 0.79],
  [2001, 0.65],
  [2017, 2.02],
  [2041, 1.69],
  [2057, 0.85],
  [2067, 0.61],
  [2077, 0.68],
  [2097, 1.89],
  [2108, 1.38],
  [2142, 1.99],
  [2153, 1.16],
  [2167, 0.8],
  [2179, 0.75],
  [2190, 0.61],
  [2202, 0.7],
  [2214, 0.66],
  [2224, 1.28],
  [2244, 0.86],
  [2264, 1.19],
  [2276, 0.83],
  [2287, 0.69],
  [2299, 0.59],
  [2306, 0.79],
  [2319, 2.04],
  [2335, 1.52],
  [2366, 1.98],
  [2400, 3.28],
  [2428, 2.2],
  [2494, 4.8],
  [2560, 2.7],
  [2600, 3.5],
]
function ease(t) {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}
function headingAt(s) {
  let prev = 0
  for (const [a, b, deg] of turns) {
    if (s < a) break
    const next = (deg * Math.PI) / 180
    if (s < b) return prev + (next - prev) * ease((s - a) / (b - a))
    prev = next
  }
  return prev
}
function widthAt(s) {
  let i = 1
  while (i < widths.length && s > widths[i][0]) i++
  if (i === widths.length) return widths.at(-1)[1]
  const [a, x] = widths[i - 1],
    [b, y] = widths[i]
  return x + (y - x) * ease((s - a) / (b - a))
}
function gradient(s) {
  if (s < 1) return 0.12
  if (s < 14) return 0.54
  if (s < 16) return 0.47
  if (stair(s)) return 0.56 + 0.08 * Math.cos(s * 0.094 - 2)
  // The last landing slopes into the gorge, then levels out on the quay.
  const apron = s - riverJump.lip - riverJump.gap
  if (apron >= 0 && river(s)) return (0.46 + 0.38 * ease(apron / 37)) * (1 - ease((apron - 46) / 20))
  for (const j of jumps) {
    if (s >= j.lip - 6 && s < j.lip) return (-j.rise * (s - j.lip + 6)) / 18
    if (s >= j.lip && s < j.lip + j.gap) return (j.drop + j.rise) / j.gap
    if (s >= j.lip + j.gap && s < j.lip + j.gap + 9) return 0.055
  }
  if (bridge(s)) return 0.21 + 0.07 * Math.cos(s * 0.057)
  if (river(s)) return 0.61
  if (tunnel(s)) return 0.145
  if (plaza(s)) return 0.08
  return 0.118 + 0.04 * Math.cos(s * 0.08)
}
const samples = []
const resolution = 10
let x = 0,
  y = 0,
  z = 0
for (let i = 0; i <= (finishLine + 44) * resolution; i++) {
  const s = i / resolution,
    a = headingAt(s + 0.05)
  samples.push({ x, y, z, w: widthAt(s), a: headingAt(s) })
  x += Math.sin(a) / resolution
  z -= Math.cos(a) / resolution
  y -= gradient(s + 0.05) / resolution
}
export function route(s) {
  if (s < 0) return { x: 0, y: -0.12 * s, z: -s, a: 0, w: widths[0][1] }
  const k = Math.min(s * resolution, samples.length - 2),
    i = Math.floor(k)
  const p = samples[i],
    q = samples[i + 1],
    f = k - i
  return {
    x: p.x + f * (q.x - p.x),
    y: p.y + f * (q.y - p.y),
    z: p.z + f * (q.z - p.z),
    a: p.a + f * (q.a - p.a),
    w: p.w + f * (q.w - p.w),
  }
}
export const drop = Math.round(-route(finishLine).y)
export function point(s, lateral = 0, h = 0) {
  const p = route(s)
  return [p.x + Math.cos(p.a) * lateral, p.y + h, p.z + Math.sin(p.a) * lateral]
}
export function curve(s) {
  return route(s + 0.5).a - route(s - 0.5).a
}
export function pitchAt(s, range = 1.2) {
  return Math.atan2(route(s + range).y - route(s - range).y, 2 * range)
}
function gaze(s, pitch) {
  return -0.205 + pitchAt(s + 1.6, 4) * 0.64 + clamp(pitch, -0.54, 0.115) * 0.28
}
export class Descent {
  constructor(emit = () => {}, assist = true, start = 0) {
    if (start !== 0 && !gates.includes(start)) throw new RangeError('Unknown start gate')
    this.firstGate = gates.indexOf(start) + 1
    this.emit = emit
    this.assist = assist
    this.time = this.maxSpeed = this.jumps = this.falls = this.longestAir = 0
    this.passedClose = new Set()
    this.splits = []
    this.restartAt(start)
  }
  get closeCalls() {
    return this.passedClose.size
  }
  restartAt(s) {
    const p = route(s)
    this.player = {
      s,
      x: 0,
      y: p.y,
      // The final checkpoint is a flying start on the steep river approach.
      v: s === gates.at(-1) ? 25 : s > 0 ? 14 : 0,
      angle: 0,
      vx: 0,
      vy: 0,
      lean: 0,
      steer: 0,
      travel: 0,
      pedal: false,
      air: 0,
      flight: false,
      flightTime: 0,
      launch: null,
      tuck: 0,
      shoulder: 0,
      finish: 0,
      pitch: pitchAt(s),
      lookPitch: gaze(s, pitchAt(s)),
      airborneBlend: 0,
      bounce: 0,
      stairs: false,
      brake: false,
      load: 0,
      rush: 0,
      passage: 0,
      near: 0,
      clearance: p.w - halfBar,
      kick: 0,
      strikeSide: 0,
      compression: 0,
      forkRate: 0,
      wallSide: 0,
      enclosed: false,
    }
    this.lastStrike = -1
    this.lastSkim = -1
    this.failure = ''
  }
  recover() {
    if (!this.failure) return
    // Keep the clock running with a fixed recovery cost, never skip a gate.
    this.time += 3
    this.restartAt(gates[this.firstGate + this.splits.length - 1] || 0)
  }
  fail(reason) {
    this.failure = reason
    this.falls++
    this.emit('fall')
  }
  tick(dt, input) {
    const r = this.player
    if (this.failure || r.finish) return
    const { s, x, v } = r
    const pos = route(s)
    const turn = curve(s)
    const steer = clamp(+!!input.right - +!!input.left + (input.drag || 0), -1, 1)
    const ground = !r.flight
    const dtSpeed = Math.min(v / 3, 1)
    // Look ahead for braking distance. Even with assist enabled the rider has
    // to choose a line and carry speed over the gaps.
    const sprint = s >= 2376
    const limit = sprint ? 39 : 30
    let safe = limit
    if (this.assist) {
      for (let d = 0; d < 28; d += 2) {
        const radius = 1 / (Math.abs(curve(s + d)) + 0.0001)
        safe = Math.min(safe, Math.sqrt(22 * radius + 20 * d))
      }
    }
    r.steer += (steer - r.steer) * (1 - Math.exp(-dt * 10))
    const braking = input.brake ? 1 : clamp((v - safe) / 1.8, 0, 0.92)
    r.brake = ground && braking > 0.17
    r.load += (Number(r.brake) - r.load) * (1 - Math.exp(-dt * 9))
    r.pedal = ground && !!input.pedal && !r.brake
    r.stairs = ground && stair(s)
    const power = r.pedal ? Math.min(8.4, 42 / (v + 1)) : 0
    const rolling = 0.18 + (r.stairs ? 0.35 : 0.02) + 0.75 * Math.abs(r.steer)
    const slope = gradient(s)
    const accel = (9.81 * slope) / Math.hypot(slope, 1) + power - rolling - braking * 15.5
    const drag = sprint ? 0.00195 : 0.00385
    r.v = clamp(v + dt * ((ground ? accel : 0) - drag * v * v), 0, limit)
    if (ground && slope < -0.02 && r.v < 0.15 && !r.brake) return this.fail('飛距離不足')
    // Resolve the rider's actual yaw relative to the course tangent. A tight
    // bend consumes available grip. Airborne steering cannot change the path.
    const tight = clamp((1.42 - pos.w) / 0.83, 0, 1)
    const grip = Math.min(1, (this.assist ? 21 : 16) / Math.max(0.05, Math.abs(turn) * v * v))
    const auto = this.assist ? 0.63 : 0.5
    // Small inputs in the alley steer in centimetres rather than whole lanes.
    const gain = (this.assist ? 0.285 : 0.37) * (1 - 0.65 * tight)
    const centre = this.assist ? 0.115 + 0.075 * tight : 0.06 + 0.06 * tight
    const desired = r.steer * gain - clamp(x * centre, -0.2, 0.2)
    if (ground) r.angle += (desired - r.angle) * (1 - Math.exp(-dt * (this.assist ? 10.5 : 8.5)))
    const ds =
      (r.v * dt * Math.cos(r.angle)) / (ground ? Math.hypot(slope, 1) : 1) / Math.max(0.72, 1 - x * turn)
    r.s += ds
    const next = route(r.s)
    r.angle = clamp(r.angle - (next.a - pos.a) * (1 - (ground ? auto * grip : 0)), -0.84, 0.84)
    r.vx = Math.sin(r.angle) * r.v
    r.x += r.vx * dt
    r.travel += r.v * dt
    const lean = clamp(-0.4 * r.steer * dtSpeed - turn * v * v * 0.031, -0.61, 0.61)
    r.lean += (lean - r.lean) * (1 - Math.exp(-dt * 8))
    // The torso follows the bike with a delay. Keep this at the physics rate.
    r.shoulder += (r.lean - r.shoulder) * (1 - Math.exp(-dt * 5.4))
    const tuck = ground && !r.brake ? ease((r.v - 8) / 20) : 0
    r.tuck += (tuck - r.tuck) * (1 - Math.exp(-dt * 6))
    r.bounce *= Math.exp(-dt * 13)
    r.kick *= Math.exp(-dt * 13)
    // Damped spring with a finite stroke, driven by normal landing speed.
    r.forkRate += (-570 * r.compression - 26 * r.forkRate) * dt
    r.compression = clamp(r.compression + r.forkRate * dt, -0.04, 0.16)
    r.rush += (clamp((r.v - 3) / 30, 0, 1) - r.rush) * (1 - Math.exp(-dt * 4))
    r.near *= Math.exp(-dt * 5)
    r.enclosed = tunnel(r.s)
    r.passage = plaza(r.s) ? 1 : 0
    const jump = gapAt(r.s)
    if (!r.flight && jump) {
      r.flight = true
      r.launch = jump
      r.flightTime = 0
      const launch = Math.atan(jump.rise / 3)
      r.vy = r.v * Math.sin(launch)
      r.v *= Math.cos(launch)
      r.y = route(jump.lip).y
      this.jumps++
      this.emit('jump')
    }
    if (r.flight) {
      const flightStep = ground ? dt * clamp((r.s - jump.lip) / ds, 0, 1) : dt
      r.flightTime += flightStep
      r.y += flightStep * (r.vy - 0.5 * 9.81 * flightStep)
      r.vy -= 9.81 * flightStep
      r.air = Math.max(r.y - next.y, 0.01)
      const crossing = jump || gapAt(s)
      if (crossing && r.y < route(crossing.lip + crossing.gap).y - 0.055) return this.fail('飛距離不足')
      if (!jump && r.y <= next.y) {
        r.flight = false
        const closing = Math.max(0.1, -r.vy - r.v * gradient(r.s))
        r.bounce = clamp(closing / 5, 0.42, 1.35)
        r.forkRate = clamp(closing * 1.06, 1.6, 6.8)
        r.v = Math.min(limit, Math.hypot(r.v, r.vy) * 0.975)
        this.longestAir = Math.max(this.longestAir, r.flightTime)
        r.vy = 0
        this.emit('land')
      }
    }
    if (!r.flight) {
      r.y = next.y
      r.air = 0
    }
    const pitch = r.flight ? Math.atan2(r.vy, r.v) : pitchAt(r.s, 0.8)
    r.pitch += (pitch - r.pitch) * (1 - Math.exp(-dt * (r.flight ? 21 : 14)))
    // Evolve head and wrist motion at the physics rate so neither camera
    // jumps between poses on the frame the tyres meet the landing.
    const aim = r.flight ? -0.19 + clamp(r.pitch, -0.78, 0.28) * 0.63 : gaze(r.s, r.pitch)
    r.lookPitch += (aim - r.lookPitch) * (1 - Math.exp(-dt * 10))
    r.airborneBlend += (Number(r.flight) - r.airborneBlend) * (1 - Math.exp(-dt * 12))
    const maxX = next.w - halfBar
    r.clearance = Math.max(0, maxX - Math.abs(r.x))
    r.wallSide = Math.sign(r.x)
    if (Math.abs(r.x) > maxX) {
      const side = r.wallSide
      const speed = Math.max(0, side * r.vx + (pos.w - next.w) / dt)
      r.x = side * maxX
      r.strikeSide = side
      if (r.flight) return this.fail('着地コースを外れました')
      if (speed > (this.assist ? 4.35 : 3.9)) return this.fail('壁に衝突')
      // Treat sustained rubbing as one impact and a continuous drag force.
      const fresh = this.time - this.lastStrike > 0.6
      r.angle = -side * Math.min(0.085, 0.023 + speed * 0.012)
      r.x -= side * 0.018
      r.v *= fresh ? clamp(0.91 - speed * 0.039, 0.74, 0.91) : 0.976
      if (fresh) {
        r.kick = clamp(0.47 + speed * 0.23, 0.5, 1.2)
        this.lastStrike = this.time
        this.emit('bump', side)
      }
    } else if (
      r.clearance < 0.14 &&
      r.v > 13 &&
      !r.flight &&
      this.time - this.lastStrike > 0.5 &&
      this.time - this.lastSkim > 0.78
    ) {
      this.lastSkim = this.time
      r.near = 1
      this.passedClose.add(Math.floor(r.s / 20))
      this.emit('pass', r.wallSide)
    }
    this.time += dt
    this.maxSpeed = Math.max(this.maxSpeed, r.v)
    if (r.s >= gates[this.firstGate + this.splits.length]) {
      this.splits.push(this.time)
      this.emit('split')
    }
    if (r.s >= finishLine) {
      r.finish = this.time -= (dt * (r.s - finishLine)) / ds
      r.s = finishLine
    }
  }
}
