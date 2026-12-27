import * as T from 'three/webgpu'
import {
  Fn,
  abs,
  attribute,
  cameraPosition,
  cameraViewMatrix,
  dFdx,
  dFdy,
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
  normalWorld,
  normalize,
  positionLocal,
  positionWorld,
  pow,
  reflect,
  select,
  sin,
  smoothstep,
  step,
  texture,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { paint } from './geometry.js'
import { air, light, overhead, relief, tint } from './newyork-air.js'
import { advertising, panels } from './newyork-ads.js'
import { uplight } from './newyork-far.js'
import { boards, murals, neon, plates, tiles } from './newyork-signs.js'
import { steelSheet } from './newyork-steel.js'
import { puddleMaterial } from './puddles.js'
import { glows } from './rush.js'
import { outline, quarter } from './surface.js'
import { rnd, smooth } from './utils.js'

const luma = (c) => dot(c, vec3(0.3, 0.55, 0.15))
const eyeRay = () => normalize(positionWorld.sub(cameraPosition))

// All materials of the course are unlit for three.js: the night in `newyork-air.js`
// and the lamp light on the geometry do the rest. A picture that only a function
// looks at goes into the options as well, where the view finds it and gives it back.
function surface(color, options = {}) {
  const material = new T.NodeMaterial()
  material.side = T.DoubleSide
  material.colorNode = color
  Object.assign(material, options)
  return material
}
const mask = (glow, water = 0) => mrt({ mask: vec4(glow, water, 0, 1) })

// Rain has just stopped. Hollows hold a film of water, ridges are nearly dry.
const wetness = Fn(([scale]) => {
  const at = positionWorld.xz.mul(scale)
  const broad = mx_noise_float(at.mul(0.42)).mul(0.62)
  const fine = mx_noise_float(at.mul(2.1)).mul(0.3)
  return smoothstep(-0.34, 0.42, broad.add(fine))
})

// What the years do to a wall, painted once for nine metres of it: soot in the red,
// runs of rain in the green, and in the blue how well a coat of paint still holds.
function years() {
  const size = 256
  const map = paint(size, size, (c) => {
    // Noise on a grid of nx by ny cells that meets itself at the edges.
    const noise = (x, y, nx, ny, seed) => {
      const [u, v] = [(x / size) * nx, (y / size) * ny]
      const [i, j] = [Math.floor(u), Math.floor(v)]
      const [f, g] = [smooth(0, 1, u - i), smooth(0, 1, v - j)]
      const at = (a, d) => rnd(a % nx, d % ny, seed)
      return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g
    }
    const image = c.createImageData(size, size)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const o = (y * size + x) * 4
        const soot = noise(x, y, 4, 3, 1) * 0.55 + noise(x, y, 11, 9, 2) * 0.3 + noise(x, y, 40, 40, 3) * 0.15
        const runs = noise(x, y, 46, 3, 4) * 0.6 + noise(x, y, 110, 5, 5) * 0.4
        const holds = noise(x, y, 9, 7, 6) * 0.45 + noise(x, y, 27, 24, 7) * 0.33 + noise(x, y, 80, 80, 8) * 0.22
        ;[soot, runs, holds, 1].forEach((v, i) => (image.data[o + i] = v * 255))
      }
    c.putImageData(image, 0, 0)
  })
  map.colorSpace = T.NoColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
// Brick walls. Above 100 in v they wear a coat of paint, which lies on stones and
// joints alike and has come off in places. Soot and rain have worked on all of them.
function weathered(map, age, depth) {
  const base = texture(map, uv()).rgb,
    marks = texture(age, uv().div(8.7))
  const color = Fn(() => {
    const stones = base.toVar()
    const bump = relief(stones, depth)
    const old = marks.toVar()
    const level = luma(stones).mul(9).toVar()
    const coated = step(100, uv().y)
    const holds = smoothstep(0.36, 0.42, old.b.sub(level.mul(0.04)))
    const coat = mix(stones.mul(vec3(0.78, 0.44, 0.35)), vec3(0.17, 0.092, 0.066).mul(level.mul(0.3).add(0.72)), holds)
    const rain = smoothstep(0.52, 0.78, old.g).mul(0.42).oneMinus()
    const skin = mix(stones, coat, coated).mul(tint).mul(old.r.mul(1.15).add(0.42)).mul(rain)
    return vec4(skin.mul(light(bump.xyz, mix(float(1), bump.w, 0.75))), 1)
  })()
  return surface(color, { photo: map, age })
}

// Stone, gravel, planks: a photographed surface with some relief. Wet ones shine
// in the light of the sky. A true mirror image comes from the last pass and is the
// most expensive thing in the whole picture, so only water that is at least `deep`
// asks for it, and only where enough of it would be seen.
function photographed(map, depth, { sky, wet = 0, damp = 0.3, scale = 1, deep = float(1) } = {}) {
  const base = texture(map, uv()).rgb
  const grade = Fn(() => {
    const color = base.toVar()
    const bump = relief(color, depth)
    if (!wet) return vec4(color.mul(tint).mul(light(bump.xyz, mix(float(1), bump.w, 0.75))), 0)
    const film = wetness(scale).toVar()
    const lit = light(mix(bump.xyz, normalWorld, film.mul(0.7)), mix(float(1), bump.w, 0.6))
    // Water fills the pores: the stone below turns darker and richer.
    const soaked = mix(color, color.mul(color).mul(1.25), film.mul(damp)).mul(film.mul(damp).oneMinus()).mul(tint).mul(lit)
    const eye = eyeRay()
    const water = mix(float(wet * 0.16), float(wet), film).mul(smoothstep(0.6, 0.95, normalWorld.y))
    const facing = max(dot(eye.negate(), normalWorld), 0)
    const shine = facing.oneMinus().mul(facing.oneMinus()).mul(0.54).add(0.15)
    const pool = water.mul(smoothstep(deep, deep.add(0.25), film))
    const mirror = pool.mul(smoothstep(0.012, 0.04, pool.mul(shine))).toVar()
    const above = overhead(sky, reflect(eye, normalize(mix(normalWorld, bump.xyz, 0.35))))
    return vec4(mix(soaked, above, water.sub(mirror).mul(shine)), mirror)
  })()
  const material = surface(vec4(grade.rgb, 1), { photo: map })
  if (wet) material.mrtNode = mask(0, grade.a)
  return material
}

// Old advertisements on brick. The courses below come from the place on the wall,
// so that they meet those of the wall around it. The paint has gone where the
// stones stick out and where the rain ran down.
function painted(brick, sheet) {
  const color = Fn(() => {
    const along = vec3(normalWorld.z, 0, normalWorld.x.negate())
    const stones = texture(brick, vec2(dot(positionWorld, along), positionWorld.y).div(1.05)).rgb.toVar()
    const art = texture(sheet, uv())
    const bump = relief(stones, 0.02)
    const patchy = mx_noise_float(positionWorld.mul(0.9)).mul(0.5).add(mx_noise_float(positionWorld.mul(5.3)).mul(0.36))
    const left = art.a.mul(smoothstep(-0.52, 0.12, patchy.add(luma(stones).mul(-0.9)).add(0.34))).mul(0.9)
    const coat = art.rgb.mul(luma(stones).mul(1.9).add(0.36))
    return vec4(mix(stones, coat, left).mul(tint).mul(light(bump.xyz, mix(float(1), bump.w, 0.75))), 1)
  })()
  return surface(color, { photo: brick, sheet })
}

// What polished things mirror: a street at night. Lights in a band around the
// horizon, a dark sky above, wet ground below. On the neon square bright panels
// of all colours stand around as well.
const street = Fn(([ray]) => {
  const turn = ray.x.mul(3.1).add(ray.z.mul(4.3))
  const lamps = pow(max(sin(turn.mul(2.7).add(positionWorld.x.mul(0.21))).mul(sin(turn.mul(4.1).sub(positionWorld.z.mul(0.17)))), 0), 3)
  const band = exp(abs(ray.y.sub(0.16)).mul(-5.5))
  const at = vec2(turn.mul(1.35).add(positionWorld.x.add(positionWorld.z).mul(0.045)), ray.y.mul(3.4).add(0.3))
  const cell = floor(at),
    off = abs(fract(at).sub(0.5))
  const dice = hash(cell.x.mul(37).add(cell.y.mul(11)).add(7000).toUint())
  const pane = smoothstep(0.46, 0.3, off.x).mul(smoothstep(0.46, 0.34, off.y)).mul(step(0.42, dice)).mul(smoothstep(-0.05, 0.12, ray.y)).mul(smoothstep(0.95, 0.5, ray.y))
  const glare = mix(mix(vec3(1, 0.16, 0.08), vec3(1, 0.62, 0.2), step(0.58, dice)), mix(vec3(0.2, 0.55, 1), vec3(1, 0.9, 0.76), step(0.86, dice)), step(0.74, dice))
  return mix(air.below, air.above, smoothstep(-0.2, 0.7, ray.y))
    .mul(1.2)
    .add(mix(vec3(1, 0.62, 0.3), vec3(0.85, 0.75, 0.9), fract(turn.mul(0.37))).mul(lamps.mul(1.6).add(0.12)).mul(band))
    .add(glare.mul(pane).mul(air.neon).mul(2.1))
})

// ------------------------------------------------------------------- windows

const styles = [
  // The column that is lit in each storey of the picture, from the top.
  [2, 0, 0, 1],
  [0, 1, 2, 1],
  [2, 1, 2, 0],
  [2, 2, 0, 1],
]
const cut = { w: 148, h: 222, rim: 8 }
const sheetWide = 12 * (cut.w + 2 * cut.rim),
  sheetHigh = 4 * (cut.h + 2 * cut.rim)
// Sorts the windows of the four house fronts: four lit ones, then eight dark ones
// per row, each with a rim of wall so that the mipmaps stay clean.
const sorted = (map) =>
  paint(sheetWide, sheetHigh, (c) => {
    const k = map.image.width / 1776
    for (const [style, rows] of styles.entries()) {
      const cells = []
      for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) cells.push([col, row, rows[row] === col ? 0 : 1])
      cells.sort((a, b) => a[2] - b[2])
      for (const [n, [col, row]] of cells.entries()) {
        const x = n * (cut.w + 2 * cut.rim),
          y = style * (cut.h + 2 * cut.rim)
        c.save()
        c.beginPath()
        c.rect(x, y, cut.w + 2 * cut.rim, cut.h + 2 * cut.rim)
        c.clip()
        for (const i of [-1, 0, 1])
          for (const j of [-1, 0, 1])
            c.drawImage(
              map.image,
              style * 444 * k,
              0,
              444 * k,
              888 * k,
              x + cut.rim - col * cut.w + i * 444,
              y + cut.rim - row * cut.h + j * 888,
              444,
              888,
            )
        c.restore()
      }
    }
  })
