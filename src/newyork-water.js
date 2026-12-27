import * as T from 'three/webgpu'
import {
  Fn,
  abs,
  atan,
  attribute,
  cameraPosition,
  cos,
  cross,
  exp,
  float,
  fract,
  fwidth,
  length,
  log2,
  max,
  min,
  mix,
  mrt,
  mx_noise_float,
  normalize,
  positionWorld,
  pow,
  smoothstep,
  step,
  texture,
  uniform,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { paint } from './geometry.js'
import { hue } from './kit.js'
import { air, horizon } from './newyork-air.js'
import { landmark } from './newyork-city.js'
import { ferry } from './newyork-ferry.js'
import { bead, cover, suspension, tier } from './newyork-parts.js'
import { flood } from './newyork-light.js'
import { waterLevel } from './newyork-plan.js'
import { cutout } from './newyork-signs.js'
import { rnd, smooth } from './utils.js'

// The harbour: docks below the bluff, the great bridge, the city on the other
// bank, the water between them, a ferry and the fireworks for the finish.
const shore = -2322
const bank = -3130
const cable = [
  [-26, -2318],
  [198, -2919],
]
const [t1, t2] = cable
const stretch = [t2[0] - t1[0], t2[1] - t1[1]].map((v) => (v / 0.56) * 0.22)
const ends = [
  [t1[0] - stretch[0], t1[1] - stretch[1]],
  [t2[0] + stretch[0], t2[1] + stretch[1]],
]
// Towers across the water: x, z, half the width, height, light, crown. The first
// one is the twin of the tower where the ride began.
const gold = [1, 0.62, 0.26],
  pale = [0.94, 0.95, 1]
const towers = [
  [-152, -3262, 27, 318, gold, 'steps'],
  [-74, -3356, 19, 236, pale, 'steps'],
  [16, -3304, 20, 268, gold, 'pyramid'],
  [94, -3236, 17, 184, pale, 'lantern'],
  [136, -3364, 19, 244, gold, 'steps'],
  [-258, -3334, 20, 206, gold, 'lantern'],
  [-372, -3288, 18, 162, gold, 'pyramid'],
  [312, -3310, 20, 192, gold, 'pyramid'],
  [-640, -3330, 21, 188, gold, 'steps'],
  [566, -3340, 20, 172, gold, 'lantern'],
]

export function harbourScape(out) {
  const { walls, tops, solid, glow, stone, letters } = out
  // The bluff below the last street.
  // Lamps at its foot and along its edge pick it out of the dark. Where the race
  // comes out of the ground it ends below the quay.
  const first = stone.pos.length / 3
  for (let x = -640; x < 640; x += 40) {
    const rows = x === 0 ? [-497, -488, -474, -456, -437.5] : [-497, -488, -474, -456, -437.5, -424, -415]
    for (let j = 0; j + 1 < rows.length; j++)
      stone.face([x + 40, rows[j], shore], [x, rows[j], shore], [x, rows[j + 1], shore], [x + 40, rows[j + 1], shore], hue(0xa89c86, 0.9), 0, rows[j] / 3.4, 12, rows[j + 1] / 3.4)
    if (x !== 0) for (const d of [8, 28]) bead(glow, x + d, -412.6, shore, 0.5, [1, 0.7, 0.36])
  }
  flood(stone, first, (y) => 1.5 * Math.exp((-497 - y) / 11) + 0.7 * Math.exp((y + 415) / 9))
  // Old houses climb up in front of it.
  for (let x = -636, i = 0; x < 630; i++) {
    const r = (n) => rnd(i, n, 511)
    const w = 9 + 7 * r(1)
    const at = x + w
    x += w * 2 + (r(2) < 0.25 ? 9 : 0.4)
    if (Math.abs(at - 20) < 30 + w) continue
    const high = 16 + 46 * r(3) * smooth(20, 150, Math.abs(at - 20))
    const plan = [[at - w, at + w], [shore - 15 - 5 * r(5), shore - 0.5]]
    const spec = { ground: -495, seed: 7600 + i, style: 0, paint: hue([0x94594a, 0x8f8375, 0x7d4a3c, 0xa99a86][(r(4) * 4) | 0], 0.95), near: false }
    tier(walls, ...plan, -495, -495 + high, spec)
    cover(tops, ...plan, -495 + high, hue(0x3a3d45))
  }
  solid.face([-640, -495, -2300], [640, -495, -2300], [640, -495, -2468], [-640, -495, -2468], hue(0x25221f))
  // Sheds and stores on the docks below.
  for (let i = 0; i < 46; i++) {
    const r = (n) => rnd(i, n, 501)
    const x = -520 + i * 23 + 8 * r(1),
      z = -2350 - (i % 3) * 42 - 10 * r(2)
    if (Math.abs(x - 20) < 22) continue
    const w = 8 + 5 * r(3),
      d = 13 + 9 * r(4),
      high = 7 + 15 * r(5)
    tier(walls, [x - w, x + w], [z - d, z + d], -495, -495 + high, { ground: -495, seed: 7000 + i, style: 0, paint: hue([0x94594a, 0x7d4a3c, 0x6b625c][i % 3], 0.9), near: false })
    cover(tops, [x - w, x + w], [z - d, z + d], -495 + high, hue(0x3f3d3b))
  }
  // Piers with sheds and lamps on both sides of the channel.
  for (let i = 0; i < 12; i++) {
    const x = (i < 6 ? -420 : 96) + (i % 6) * 58
    solid.block([x, -495, -2520], [17, 1.6, 104], 0, hue(0x3a3128))
    tier(walls, [x - 6, x + 6], [-2562, -2478], -493.4, -485, { ground: -493.4, seed: 7100 + i, style: 0, paint: hue(0x5c4a3c), near: false })
    cover(tops, [x - 6.6, x + 6.6], [-2563, -2477], -484.9, hue(0x4b4f51))
    for (let j = 0; j < 5; j++) bead(glow, x + 7.4, -487, -2480 - j * 20, 0.4, [1, 0.7, 0.36])
    bead(glow, x, -489, -2573, 0.6, i % 2 ? [1, 0.1, 0.05] : [0.2, 1, 0.5])
  }
  // The great bridge passes right over the course and ends in the far streets.
  suspension(out, ...ends, { deck: -400, tower: -308, wide: 17, bulb: 0.62, gap: 7.5, sag: 0.88, foot: -500 })
  farBank({ walls, tops, solid, glow, letters })
}

// The city on the other bank: a quay with lamps and sheds, houses that climb
// behind it and towers between them.
function farBank({ walls, tops, solid, glow, letters }) {
  const ground = -491
  solid.face([-2600, ground, bank], [2400, ground, bank], [2400, ground, bank - 900], [-2600, ground, bank - 900], hue(0x1b1a1a))
  solid.face([-2600, -497, bank], [2400, -497, bank], [2400, ground, bank], [-2600, ground, bank], hue(0x7d6040))
  for (let x = -2100; x < 1900; x += 17) bead(glow, x, ground + 6.4, bank + 0.6, 0.62, [1, 0.68, 0.34])
  for (const [i, plan] of towers.entries()) landmark({ walls, tops, solid, glow }, plan, 7 + i * 131, ground)
  const clear = (x, w, z, d) => towers.every(([a, b, half]) => Math.abs(a - x) > half + w || Math.abs(b - z) > half + d)
  // Rows from the water back. The heart of the city lies ahead of the pier.
  for (const [row, [z0, low, more, step]] of [
    [bank - 24, 9, 20, 27],
    [bank - 66, 22, 46, 31],
    [bank - 116, 34, 92, 36],
    [bank - 190, 44, 150, 44],
    [bank - 300, 40, 170, 62],
  ].entries())
    for (let x = -1700, i = 0; x < 1600; i++) {
      const r = (n) => rnd(i, n, 611 + row)
      const w = step * (0.3 + 0.22 * r(1)),
        d = 13 + 7 * r(2)
      const heart = 0.32 + 0.68 * Math.exp(-(((x + 20) / 520) ** 2)) + 0.25 * Math.exp(-(((x + 1050) / 260) ** 2))
      const high = (low + more * r(3) ** 1.7) * heart + 8 * r(4)
      const z = z0 - 8 * r(5)
      const at = x + w
      x += w * 2 + (r(6) < 0.2 ? 13 : 1)
      if (!clear(at, w, z, d)) continue
      const glass = high > 60 && r(7) < 0.34
      const paint = hue(glass ? 0x59626c : [0xa99a86, 0x94594a, 0x8f8375, 0xb9a98f][(r(8) * 4) | 0], 0.9)
      const spec = { ground, seed: 7300 + i + row * 400, style: glass ? 1 : 0, paint, near: false }
      const roof = hue([0x3a3d45, 0x45423e, 0x33353b][(r(9) * 3) | 0])
      if (high > 80 && !glass) {
        const mid = ground + high * (0.55 + 0.2 * r(10))
        tier(walls, [at - w, at + w], [z - d, z + d], ground, mid, spec)
        cover(tops, [at - w, at + w], [z - d, z + d], mid, roof)
        tier(walls, [at - w * 0.66, at + w * 0.66], [z - d * 0.7, z + d * 0.7], mid, ground + high, { ...spec, flood: r(11) < 0.5 ? 1.6 : 0, warm: r(12) < 0.7 ? gold : pale })
        cover(tops, [at - w * 0.66, at + w * 0.66], [z - d * 0.7, z + d * 0.7], ground + high, roof)
        if (high > 120) {
          solid.tube([[at, ground + high, z], [at, ground + high * 1.16, z]], [1.1, 0.25], hue(0x8a8d92), 4)
          bead(glow, at, ground + high * 1.16, z, 1, [1, 0.09, 0.05])
        }
      } else {
        tier(walls, [at - w, at + w], [z - d, z + d], ground, ground + high, spec)
        cover(tops, [at - w, at + w], [z - d, z + d], ground + high, roof)
      }
    }
  // Two signs on the roofs by the water, and landing stages with their lights. The signs
  // are to the right of the pier: straight ahead they would shine behind the results.
  for (const [name, x, wide, y, c] of [
    ['MIRABEL', 374, 66, 47, [1, 0.9, 0.7]],
    ['HOTEL ALDER', 262, 66, 34, [1.1, 0.9, 0.8]],
  ]) {
    const { u0, u1, v0, v1 } = cutout(name)
    const z = bank - 34
    letters.face([x - wide / 2, ground + y, z], [x + wide / 2, ground + y, z], [x + wide / 2, ground + y + wide / 4, z], [x - wide / 2, ground + y + wide / 4, z], c, u0, v0, u1, v1)
    for (let i = 0; i <= 8; i++) solid.tube([[x - wide / 2 + (wide * i) / 8, ground + y - 16, z - 1], [x - wide / 2 + (wide * i) / 8, ground + y + wide / 4, z - 1]], 0.3, hue(0x202226), 3)
  }
  for (let i = 0; i < 26; i++) {
    const x = -1500 + i * 118 + 40 * rnd(i, 4, 77)
    solid.block([x, -495.5, bank + 36], [15, 3.4, 74], 0, hue(0x3a3128))
    tier(walls, [x - 5.4, x + 5.4], [bank + 6, bank + 62], -492.1, -484, { ground: -492.1, seed: 7900 + i, style: 0, paint: hue(0x6b5644), near: false })
    cover(tops, [x - 6, x + 6], [bank + 5, bank + 63], -483.9, hue(0x4b4f51))
    for (let j = 0; j < 4; j++) bead(glow, x + 6.6, -487, bank + 10 + j * 17, 0.6, [1, 0.72, 0.4])
    bead(glow, x, -489, bank + 74, 0.8, i % 2 ? [1, 0.1, 0.05] : [0.2, 1, 0.5])
  }
}

// -------------------------------------------------------------------- water

// What shines on the far bank, for the water to mirror: lamps and lit windows as
// columns, the glow of the streets, the towers. Across it runs from west to east,
// upwards by the square root of the height, because most of it lies low.
const mirror = { west: -1500, wide: 2800, high: 340 }
const farLights = () =>
  paint(2048, 256, (c, w, h) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = 'lighter'
    const at = (x) => ((x - mirror.west) / mirror.wide) * w
    const level = (y) => h * (1 - Math.sqrt(Math.min(y, mirror.high) / mirror.high))
    const shade = ([r, g, b], k) => 'rgb(' + [r, g, b].map((v) => Math.round(255 * Math.min(1, v * k) ** (1 / 2.2))).join(',') + ')'
    // A column fades out around the height of what it mirrors.
    const column = (x, wide, tall, rgb, k) => {
      const g = c.createLinearGradient(0, h, 0, level(tall * 1.35))
      g.addColorStop(0, shade(rgb, k))
      g.addColorStop(0.72, shade(rgb, k * 0.8))
      g.addColorStop(1, '#000')
      c.fillStyle = g
      c.fillRect(at(x - wide), level(tall * 1.35), at(x + wide) - at(x - wide), h)
    }
    for (let x = mirror.west; x < mirror.west + mirror.wide; x += 20) column(x + 10, 10.7, 46, [1, 0.48, 0.16], 0.2 * Math.exp(-((x / 620) ** 2)))
    for (const [x, , half, tall, warm] of towers)
      for (let j = -6; j <= 6; j++) column(x + (j * half) / 4, half / 7.8, tall, [warm[0], warm[1] * 0.86, warm[2] * 0.7], 0.34 * Math.exp(-((j / 3.6) ** 2)))
    for (let i = 0; i * 8.5 < mirror.wide; i++) {
      const r = (n) => rnd(i, n, 641)
      if (r(1) < 0.22) continue
      const rgb = r(2) > 0.95 ? [1, 0.16, 0.1] : r(2) > 0.87 ? [0.85, 0.92, 1] : [1, 0.47, 0.14]
      const x = mirror.west + (i + 0.5) * 8.5,
        tall = 9 + 90 * r(4) ** 3,
        k = 0.3 + 0.75 * r(3)
      column(x, 2.4, tall, rgb, k * 0.35)
      column(x, 1, tall, rgb, k * 0.75)
    }
  })

