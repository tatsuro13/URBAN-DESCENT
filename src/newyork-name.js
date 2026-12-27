import * as T from 'three/webgpu'
import {
  Fn,
  abs,
  dFdx,
  dFdy,
  dot,
  exp,
  float,
  max,
  mix,
  mrt,
  normalGeometry,
  positionGeometry,
  select,
  smoothstep,
  step,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { Kit, hue } from './kit.js'
import { light } from './newyork-air.js'
import { bake, shine } from './newyork-light.js'
import { vapour } from './newyork-lane.js'
import { bead, person, tank } from './newyork-parts.js'
import { bar } from './newyork-steel.js'
import { newyork as opening } from './openings/newyork.js'
import { word } from './letters.js'
import { glyphs } from './outlines.js'
import { rnd } from './utils.js'

// The name of the city: neon letters as high as a house of five storeys, on a steel
// boom that grows out of the shoulder of the tower and reaches out over the streets. The
// opening picture says where the words stand, everything else follows them: change the
// words there, and the boom comes along.

// ------------------------------------------------------------------- the neon

// One tube for every stroke of a letter, bent where the stroke bends, in the measure of
// the outlines. A third number is the radius of a wide curve, all other bends are alike.
// Where a tube would meet another one it ends 0.06 before it.
const bend = 0.04,
  low = 0.085,
  top = 0.645
const tubes = {
  N: [[[0.16, low], [0.16, 0.737], [0.58, -0.007], [0.58, top]]],
  E: [[[0.505, 0.65], [0.16, 0.65], [0.16, 0.08], [0.505, 0.08]], [[0.22, 0.375], [0.485, 0.375]]],
  W: [[[0.141, top], [0.293, -0.09], [0.484, 0.726], [0.675, -0.09], [0.827, top]]],
  Y: [[[0.154, top], [0.354, 0.214], [0.554, top]], [[0.354, 0.209], [0.354, low]]],
  O: [[[0.1325, 0.365], [0.1325, 0.655, 0.265], [0.6875, 0.655, 0.265], [0.6875, 0.075, 0.265],
    [0.1325, 0.075, 0.265], [0.1325, 0.365]]],
  R: [
    [[0.16, low], [0.16, 0.65], [0.5375, 0.65, 0.1615], [0.5375, 0.327, 0.1615], [0.22, 0.327]],
    [[0.381, 0.267], [0.516, low]],
  ],
  K: [[[0.16, low], [0.16, top]], [[0.536, top], [0.349, 0.375], [0.547, low]]],
  3: [[[0.13, 0.6475], [0.5895, 0.6475], [0.1446, 0.3725], [0.4925, 0.3725, 0.15], [0.4925, 0.0725, 0.15],
    [0.27, 0.0725, 0.3], [0.115, 0.118]]],
  2: [[[0.107, 0.603], [0.27, 0.655, 0.2], [0.4775, 0.655, 0.145], [0.4775, 0.4093, 0.145], [0.13, 0.0825],
    [0.505, 0.0825]]],
  1: [[[0.127, 0.504], [0.4175, 0.687], [0.4175, low]]],
}
// The same in short straight pieces, bends and all.
function pieces(run) {
  const line = [run[0]]
  for (let i = 1; i < run.length - 1; i++) {
    const [x, y, r = bend] = run[i]
    const [a, c] = [run[i - 1], run[i + 1]].map((p) => Math.atan2(p[1] - y, p[0] - x))
    // Half of the angle between the two arms: the middle of the bend lies on that line.
    const half = Math.atan2(Math.sin(c - a), Math.cos(c - a)) / 2
    const way = r / Math.sin(Math.abs(half)),
      sweep = (Math.sign(half) * Math.PI) / 2 - half
    for (let k = -6; k <= 6; k++) {
      const t = a + half + Math.PI - (sweep * k) / 6
      line.push([x + way * Math.cos(a + half) + r * Math.cos(t), y + way * Math.sin(a + half) + r * Math.sin(t)])
    }
  }
  line.push(run.at(-1))
  return line.slice(1).map((q, i) => [line[i][0], line[i][1], q[0], q[1]])
}

// A sheet that tells every point of a letter the way to the nearest tube, and how far it is.
const signs = Object.keys(tubes)
const cell = { w: 96, h: 74, rim: 5, cols: 4, per: 64 }
const span = { way: 0.06, far: 0.25 }
async function sheet(pause) {
  const capital = Math.max(...glyphs.E[1].flat().filter((_, i) => i % 2))
  const wide = cell.w * cell.cols,
    high = cell.h * Math.ceil(signs.length / cell.cols)
  const data = new Uint8Array(wide * high * 4)
  for (const [n, sign] of signs.entries()) {
    const lines = tubes[sign].flatMap(pieces).map((line) => line.map((v) => v / capital))
    const first = Math.floor(n / cell.cols) * cell.h * wide + (n % cell.cols) * cell.w
    for (let j = 0; j < cell.h; j++)
      for (let i = 0; i < cell.w; i++) {
        const x = (i + 0.5 - cell.rim) / cell.per,
          y = (j + 0.5 - cell.rim) / cell.per
        let near = Infinity,
          u = 0,
          v = 0
        for (const [ax, ay, bx, by] of lines) {
          const dx = bx - ax,
            dy = by - ay
          // Two bends may touch, with nothing left between them.
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
          const p = ax + dx * t - x,
            q = ay + dy * t - y
          if (p * p + q * q >= near) continue
          near = p * p + q * q
          u = p
          v = q
        }
        const texel = [u / span.way / 2 + 0.5, v / span.way / 2 + 0.5, Math.sqrt(near) / span.far, 1]
        data.set(texel.map((c) => 255 * Math.max(0, Math.min(1, c))), (first + j * wide + i) * 4)
      }
    await pause()
  }
  const map = new T.DataTexture(data, wide, high)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// Half as thick as a tube, for a letter that is one unit high.
const thick = 0.0175
function neon(map) {
  // Which sign of the sheet a letter is. All of them share one material.
  const spot = uniform(new T.Vector2()).onObjectUpdate(({ object }, self) => {
    const n = Math.max(0, signs.indexOf(object.name))
    self.value.set((n % cell.cols) * cell.w + cell.rim, Math.floor(n / cell.cols) * cell.h + cell.rim)
  })
  const at = positionGeometry.xy
  const color = Fn(() => {
    const { width, height } = map.image
    const near = texture(map, at.mul(cell.per).add(spot).div(vec2(width, height))).level(0).toVar()
    // Close to a tube the way there is the finer measure. Halfway between two of them it
    // turns round from one point of the sheet to the next, and only the distance holds.
    const far = near.b.mul(span.far).toVar()
    const way = near.rg.sub(0.5).mul(2 * span.way).toVar()
    const off = select(far.lessThan(0.024), way.length(), far).toVar()
    // How much of the letter a pixel covers across the tube: seen from the side a letter is
    // narrower, but not lower.
    const across = way.div(max(way.length(), 1e-5))
    const px = vec2(dot(dFdx(at), across), dot(dFdy(at), across)).length().max(1e-4).toVar()
    const front = step(0.95, normalGeometry.z),
      trim = step(0.3, normalGeometry.z).mul(front.oneMinus())
    // --- the face: a trough of red enamel in the light of its tube
    const lit = off.div(0.075).pow(2).add(1).reciprocal().pow(2),
      fringe = off.div(0.02).pow(2).add(1).reciprocal()
    // A tube that is thinner than a pixel gets dimmer, not coarser.
    const on = float(thick).sub(off).div(px).add(0.5).clamp().min(float(2 * thick).div(px))
    const face = mix(
      vec3(0.02, 0.008, 0.006).add(vec3(1.25, 0.094, 0.037).mul(lit)).add(vec3(0.55, 0.19, 0.077).mul(fringe)),
      vec3(1.35, 1.12, 0.84),
      on,
    )
    // --- the sides: ribbed sheet steel, lit from the lamps at their feet
    const along = select(abs(normalGeometry.x).greaterThan(abs(normalGeometry.y)), at.y, at.x)
    const rib = smoothstep(0.43, 0.47, abs(along.div(0.115).fract().sub(0.5)))
    const side = vec3(0.07, 0.068, 0.07).mul(rib.mul(-0.45).add(1))
      .mul(light().mul(1.6).add(vec3(1, 0.6, 0.3).mul(exp(at.y.mul(-3.2))).mul(0.9)))
    return vec4(
      mix(mix(side, vec3(0.85, 0.61, 0.36), trim), face, front),
      mix(trim.mul(0.03), on.add(lit.mul(0.25)).mul(0.2), front),
    )
  })()
  const material = new T.NodeMaterial()
  material.name = 'letters'
  material.colorNode = vec4(color.rgb, 1)
  material.mrtNode = mrt({ mask: vec4(color.a, 0, 0, 1) })
  // The view gives back what it finds on the material.
  material.field = map
  return material
}

// ------------------------------------------------------------------- the boom

const paint = 0x3a474a
const wide = 4.6,
  high = 2.6,
  panel = 3.3
// The corner of the shaft that the boom is rooted in.
const corner = [60.1, -16.1]
const tankAt = [39, 4.9, -5]

// The words of a shape from the lowest one up, with the ends of their letters in
// metres. `at(t, out, h)` is a place on their line: along it, towards the reader and up.
// `back` is how far behind the first letter the tower stands.
function lines({ words }) {
  const [, foot, turn] = words.at(-1)
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (t, out, h) => [foot[0] + c * t + s * out, foot[1] + h, foot[2] - s * t + c * out]
  const rows = words.toReversed().map(([text, [x, y, z], , size, options]) => {
    const start = (x - foot[0]) * c - (z - foot[2]) * s
    const letters = word(text, undefined, options).children.map(({ position, geometry: { boundingBox: box } }) =>
      [box.min.x, box.max.x].map((v) => start + (position.x + v) * size),
    )
    return { h: y - foot[1], size, letters, from: letters[0][0], to: letters.at(-1)[1] }
  })
  const back = (foot[0] - corner[0]) * c - (foot[2] - corner[1]) * s
  return { at, rows, long: Math.max(...rows.map(({ to }) => to)), back }
}

// What the letters throw on their boom, the shoulder of the tower and the terrace.
export function nameLamps() {
  const { at, rows } = lines(opening.wide)
  for (const { h, size, letters } of rows)
    for (const [from, to] of letters) shine(at((from + to) / 2, 5, h + size * 0.45), [1, 0.3, 0.17], 130, 44, 6)
  // The nearest letter draws a red edge on the tank in front of it.
  shine([tankAt[0] + 5, tankAt[1] + 7, tankAt[2] - 1], [1, 0.26, 0.14], 16, 8, 0.8)
}

function boom(b, { at, rows, long, back }) {
  const steel = (k = 1) => hue(paint, k)
  const side = at(0, 1, 0).map((v, i) => v - at(0, 0, 0)[i]),
    top = [0, 1, 0]
  const from = -back,
    to = long + 3.2
  const count = Math.round((to - from) / panel)
  const t = (i) => from + ((to - from) * i) / count
  // The girder grows slimmer where it carries less.
  const deep = (i) => high * (1 - 0.5 * Math.max(0, (i / count - 0.55) / 0.45) ** 1.3)
  const joint = (i, k, low) => at(t(i), (k * wide) / 2, -0.32 - (low ? deep(i) : 0))
  for (const k of [-1, 1]) {
    bar(b.steel, joint(0, k, false), joint(count, k, false), side, 0.36, 0.3, steel())
    for (let i = 0; i <= count; i++) {
      const start = { start: i }
      bar(b.steel, joint(i, k, true), joint(i, k, false), side, 0.15, 0.15, steel(1.05), start)
      if (i === count) continue
      const falls = i % 2 === 0
      bar(b.steel, joint(i, k, true), joint(i + 1, k, true), side, 0.32, 0.28, steel(0.9), start)
      bar(b.steel, joint(i, k, !falls), joint(i + 1, k, falls), side, 0.13, 0.17, steel(1.1), start)
    }
  }
  for (let i = 0; i <= count; i++) {
    for (const low of [false, true])
      bar(b.steel, joint(i, -1, low), joint(i, 1, low), top, 0.22, 0.14, steel(0.95), { start: i })
    const k = i % 2 ? 1 : -1
    if (i < count) bar(b.steel, joint(i, k, true), joint(i + 1, -k, true), top, 0.1, 0.12, steel(0.9))
  }
  // A grating to walk on in front of the letters, with a rail.
  const half = wide / 2,
    mesh = 2.2
  const walk = [at(from, half, -0.12), at(to, half, -0.12), at(to, -half, -0.12), at(from, -half, -0.12)]
  b.grate.face(...walk, hue(0x5a6264), 0, 0, (to - from) * mesh, wide * mesh)
  for (const k of [-1, 1]) {
    const rail = (f, h) => at(f, k * (half + 0.1), h)
    for (const h of [0.55, 1.1]) b.solid.tube([rail(from, h), rail(to, h)], 0.035, hue(0x596468), 4)
    for (let i = 0; i <= count; i++) b.solid.tube([rail(t(i), -0.2), rail(t(i), 1.1)], 0.035, hue(0x596468), 4)
  }
  // The frame that holds the letters from behind.
  const rear = 0.2 - half,
    head = rows.at(-1)
  for (const { h, size, letters, from: a, to: c } of rows) {
    // Its bars end at the outer posts, so that nothing looks out beside the letters.
    const posts = letters.flatMap(([l, r]) => [0.2, 0.8].map((f) => l + (r - l) * f))
    for (const y of [h + size * 0.26, h + size * 0.74])
      bar(b.steel, at(posts[0], rear + 0.2, y), at(posts.at(-1), rear + 0.2, y), top, 0.24, 0.16, steel(0.8))
    for (const x of posts) {
      bar(b.steel, at(x, rear, -0.3), at(x, rear, h + size * 0.86), side, 0.2, 0.2, steel(0.8))
      // Feet of cast iron.
      for (const n of [-1.1, 1.1]) b.solid.tube([at(x, n, h - 0.3), at(x, n, h + 0.1)], 0.16, hue(0x23282a), 5)
    }
    // An upper row stands on a beam of its own.
    if (!h) continue
    for (const n of [-1.2, 1.2])
      bar(b.steel, at(a - 0.6, n, h - 0.3), at(c + 0.6, n, h - 0.3), top, 0.4, 0.26, steel(0.95))
  }
  // Lamps for the men on the grating, and red ones for the pilots.
  for (let i = 1; i < count; i += 2) bead(b.glow, ...at(t(i), half + 0.16, -0.36), 0.1, [1, 0.74, 0.42])
  bead(b.glow, ...at(to, 0, 0.9), 0.42, [1, 0.09, 0.05], true)
  bead(b.glow, ...at(head.from + 0.5, rear, head.h + head.size * 0.86 + 0.8), 0.36, [1, 0.09, 0.05], true)
}

// The wet air behind the letters glows with them, up and down from their middle.
function haze(b, { at, rows, long }) {
  const middle = rows.at(-1).h * 0.5 + rows[0].size * 0.5,
    reach = rows.at(-1).h * 0.5 + rows[0].size * 1.5
  for (const k of [-1, 1]) {
    const y = [middle - k * 0.6, middle + k * reach]
    const [p, q] = [-long * 0.16, long * 1.16]
    b.beam.face(at(p, -3.4, y[0]), at(q, -3.4, y[0]), at(q, -3.4, y[1]), at(p, -3.4, y[1]), [0.2, 0.05, 0.035])
  }
}

// Four of the crew have stayed out there to watch the start.
function crew(b, { at, rows }) {
  const [{ letters }] = rows
  const spots = [
    [(letters[0][1] + letters[1][0]) / 2, 1.9, 0],
    [(letters[0][1] + letters[1][0]) / 2 + 0.9, 1.9, 0],
    [letters[2][0] - 0.6, wide / 2 + 0.2, -0.95],
    [letters[2][0] + 0.2, wide / 2 + 0.2, -0.95],
  ]
  const [o, e] = [at(0, 0, 0), at(1, 0, 0)]
  const [c, s] = [e[0] - o[0], e[2] - o[2]]
  for (const [i, [t, out, h]] of spots.entries()) {
    const [px, py, pz] = at(t, out, h)
    const place = (x, y, z) => [px + c * x - s * z, py + y, pz + s * x + c * z]
    person(b.solid, place, 40 + Math.floor(rnd(i, 5) * 60))
  }
}

// The roof beside its root: a water tank, and the breath of the boilers in red light.
function roof(b) {
  tank(b.solid, ...tankAt, 1.7, 5)
  vapour(b, [47.5, 6, -4.6], { size: 4.2, count: 14, color: [0.8, 0.34, 0.24], climb: 0.075, seed: 3 })
}

export async function nameplate(stage, mats, pause) {
  const material = neon(await sheet(pause))
  const group = new T.Group()
  const put = async (names, draw) => {
    const kits = Object.fromEntries(names.map((name) => [name, new Kit()]))
    draw(kits)
    const set = new T.Group()
    for (const [name, kit] of Object.entries(kits)) {
      if (!['glow', 'steam', 'beam'].includes(name)) bake(kit, 0, name === 'grate')
      kit.mesh(mats[name], set, false, false)
      await pause()
    }
    group.add(set)
    return set
  }
  await put(['solid', 'steam'], roof)
  const shapes = {}
  for (const shape of ['wide', 'tall']) {
    const plan = lines(opening[shape])
    shapes[shape] = await put(['steel', 'solid', 'grate', 'glow', 'beam'], (kits) => {
      boom(kits, plan)
      haze(kits, plan)
      crew(kits, plan)
    })
  }
  stage.add(group)
  return {
    material,
    // It comes down with the letters. Until then the shape of the screen decides which
    // of the two booms stands there, as it does for the words.
    update(camera, distance) {
      group.visible = distance < opening.until
      shapes.wide.visible = camera.aspect >= 1
      shapes.tall.visible = !shapes.wide.visible
    },
  }
}