// Warm bulbs, a few cold tubes, the blue of a television. Some rooms are dim.
const roomLight = Fn(([h]) => {
  const warm = mix(vec3(1.12, 0.66, 0.29), vec3(1.14, 0.86, 0.55), fract(h.mul(7.3)))
  const color = select(h.lessThan(0.05), vec3(0.5, 0.72, 1.05), select(h.lessThan(0.12), vec3(1, 0.98, 0.9), warm))
  return color.mul(fract(h.mul(13.7)).mul(0.75).add(0.42))
})
// House fronts seen across a street. uv counts windows and storeys, whole blocks
// of 2048 columns choose one of the four fronts.
function facades(windows) {
  const sheet = texture(windows)
  const at = uv()
  const cell = floor(at),
    within = fract(at)
  const style = floor(cell.x.div(2048))
  const id = cell.x.mul(181).add(cell.y.mul(7)).toUint()
  const h = hash(id),
    pick = hash(id.add(91711))
  // Some houses keep late hours, others sleep.
  const busy = hash(floor(cell.x.div(23)).add(style.mul(977)).toUint()).mul(0.36).add(0.2)
  const on = step(h, busy)
  const n = select(on.greaterThan(0.5), floor(pick.mul(3.99)), floor(pick.mul(7.99)).add(4))
  const place = (x, y) =>
    vec2(
      n.mul(cut.w + 2 * cut.rim).add(cut.rim).add(x.mul(cut.w)).div(sheetWide),
      style.mul(cut.h + 2 * cut.rim).add(cut.rim).add(y.oneMinus().mul(cut.h)).div(sheetHigh).oneMinus(),
    )
  const stretch = vec2(cut.w / sheetWide, cut.h / sheetHigh)
  const photo = sheet.sample(place(within.x, within.y)).grad(dFdx(at).mul(stretch), dFdy(at).mul(stretch)).rgb
  const shine = on.mul(smoothstep(0.16, 0.5, luma(photo)))
  const room = roomLight(hash(id.add(3301)))
  // Too small to tell apart, windows melt into an even glow.
  const blur = smoothstep(0.42, 1.1, max(fwidth(at.x), fwidth(at.y)))
  const wall = light().add(uplight(at.y.mul(3.6))).mul(tint)
  const sharp = photo.mul(mix(wall.mul(1.9), room.mul(2.3), shine))
  const even = vec3(0.11, 0.105, 0.1).mul(wall).add(vec3(0.4, 0.22, 0.09).mul(busy))
  const material = surface(vec4(mix(sharp, even, blur), 1))
  material.mrtNode = mask(shine.mul(blur.oneMinus()).mul(0.2))
  return material
}