// Dark water with a slow swell. Everything that shines over it is found along the
// line of sight: the sky, the lights of the far bank as long broken columns, the
// strings of the bridge, the ferry, the lanterns of the pier and the glow of the
// fireworks. No other picture has to be drawn for that.
function sea(ship, blaze) {
  const sheet = farLights()
  const lamps = texture(sheet)
  const color = Fn(() => {
    const at = positionWorld.xz
    const ray = positionWorld.sub(cameraPosition)
    const flat = max(length(ray.xz), 1)
    const dir = normalize(ray)
    const time = air.clock
    const px = fwidth(flat).add(0.01)
    const high = cameraPosition.y.sub(waterLevel).max(1)
    const swell = mx_noise_float(vec3(at.mul(vec2(0.05, 0.09)), time.mul(0.3)))
    const chop = mx_noise_float(vec3(at.mul(vec2(0.34, 0.62)), time.mul(0.8))).mul(smoothstep(2.6, 0.4, px))
    const wave = swell.mul(0.55).add(chop.mul(0.6))
    // The sky, folded by the waves, and more of it the flatter one looks.
    const grazing = pow(abs(dir.y).oneMinus(), 5)
    const sky = horizon(normalize(vec3(dir.x, abs(dir.y).mul(0.8).add(0.05).add(wave.mul(0.09)).max(0.01), dir.z)))
    const c = vec3(0.005, 0.0095, 0.018).add(sky.mul(grazing.mul(0.72).add(0.09)).mul(wave.mul(0.7).add(0.9))).toVar()
    // Dashes of light and dark lie flat across the view, as fine as the distance
    // allows and never as tall as they are wide.
    const turn = atan(ray.x, ray.z.negate())
    const steep = atan(high, flat)
    const rows = log2(flat).mul(13).sub(steep.mul(steep).mul(62))
    const dash = mx_noise_float(vec2(turn.mul(float(22).add(flat.mul(0.05).min(40))), rows.sub(time.mul(0.55))))
    const broken = smoothstep(-0.25, 0.6, dash.add(wave.mul(0.8)))
    // Where the line of sight meets the far bank, how far this spot lies on the
    // way there and what height it mirrors.
    const ahead = cameraPosition.z.sub(bank).max(1)
    const north = ray.z.negate().max(0.01)
    const share = north.div(ahead).min(1)
    const lies = ray.x.div(north).mul(ahead).add(cameraPosition.x).add(wave.mul(float(9).mul(share.oneMinus()).add(3)))
    const over = smoothstep(0, 1, ray.z.negate())
    const climb = high.div(share.max(0.004)).mul(0.92).sub(high).max(0)
    const lights = lamps.sample(vec2(lies.sub(mirror.west).div(mirror.wide), climb.div(mirror.high).sqrt())).level(share.oneMinus().mul(2)).rgb.mul(share.mul(0.6).add(0.4))
    const glints = broken.mul(0.9).add(0.06).mul(over)
    c.addAssign(lights.mul(glints).mul(1.15))
    // The strings of the bridge.
    const [a, b] = ends
    const d = ray.xz.div(flat)
    const line = vec2(b[0] - a[0], b[1] - a[1])
    const to = vec2(a[0], a[1]).sub(at)
    const det = d.x.mul(line.y).sub(d.y.mul(line.x))
    const beyond = to.x.mul(line.y).sub(to.y.mul(line.x)).div(det).clamp(0, 2000)
    const part = to.x.mul(d.y).sub(to.y.mul(d.x)).div(det).clamp(0, 1)
    const on = smoothstep(2, 60, beyond).mul(smoothstep(0.12, 0.3, part)).mul(smoothstep(0.98, 0.84, part))
    const gap = fract(part.mul(76)).sub(0.5).add(wave.mul(0.3))
    c.addAssign(vec3(1, 0.5, 0.17).mul(on).mul(exp(beyond.div(-150))).mul(exp(gap.mul(gap).mul(-18)).add(0.08)).mul(broken).mul(smoothstep(12, 90, flat)).mul(0.42))
    // The lit side of the ferry: the way from here to its hull tells which of its
    // decks is mirrored. Around it the water glows a little.
    const from = at.sub(ship.xy).add(wave.mul(2))
    const side = vec2(d.x.sign().mul(max(abs(d.x), 0.001)), d.y.sign().mul(max(abs(d.y), 0.001)))
    const one = vec2(-27, -6.4).sub(from).div(side),
      two = vec2(27, 6.4).sub(from).div(side)
    const near = min(one, two),
      far = max(one, two)
    const enter = max(near.x, near.y),
      leave = min(far.x, far.y)
    const deck = high.mul(enter.max(0)).div(flat).add(dash.mul(1.6))
    const shown = smoothstep(0, 7, leave.sub(enter)).mul(step(0, enter)).mul(smoothstep(1.6, 4.2, deck)).mul(smoothstep(15, 8.5, deck))
    const hull = max(abs(at.sub(ship.xy)).sub(vec2(26, 6)), 0)
    const pool = exp(length(hull).mul(-0.2)).mul(0.13)
    c.addAssign(vec3(1, 0.6, 0.25).mul(shown.mul(broken).mul(0.85).add(pool.mul(broken.mul(0.7).add(0.3)))).mul(ship.z))
    // Lanterns along the pier.
    const pier = abs(at.x.sub(mix(float(6.4), 14.4, smoothstep(-2650, -2762, at.y)))).sub(4.4).max(0)
    const along = smoothstep(-2618, -2636, at.y).mul(smoothstep(-2778, -2758, at.y))
    const row = cos(at.y.mul((Math.PI * 2) / 7)).mul(0.35).add(0.65)
    c.addAssign(vec3(1, 0.62, 0.27).mul(exp(pier.mul(-0.3))).mul(along).mul(row).mul(broken.mul(0.75).add(0.1)).mul(0.36))
    // Fireworks light up the whole river for a moment.
    const aside = lies.div(330)
    c.addAssign(blaze.mul(exp(aside.mul(aside).negate())).mul(broken).mul(smoothstep(0.04, 0.5, share)).mul(over))
    return vec4(vec3(1).sub(exp(c.negate())), max(lights.r, lights.b).mul(glints).mul(0.25))
  })()
  const material = new T.NodeMaterial()
  material.colorNode = vec4(color.rgb, 1)
  material.side = T.DoubleSide
  material.mrtNode = mrt({ mask: vec4(color.a, 0, 0, 1) })
  // Only the function above looks at it. Here the view finds it and gives it back.
  material.sheet = sheet
  return material
}