// Lit rooms behind large panes. The eye looks into boxes that are not there:
// walls, floor and ceiling are found along the line of sight. uv is in metres,
// whole kilometres of u shift the dice.
const box = { w: 3.7, h: 3.4, d: 4.6 }
function rooms() {
  const at = uv()
  const inside = Fn(() => {
    const out = normalWorld
    const side = normalize(vec3(out.z, 0, out.x.negate()))
    const eye = eyeRay()
    const ray = vec3(dot(eye, side), eye.y, max(dot(eye, out).negate(), 0.03))
    const cell = floor(at.div(vec2(box.w, box.h)))
    const from = at.sub(cell.mul(vec2(box.w, box.h)))
    const id = cell.x.mul(53).add(cell.y.mul(3571)).add(9000).toUint()
    const h = hash(id),
      h2 = hash(id.add(77)),
      h3 = hash(id.add(154)),
      h4 = hash(id.add(231))
    // Straight ahead a line of sight never meets the side walls.
    const tx = select(ray.x.greaterThan(0), from.x.sub(box.w).negate().div(max(ray.x, 0.001)), from.x.negate().div(min(ray.x, -0.001)))
    const ty = select(ray.y.greaterThan(0), from.y.sub(box.h).negate().div(max(ray.y, 0.001)), from.y.negate().div(min(ray.y, -0.001)))
    const tz = float(box.d).div(ray.z)
    const t = min(min(tx, ty), tz)
    const p = vec3(from, 0).add(ray.mul(t))
    const back = step(tz, min(tx, ty)),
      level = step(ty, min(tx, tz))
    // Light from a shaded lamp somewhere in the room.
    const lamp = vec3(h2.mul(1.9).add(0.9), h3.mul(0.9).add(1.7), h4.mul(1.6).add(1.6))
    const gap = p.sub(lamp)
    const near = dot(gap, gap).mul(0.36).add(0.5).reciprocal()
    const paper = mix(vec3(0.84, 0.6, 0.36), mix(vec3(0.58, 0.56, 0.36), vec3(0.8, 0.38, 0.25), h3), h2)
    const wall = select(level.greaterThan(0.5), select(ray.y.greaterThan(0), vec3(0.9, 0.85, 0.75), vec3(0.3, 0.19, 0.12)), paper).toVar()
    // What the walls hold: a painting and a sideboard, books up to the ceiling, an
    // open door to a bright corridor, or striped paper with mirrors.
    const along = select(back.greaterThan(0.5), p.x, p.z)
    const upright = level.oneMinus()
    const kind = hash(id.add(308))
    const library = step(kind, 0.16),
      office = step(abs(kind.sub(0.33)), 0.17),
      salon = step(abs(kind.sub(0.65)), 0.15)
    wall.mulAssign(step(0.5, fract(along.mul(5.4))).mul(0.24).mul(salon).mul(upright).oneMinus())
    // Panels of dark wood go round the better rooms.
    const field = fract(along.mul(1.35))
    const inner = min(min(field, field.oneMinus()).mul(0.74), min(p.y.sub(0.1), float(0.98).sub(p.y)))
    const boarded = vec3(0.34, 0.19, 0.1).mul(step(0.07, inner).mul(0.4).add(0.6)).mul(step(1, p.y).mul(0.9).add(1))
    wall.assign(mix(wall, boarded, step(p.y, 1.06).mul(upright).mul(max(office, salon))))
    // A painting of hills in a gilded frame. In the salon it hangs upright and high.
    const spot = vec2(along.sub(h4.mul(1.6).add(0.9)), p.y.sub(salon.mul(0.2).add(1.75)))
      .div(mix(vec2(h2.mul(0.3).add(0.28), h3.mul(0.2).add(0.24)), vec2(0.36, 0.62), salon))
    const brim = max(abs(spot.x), abs(spot.y))
    const hills = spot.y.add(sin(spot.x.mul(h.mul(3).add(1.6)).add(h2.mul(9))).mul(0.35))
    const scene = mix(mix(vec3(0.1, 0.16, 0.13), vec3(0.3, 0.12, 0.08), h3), mix(vec3(0.62, 0.52, 0.34), vec3(0.3, 0.42, 0.48), h2), smoothstep(-0.1, 0.12, hills))
    const shown = mix(scene, vec3(0.5, 0.46, 0.4).mul(p.y.mul(0.45)), salon)
    const hangs = step(brim, 1).mul(upright).mul(max(library, office).oneMinus())
    wall.assign(mix(wall, mix(shown, vec3(0.78, 0.54, 0.22), step(0.84, brim)), hangs))
    // Below it a sideboard with doors, or shelves full of books.
    const tall = mix(h.mul(0.5).add(0.62), 2.72, library)
    const reaches = max(step(abs(along.sub(h3.mul(1.8).add(0.9))), 0.85), library)
    const shelf = step(p.y, tall).mul(reaches).mul(upright).mul(office.oneMinus())
    const gapAt = fract(along.mul(2.35))
    const doors = vec3(0.26, 0.15, 0.085).mul(step(abs(gapAt.sub(0.5)), 0.47).mul(0.5).add(0.5)).mul(step(tall.sub(0.045), p.y).mul(1.1).add(1))
    const book = floor(along.mul(21))
    const spine = hash(book.add(floor(p.y.mul(3)).mul(77)).add(500).toUint())
    const row = step(fract(p.y.mul(3)), spine.mul(0.3).add(0.6)).mul(0.8).add(0.2)
    const cloths = mix(vec3(0.16, 0.24, 0.2), vec3(0.6, 0.47, 0.28), step(0.66, spine))
    const backs = mix(vec3(0.42, 0.14, 0.08), cloths, step(0.4, spine)).mul(row)
    // From afar a wall of books is one brown thing.
    const afar = smoothstep(0.35, 1.2, fwidth(at.x).mul(21)).mul(0.85)
    const books = mix(backs, vec3(0.3, 0.19, 0.11), afar)
      .mul(step(0.05, fract(along.div(1.12))).mul(0.6).add(0.4))
    wall.assign(mix(wall, mix(doors, books, max(step(0.5, h4), library)), shelf))
    const door = vec2(along.sub(h2.mul(1.8).add(0.95)), p.y)
    const frame = step(abs(door.x), 0.56).mul(step(door.y, 2.3)).mul(upright).mul(office)
    const corridor = mix(vec3(1.25, 1.1, 0.8), vec3(0.8, 0.5, 0.26), step(door.y, 0.9))
    wall.assign(mix(wall, mix(vec3(0.24, 0.14, 0.08), corridor, step(abs(door.x), 0.46).mul(step(door.y, 2.2))), frame))
    const bulb = smoothstep(0.24, 0.1, length(from.add(ray.xy.mul(lamp.z.div(ray.z))).sub(lamp.xy)))
    // Paint brighter than white keeps the light on, dark paint keeps it off.
    const always = step(1.5, tint.r)
    const on = max(step(h, 0.62), always).mul(step(0.5, tint.r))
    const glow = roomLight(hash(id.add(400)))
    const warm = wall.mul(near).mul(glow).mul(1.7).add(bulb.mul(glow).mul(1.4))
    // Curtains hang at both sides, now and then a blind is half down.
    const fold = sin(from.x.mul(46).add(h.mul(9))).mul(0.18).add(0.82)
    const hem = min(from.x, from.x.sub(box.w).negate())
    const drape = step(hem, h4.mul(0.5).add(0.18)).mul(step(0.3, h2))
    const blind = step(from.y, h3.mul(1.9).add(1.5)).oneMinus().mul(step(h2, 0.42))
    const cloth = max(drape, blind)
    const curtain = mix(vec3(0.86, 0.64, 0.42), vec3(0.7, 0.24, 0.16), step(0.72, h3)).mul(glow).mul(fold).mul(0.62)
    const veiled = mix(warm, curtain, cloth).toVar()
    // People have come to the windows. Against the light of their rooms they are
    // little more than shapes, which is not enough for a window right at the lane.
    const away = smoothstep(5, 9, length(positionWorld.sub(cameraPosition)))
    for (const i of [0, 1, 2]) {
      const [here, size, coat] = [0, 1, 2].map((n) => hash(id.add(1200 + i * 7 + n)))
      const at = from.add(ray.xy.mul(size.mul(0.35).add(0.3).div(ray.z)))
      const x = at.x.sub(size.sub(0.5).mul(0.9).add(0.85 + i))
      const under = size.mul(0.24).add(1.58).sub(at.y)
      // Head, neck, shoulders and arms, hips.
      const tilt = coat.sub(0.5).mul(0.07)
      const head = smoothstep(1.12, 0.92, length(vec2(x.add(tilt).div(0.085), under.sub(0.125).div(0.125))))
      const neck = step(abs(x), 0.052).mul(step(0.12, under))
      const outline = pow(under.sub(0.255).div(0.13).clamp(0, 1), 0.45).mul(0.23)
        .add(smoothstep(0.35, 0.8, under).mul(0.035)).sub(smoothstep(0.82, 1.02, under).mul(0.09))
      const body = max(neck, smoothstep(0.015, -0.015, abs(x).sub(outline)).mul(step(0.255, under)))
      const someone = max(head, body).mul(step(here, 0.4)).mul(blind.oneMinus()).mul(away)
      const clothes = mix(vec3(0.075, 0.03, 0.02), vec3(0.02, 0.02, 0.026), step(0.4, coat)).mul(glow.add(0.4))
      veiled.assign(mix(veiled, clothes, someone))
    }
    const dark = mix(vec3(0.014, 0.018, 0.028), vec3(0.05, 0.06, 0.09), cloth.mul(0.6)).add(street(reflect(eye, out)).mul(0.1))
    const facing = max(dot(eye.negate(), out), 0)
    const sheen = street(reflect(eye, out)).mul(pow(facing.oneMinus(), 4).mul(0.6))
    return vec4(mix(dark, veiled, on).add(sheen).mul(tint).mul(always.mul(0.5).oneMinus()), on)
  })()
  const material = surface(vec4(inside.rgb, 1))
  material.mrtNode = mask(inside.a.mul(0.12))
  return material
}

// The inside of a railway car: benches and dark panes on the far side, cards above
// them, poles and straps close to the glass, a lamp in every bay. uv is in metres
// from the end of the car and from its floor.
const car = { deep: 2.5, high: 2.45, bay: 1.85 }
function saloon() {
  const inside = Fn(() => {
    const out = normalWorld
    const side = normalize(vec3(out.z, 0, out.x.negate()))
    const eye = eyeRay()
    const ray = vec3(dot(eye, side), eye.y, max(dot(eye, out).negate(), 0.03))
    const from = uv()
    const ty = select(ray.y.greaterThan(0), from.y.sub(car.high).negate().div(max(ray.y, 0.001)), from.y.negate().div(min(ray.y, -0.001)))
    const tz = float(car.deep).div(ray.z)
    const p = vec3(from, 0).add(ray.mul(min(ty, tz)))
    const level = step(ty, tz)
    // Metres from the middle of the nearest bay.
    const middle = (x, wide) => fract(x.div(wide)).sub(0.5).mul(wide)
    const x = abs(middle(p.x, car.bay))
    const pane = step(x, 0.7).mul(step(abs(p.y.sub(1.42)), 0.44))
    const rim = step(x, 0.75).mul(step(abs(p.y.sub(1.42)), 0.49)).sub(pane)
    const dice = hash(floor(p.x.div(0.62)).add(4000).toUint())
    const cards = mix(mix(vec3(0.75, 0.26, 0.12), vec3(0.9, 0.74, 0.42), fract(dice.mul(7))), mix(vec3(0.16, 0.36, 0.42), vec3(0.86, 0.84, 0.76), fract(dice.mul(13))), step(0.5, dice))
    const line = step(0.3, fract(p.y.mul(17))).mul(0.3).add(0.7)
    const cane = step(0.06, fract(p.x.div(0.4625))).mul(0.45).add(0.55)
    const wall = vec3(0.6, 0.66, 0.5).toVar()
    wall.assign(mix(wall, cards.mul(line), step(2, p.y).mul(step(p.y, 2.28)).mul(step(abs(middle(p.x, 0.62)), 0.27))))
    wall.assign(mix(wall, vec3(0.42, 0.2, 0.09).mul(cane), step(p.y, 0.92)))
    wall.assign(mix(wall, vec3(0.05, 0.04, 0.035), step(p.y, 0.44)))
    wall.assign(mix(mix(wall, vec3(0.75, 0.72, 0.6), rim), vec3(0.025, 0.035, 0.05), pane))
    const flat = select(ray.y.greaterThan(0), vec3(0.95, 0.9, 0.74), vec3(0.2, 0.12, 0.085).mul(step(0.08, fract(p.x.mul(2.4))).mul(0.3).add(0.7)))
    const paper = mix(wall, flat, level)
    const gap = vec3(middle(p.x, car.bay), p.y.sub(2.3), p.z.sub(1.25))
    const glow = vec3(1.04, 0.88, 0.62)
    const color = paper.mul(glow).mul(dot(gap, gap).mul(0.62).add(0.42).reciprocal()).mul(1.05).toVar()
    // The lamps themselves, and what they throw onto the dark panes.
    const bulb = smoothstep(0.2, 0.15, length(gap.xz)).mul(level).mul(step(0, ray.y))
    color.addAssign(glow.mul(bulb).mul(1.6))
    color.addAssign(glow.mul(pane).mul(level.oneMinus()).mul(smoothstep(0.24, 0.02, abs(p.y.sub(1.66)))).mul(smoothstep(0.5, 0.1, x)).mul(0.32))
    // Straps on their rail, and a pole in every bay. All of it hangs in the air.
    const at = (z) => from.add(ray.xy.mul(float(z).div(ray.z)))
    const [near, far] = [at(0.62), at(0.95)]
    const strap = abs(middle(far.x, 0.4625))
    const leather = step(strap, 0.011).mul(step(1.86, far.y)).mul(step(far.y, 2.16))
    const ring = smoothstep(0.02, 0.01, abs(length(vec2(strap, far.y.sub(1.79))).sub(0.055)))
    const rail = step(abs(far.y.sub(2.16)), 0.014)
    const pole = smoothstep(0.024, 0.017, abs(middle(near.x, car.bay).abs().sub(0.92))).mul(step(near.y, car.high))
    color.assign(mix(color, vec3(0.1, 0.06, 0.035), leather.mul(step(0.95, p.z))))
    color.assign(mix(color, vec3(0.92, 0.84, 0.62), max(ring, rail).mul(step(0.95, p.z))))
    color.assign(mix(color, vec3(0.98, 0.86, 0.6), pole.mul(step(0.62, p.z))))
    const sheen = street(reflect(eye, out)).mul(pow(max(dot(eye.negate(), out), 0).oneMinus(), 4).mul(0.6))
    return color.add(sheen).mul(tint)
  })()
  const material = surface(vec4(inside, 1))
  material.mrtNode = mask(0.1)
  return material
}