// ---------------------------------------------------------------- fireworks

const bursts = 9,
  period = 8.1
const palette = [
  [1, 0.6, 0.2],
  [1, 0.84, 0.56],
  [1, 0.26, 0.14],
  [0.5, 0.72, 1],
  [1, 0.7, 0.28],
  [0.42, 1, 0.62],
]
const paintOf = (i) => palette[(i * 5 + 1) % palette.length]
const phase = (i) => i / bursts + 0.035 * rnd(i, 6, 907)
// How bright a burst is during its life: it swells for a quarter of a second and
// fades for three.
const bloomAt = (t) => smooth(0, 0.3, t) * smooth(3.7, 0.4, t) ** 1.5

// Soft bursts of sparks that open, sink and fade. Every spark draws the line that
// it has travelled a moment ago. Each burst comes back after its own pause, so
// that three or four hang in the sky at a time.
function fireworks() {
  const show = uniform(0),
    time = uniform(0)
  const pos = [],
    vel = [],
    rgb = [],
    corner = [],
    when = [],
    index = [],
    spare = []
  const quad = (at, v, c, dice, i, list = index) => {
    const first = pos.length / 3
    for (const [u, w] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      pos.push(...at)
      vel.push(...v)
      rgb.push(...c)
      corner.push(u, w)
      when.push(phase(i), dice)
    }
    list.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  for (let i = 0; i < bursts; i++) {
    const r = (n) => rnd(i, n, 907)
    // Left and right of the finish in turn, over the middle of the river.
    const side = i % 2 ? 1 : -1
    const at = [8 + side * (46 + 118 * r(1)), waterLevel + 84 + 62 * r(2), -2950 - 90 * r(3)]
    const big = 40 + 17 * r(4)
    const sparks = 130
    for (let j = 0; j < sparks; j++) {
      const y = 1 - (2 * (j + 0.5)) / sparks,
        a = j * 2.39996 + i
      const q = Math.sqrt(1 - y * y)
      const m = big * (j % 4 === 0 ? 0.52 : 0.9 + 0.16 * rnd(i, j, 3))
      quad(at, [Math.cos(a) * q * m, y * m, Math.sin(a) * q * m], j % 4 === 0 ? paintOf(i + 3) : paintOf(i), rnd(i, j, 8), i, j % 2 ? spare : index)
    }
    // Smoke that catches the light.
    quad(at, [big * 1.25, 0, 0], paintOf(i).map((v) => v * 0.16), 2, i)
  }
  const g = new T.BufferGeometry()
  for (const [name, values, size] of [
    ['position', pos, 3],
    ['normal', vel, 3],
    ['color', rgb, 3],
    ['uv', corner, 2],
    ['when', when, 2],
  ]) g.setAttribute(name, new T.Float32BufferAttribute(values, size))
  // Every second spark comes last, so that slow machines can leave it out.
  const half = index.length
  g.setIndex([...index, ...spare])
  const born = attribute('when', 'vec2'),
    away = attribute('normal', 'vec3'),
    middle = attribute('position', 'vec3')
  const life = fract(time.div(period).add(born.x)).mul(period)
  const smoky = step(1.5, born.y)
  const place = (t) => middle.add(away.mul(exp(t.mul(-1.75)).oneMinus())).sub(vec3(0, 1, 0).mul(t.mul(t).mul(2.1)))
  const head = place(life),
    tail = place(life.sub(born.y.mul(0.16).add(0.24)).max(0))
  const eye = normalize(head.sub(cameraPosition))
  const across = normalize(cross(head.sub(tail).add(vec3(0.001, 0.002, 0.001)), eye))
  const spark = mix(tail, head, uv().x).add(across.mul(uv().y.sub(0.5)).mul(1.9))
  const right = normalize(cross(eye, vec3(0, 1, 0)))
  const puff = middle.add(right.mul(uv().x.sub(0.5)).add(cross(right, eye).mul(uv().y.sub(0.5))).mul(away.x.mul(2.2)))
  const material = new T.NodeMaterial()
  material.positionNode = mix(spark, puff, smoky)
  const swell = smoothstep(0, 0.3, life).mul(pow(smoothstep(3.7, 0.4, life), 1.5))
  const power = varying(swell.mul(mix(born.y.mul(0.6).add(0.6), 1, smoky)).mul(show))
  const kind = varying(smoky)
  const at = uv()
  const v = abs(at.y.sub(0.5)).mul(2)
  const streak = smoothstep(1, 0.15, v).mul(pow(max(at.x, 0), 1.6)).mul(smoothstep(1, 0.94, at.x))
  const haze = pow(max(length(at.sub(0.5)).mul(2).oneMinus(), 0), 2)
  const body = mix(streak, haze, kind)
  const paint = mix(attribute('color', 'vec3'), vec3(1, 0.93, 0.82), streak.mul(streak).mul(at.x).mul(0.55).mul(kind.oneMinus()))
  material.colorNode = vec4(paint.mul(body).mul(power).mul(1.25), 0)
  material.transparent = true
  material.depthWrite = false
  material.side = T.DoubleSide
  material.fog = false
  material.blending = T.CustomBlending
  material.blendSrc = T.OneFactor
  material.blendDst = T.OneFactor
  material.blendEquation = T.AddEquation
  material.mrtNode = mrt({ mask: vec4(streak.mul(power).mul(kind.oneMinus()).mul(0.8), 0, 0, streak.mul(power).mul(kind.oneMinus()).mul(0.8)) })
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  mesh.visible = false
  // What the bursts throw on the water.
  const blaze = uniform(new T.Color(0, 0, 0))
  let since = null
  return {
    mesh,
    blaze,
    // One spark for the first frame, so that the shader is ready.
    speck() {
      const small = new T.BufferGeometry()
      for (const [name, a] of Object.entries(g.attributes)) small.setAttribute(name, new T.Float32BufferAttribute(new Float32Array(3 * a.itemSize), a.itemSize))
      small.setIndex([0, 1, 2])
      return new T.Mesh(small, material)
    },
    update(distance, clock, calm) {
      g.setDrawRange(0, calm ? half : Infinity)
      if (distance < 2866) since = null
      else since ??= clock
      mesh.visible = since !== null
      show.value = smooth(2868, 2920, distance)
      time.value = since === null ? 0 : clock - since
      blaze.value.setRGB(0, 0, 0)
      if (since === null) return
      for (let i = 0; i < bursts; i++) {
        const k = bloomAt((((time.value / period + phase(i)) % 1) + 1) % 1 * period) * show.value * 0.16
        const c = paintOf(i)
        blaze.value.r += c[0] * k
        blaze.value.g += c[1] * k
        blaze.value.b += c[2] * k
      }
    },
  }
}

export function water(stage, mats) {
  const show = fireworks()
  const ship = ferry(mats)
  const material = sea(ship.spot, show.blaze)
  const mesh = new T.Mesh(new T.PlaneGeometry(5200, 900).rotateX(-Math.PI / 2), material)
  mesh.position.set(-100, waterLevel, shore - 400)
  mesh.frustumCulled = false
  // Last of all solid things: only what is seen of it costs something.
  mesh.renderOrder = 2
  stage.add(mesh, show.mesh, ship.group)
  return {
    // The river hides on the way through the city. Its shader has to be ready all
    // the same, wherever the ride begins.
    extras: () => [show.speck(), new T.Mesh(new T.PlaneGeometry(0, 0), material)],
    update(distance, clock, calm) {
      mesh.visible = distance > 2560 || distance < 420
      show.update(distance, clock, calm)
      ship.update(distance, clock)
    },
  }
}