// Glass roofs that glow from the rooms below: rolled glass with a net of wire in
// it. What is seen through a pane lies deeper than the pane, and each one bends
// the view a little, so that lamps and dark benches break at the bars.
function glazing() {
  const at = uv(),
    size = vec2(0.62, 0.78)
  const color = Fn(() => {
    const eye = eyeRay()
    const pane = floor(at.div(size)),
      seed = pane.x.mul(131).add(pane.y).add(20000)
    const dice = vec2(hash(seed.toUint()), hash(seed.add(7919).toUint())).toVar()
    const through = eye.xz.div(max(eye.y.negate(), 0.2)).add(dice.sub(0.5).mul(0.34)).toVar()
    const below = positionWorld.xz
    const nook = fract(below.add(through.mul(2.6)).div(vec2(3.6, 4.6))).sub(0.5).mul(vec2(3.6, 4.6))
    const far = dot(nook, nook)
    const benches = smoothstep(-0.2, 0.22, mx_noise_float(below.add(through.mul(4)).mul(0.8)))
    const room = vec3(1, 0.47, 0.15).mul(exp(far.mul(-0.55)).mul(benches.mul(0.7).add(0.3)).mul(1.5).add(0.16)).add(vec3(1.7, 1.25, 0.75).mul(exp(far.mul(-13))))
    // Soot has run down the glass and lies along the bars. Here and there a pane
    // has been tarred over, others are newer or greener.
    const cell = fract(at.div(size)),
      rim = min(cell, cell.oneMinus()).mul(size)
    const soot = smoothstep(-0.3, 0.5, mx_noise_float(at.mul(vec2(11, 1.6)))).mul(0.5).add(0.5).mul(smoothstep(-0.02, 0.13, min(rim.x, rim.y.mul(0.8))).mul(0.75).add(0.25))
    const make = mix(vec3(1), vec3(0.72, 1, 0.8), step(0.7, dice.x)).mul(dice.y.mul(0.55).add(0.5)).mul(step(dice.y, 0.9).mul(0.96).add(0.04))
    const fine = fwidth(at),
      mesh = abs(fract(vec2(at.x.add(at.y), at.x.sub(at.y)).mul(22)).sub(0.5))
    const net = smoothstep(0.41, 0.48, max(mesh.x, mesh.y)).mul(smoothstep(0.014, 0.003, max(fine.x, fine.y))).mul(0.34).oneMinus()
    const bars = smoothstep(vec2(0.022).add(fine), vec2(0.022).sub(fine), rim)
    const sky = street(reflect(eye, normalWorld)).mul(pow(max(dot(eye.negate(), normalWorld), 0).oneMinus(), 4).mul(0.6).add(0.035))
    const seen = room.mul(tint).mul(soot).mul(make).mul(net)
    return vec4(mix(seen.add(sky), vec3(0.11, 0.12, 0.1).mul(light()), max(bars.x, bars.y)), luma(seen).mul(0.4))
  })()
  const material = surface(vec4(color.rgb, 1))
  material.mrtNode = mask(color.a)
  return material
}

// ------------------------------------------------------- signs, screens, people

// Neon tubes and lit letters. The painted picture is the light itself.
function signs(map) {
  const base = texture(map, uv())
  const material = surface(vec4(base.rgb.mul(tint).mul(1.25).add(vec3(0.02).mul(light())), 1))
  material.mrtNode = mask(luma(base.rgb).mul(0.95))
  return material
}
// Letters without a panel, seen from both sides against the sky.
function letters(map) {
  const base = texture(map, uv())
  const material = surface(vec4(base.rgb.mul(tint).mul(1.25), outline(map, base.a)), { alphaTest: 0.4 })
  material.mrtNode = mask(luma(base.rgb).mul(0.9))
  return material
}
// Advertising screens made of small lamps, which only show from close by.
// Panels fade into the next one every few seconds. uv holds the place on a panel,
// whole numbers of u choose which one it starts with. Above 8, v is a running
// line of text and u its way along the wall.
function screens(map) {
  const at = uv()
  const runs = step(8, at.y)
  const first = floor(at.x.div(2)),
    x = at.x.sub(first.mul(2)).clamp(0.004, 0.996),
    y = at.y.clamp(0.004, 0.996)
  const time = air.clock.div(7).add(first.mul(0.37))
  const turn = floor(time),
    swap = smoothstep(0.9, 1, fract(time))
  const line = vec2(at.x.add(air.clock.mul(0.042)), at.y.sub(8))
  const panel = (n) => {
    const i = n.mod(panels)
    const place = vec2(i.mod(4).add(x).div(4), y.sub(1).sub(floor(i.div(4))).div(4).add(1))
    return texture(map, mix(place, line, runs)).rgb
  }
  const picture = mix(panel(turn.add(first)), panel(turn.add(first).add(1)), swap)
  const dots = fract(at.mul(vec2(150, 150))).sub(0.5)
  const close = smoothstep(0.35, 0.12, fwidth(at.y).mul(150)).mul(runs.oneMinus())
  const lamp = smoothstep(0.5, 0.2, length(dots)).mul(1.5).add(0.25)
  const color = picture.mul(mix(float(1), lamp, close)).mul(tint)
  const material = surface(vec4(color.mul(1.25), 1))
  material.mrtNode = mask(luma(color).mul(0.42))
  return material
}
// Printed boards, posters and banners: ordinary paint under the lamps.
function printed(map) {
  // Long boards show their strip several times.
  map.wrapS = T.RepeatWrapping
  return surface(vec4(texture(map, uv()).rgb.mul(tint).mul(light().add(0.03)), 1))
}
// Shop fronts are photographs taken at night: they bring their own light.
function shopfronts(map) {
  const base = texture(map, uv()).rgb
  const material = surface(vec4(base.mul(tint).mul(light().mul(0.5).add(1.06)), 1))
  material.mrtNode = mask(smoothstep(0.4, 0.95, luma(base)).mul(0.25))
  return material
}
// The crowd is photographed under warm lamps as well. Seen from above, heads and
// shoulders stand out and the rest sinks into the shade between the people.
function cheering(map) {
  const base = texture(map, uv())
  const above = smoothstep(0.3, 0.72, eyeRay().y.negate())
  const shade = smoothstep(0.86, 0.5, uv().y).mul(above).mul(0.86).oneMinus()
  const bob = sin(air.clock.mul(5.2).add(positionLocal.x.mul(1.9)).add(positionLocal.z.mul(2.3))).mul(0.026).mul(uv().y)
  const material = surface(vec4(base.rgb.mul(tint).mul(light().mul(1.15).add(0.13)).mul(shade), outline(map, base.a)), { alphaTest: 0.45 })
  material.positionNode = positionLocal.add(vec3(0, bob, 0))
  return material
}
// Iron grating and lattice work with real holes.
function grating() {
  const map = paint(128, 128, (c) => {
    c.clearRect(0, 0, 128, 128)
    c.fillStyle = '#fff'
    for (let i = 0; i < 8; i++) c.fillRect(i * 16, 0, 5, 128)
    for (let i = 0; i < 2; i++) c.fillRect(0, i * 64, 128, 8)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const base = texture(map, uv())
  return surface(vec4(tint.mul(light()), outline(map, base.a)), { alphaTest: 0.42 })
}

// ---------------------------------------------------------------------- air

// Steam: soft cards that always face the eye. The position is the vent, the
// normal holds size, dice and climb, uv the corner.
function steam() {
  const dice = attribute('normal', 'vec3')
  const life = fract(air.clock.mul(dice.z).add(dice.y))
  const corner = uv().sub(0.5)
  const size = dice.x.mul(life.mul(1.25).add(0.35))
  const right = vec3(cameraViewMatrix[0].x, cameraViewMatrix[1].x, cameraViewMatrix[2].x),
    above = vec3(cameraViewMatrix[0].y, cameraViewMatrix[1].y, cameraViewMatrix[2].y)
  const drift = vec3(life.mul(life).mul(0.5), life.mul(1.9), life.mul(0.25)).mul(dice.x)
  const material = new T.NodeMaterial()
  material.positionNode = positionLocal.add(drift).add(right.mul(corner.x).add(above.mul(corner.y)).mul(size))
  const old = varying(life),
    die = varying(dice.y)
  const body = Fn(() => {
    const at = uv().sub(0.5)
    const churn = mx_noise_float(vec3(at.mul(3.2), die.mul(31).add(air.clock.mul(0.32))))
    const edge = smoothstep(0.5, 0.06, length(at).add(churn.mul(0.17)))
    const near = smoothstep(0.6, 3.5, length(positionWorld.sub(cameraPosition)))
    return edge.mul(smoothstep(0, 0.16, old)).mul(smoothstep(1, 0.4, old)).mul(near).mul(churn.mul(0.35).add(0.8))
  })()
  material.colorNode = vec4(tint, body.mul(0.3))
  material.transparent = true
  material.depthWrite = false
  material.side = T.DoubleSide
  material.mrtNode = mrt({ mask: vec4(0, 0, 0, 0) })
  return material
}
// Light that shows in the wet air: cones below lamps, beams of searchlights.
// v runs from the source to the end, u across.
function beams() {
  const material = new T.NodeMaterial()
  const at = uv()
  const across = abs(at.x.sub(0.5)).mul(2)
  const soft = pow(max(across.oneMinus(), 0), 1.6).mul(pow(max(at.y.oneMinus(), 0), 1.7)).mul(smoothstep(0, 0.03, at.y))
  const near = smoothstep(0.5, 4, length(positionWorld.sub(cameraPosition)))
  material.colorNode = vec4(tint.mul(soft).mul(near), 0)
  material.transparent = true
  material.depthWrite = false
  material.side = T.DoubleSide
  material.blending = T.CustomBlending
  material.blendSrc = T.OneFactor
  material.blendDst = T.OneFactor
  material.blendEquation = T.AddEquation
  material.fog = false
  material.mrtNode = mrt({ mask: vec4(0, 0, 0, 0) })
  return material
}

// Varnish, chrome, wet iron and window glass pick up the lights of the street.
function polished() {
  const color = Fn(() => {
    const eye = eyeRay()
    const facing = max(dot(eye.negate(), normalWorld), 0)
    const shine = pow(facing.oneMinus(), 3).mul(0.75).add(0.12)
    return vec4(tint.mul(light()).add(street(reflect(eye, normalWorld)).mul(shine)), 1)
  })()
  return surface(color)
}
// Painted steel. Where the paint has gone it rusts, worn edges are nearly bright.
function riveted(map) {
  const measure = texture(map, uv())
  const color = Fn(() => {
    const m = measure.toVar()
    const bump = relief(vec3(m.b), 0.036)
    const eye = eyeRay()
    const level = luma(tint)
    const coat = tint.mul(m.r.mul(m.r).mul(3.3).add(0.12))
    const stained = mix(coat, vec3(0.62, 0.27, 0.11).mul(level).mul(m.r.add(0.35)), smoothstep(0.02, 0.6, m.g).mul(0.8))
    const bare = mix(vec3(0.3, 0.11, 0.045), vec3(1.5, 1.05, 0.78), m.r.mul(m.r)).mul(level.mul(0.7).add(0.02))
    const gone = smoothstep(0.66, 0.86, m.g)
    const facing = max(dot(eye.negate(), bump.xyz), 0)
    const shine = pow(facing.oneMinus(), 3).mul(0.42).add(0.035).mul(gone.mul(0.7).oneMinus()).mul(m.r.add(0.4))
    return vec4(mix(stained, bare, gone).mul(light(bump.xyz, mix(float(1), bump.w, 0.8))).add(street(reflect(eye, bump.xyz)).mul(shine)), 1)
  })()
  return surface(color, { photo: map })
}
function tiled(map) {
  const base = texture(map, uv()).rgb
  const color = Fn(() => {
    const eye = eyeRay()
    const facing = max(dot(eye.negate(), normalWorld), 0)
    const gloss = pow(facing.oneMinus(), 3).mul(0.55).add(0.03)
    const lit = light()
    return vec4(base.mul(tint).mul(lit).add(lit.mul(gloss).mul(0.42)), 1)
  })()
  return surface(color, { photo: map })
}

// Everything is made anew for each visit, because the view gives all of it back
// when the rider goes to another course.
export async function materials({ sky, ground, planks, facade, shops, crowd, billboards }, pause) {
  // One picture at a time, or painting all of them would hold up the page.
  const done = async (map) => {
    await pause(true)
    return map
  }
  const bricks = await done(quarter(ground, 1, 0)),
    slabs = await done(quarter(ground, 1, 1))
  const mats = {
    stone: photographed(slabs, 0.012),
    paving: photographed(slabs, 0.01, { sky, wet: 0.55, damp: 0.4, deep: float(0.55) }),
    brick: weathered(bricks, await done(years()), 0.02),
    mural: painted(bricks, await done(murals())),
    // Between the neon signs the whole road is a mirror, elsewhere its puddles are.
    asphalt: photographed(await done(quarter(ground, 0, 0)), 0.008, { sky, wet: 0.95, damp: 0.5, scale: 0.8, deep: mix(0.5, -0.25, air.neon) }),
    roof: photographed(await done(quarter(ground, 0, 1)), 0.02, { sky, wet: 0.5, damp: 0.42 }),
    timber: photographed(await done(quarter(planks, 1, 1)), 0.012, { sky, wet: 0.85, damp: 0.34 }),
    solid: surface(vec4(tint.mul(light()), 1)),
    gloss: polished(),
    steel: riveted(await done(steelSheet())),
    facade: facades(await done(sorted(facade))),
    panes: rooms(),
    saloon: saloon(),
    glass: glazing(),
    glow: glows(surface(vec4(tint, 1))),
    signs: signs(await neon(pause)),
    letters: letters(await done(plates())),
    screens: screens(await done(advertising(billboards))),
    print: printed(await done(boards())),
    shop: shopfronts(shops),
    people: cheering(crowd),
    grate: grating(),
    tile: tiled(await done(tiles())),
    puddle: puddleMaterial(),
    steam: steam(),
    beam: beams(),
  }
  return mats
}
export const airy = ['glow', 'puddle', 'steam', 'beam', 'signs', 'letters', 'screens']
