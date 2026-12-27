import * as T from 'three/webgpu'
import {
  Fn,
  If,
  abs,
  attribute,
  cameraPosition,
  dot,
  exp,
  float,
  floor,
  fract,
  fwidth,
  length,
  max,
  mix,
  mrt,
  normalLocal,
  normalWorld,
  normalWorldGeometry,
  normalize,
  positionLocal,
  positionWorld,
  pow,
  pow2,
  pow4,
  reflect,
  sin,
  smoothstep,
  texture,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { air, throughAir } from './kyoto-air.js'
import { waterMaterial } from './kyoto-far.js'
import { lightMap, plot } from './kyoto-plan.js'
import { pagodaAt, pagodaFoot } from './kyoto-temple.js'
import { bark, boards, boughs, culm, fibre, tiles, trees } from './kyoto-paint.js'
import { hallway } from './kyoto-shrine.js'
import { mirrored } from './kyoto-sky.js'
import { puddleMaterial } from './puddles.js'
import { glows } from './rush.js'
import { inside, outline, painted, pictures, quarter, relief } from './surface.js'
import groundArt from './art/kyoto/ground.avif'
import mapleArt from './art/kyoto/maple.avif'
import cedarArt from './art/kyoto/cedar.avif'
import bambooArt from './art/kyoto/bamboo.avif'
import machiyaArt from './art/kyoto/machiya.avif'
import stallArt from './art/kyoto/stalls.avif'
import crowdArt from './art/kyoto/crowd.avif'

// The map of all lamp light, as a texture that every material asks for its share.
async function lampMap(pause) {
  const { data, w, h } = await lightMap(pause)
  const half = new Uint16Array(data.length)
  for (let i = 0; i < data.length; i++) {
    half[i] = T.DataUtils.toHalfFloat(data[i])
    if (i % 65536 === 0) await pause()
  }
  const map = new T.DataTexture(half, w, h, T.RGBAFormat, T.HalfFloatType)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export async function materials(grain, skyAt, pause) {
  const [soil, maple, cedar, bamboo, machiya, stall, crowd] = await pictures(
    groundArt,
    mapleArt,
    cedarArt,
    bambooArt,
    machiyaArt,
    stallArt,
    crowdArt,
  )
  machiya.wrapS = T.RepeatWrapping
  // One picture at a time, or painting all of them would hold up the page.
  const done = async (map) => {
    await pause(true)
    return map
  }
  const slabs = await done(quarter(soil, 0, 0)),
    dirt = await done(quarter(soil, 1, 0)),
    moss = await done(quarter(soil, 0, 1)),
    boulders = await done(quarter(soil, 1, 1))
  soil.dispose()

  await pause()
  const lampLight = texture(await lampMap(pause))
  // Light of all lamps on a surface: from above on the ground, from the side on
  // walls, fading over the height of the lanterns.
  const lampsOn = Fn(([at, flat]) => {
    const light = vec3(0).toVar()
    // Worked out here once and not again inside the branch.
    const upright = normalWorld.y.toVar(),
      level = flat.toVar()
    // Nothing to look up while the sun is still shining.
    If(air.lamps.greaterThan(0.001), () => {
      const spot = lampLight.sample(vec2(at.x.sub(plot.x).div(plot.wide), float(plot.z).sub(at.z).div(plot.long))).level(0)
      const lane = spot.a.add(at.z.add(1500).mul(0.155).sub(350))
      const h = at.y.sub(lane)
      // Where several lamps hang together a wall does not get brighter without end.
      const wall = spot.g.mul(1.14).div(spot.g.mul(0.24).add(1)).mul(exp(max(h.sub(2.3), 0).mul(-0.62))).mul(smoothstep(-1.2, 1.8, h).mul(0.72).add(0.28))
      const ground = spot.r.mul(exp(max(h.sub(0.5), 0).mul(-0.9)))
      const tone = mix(vec3(1, 0.6, 0.27), vec3(1, 0.22, 0.1), spot.b)
      light.assign(tone.mul(mix(wall, ground, level)).mul(air.lamps))
      // The pagoda is lit from its foot, so that walls and eaves glow over the town, and
      // so are the walls of its mound.
      const near = smoothstep(31, 25, length(at.xz.sub(vec2(...pagodaAt))))
      const rise = at.y.sub(pagodaFoot())
      const facing = smoothstep(0.4, -0.35, upright)
      const tower = smoothstep(66, 0, rise).mul(1.6).add(0.4),
        mound = fract(rise.div(7)).oneMinus().mul(0.62).add(0.12)
      light.addAssign(vec3(1, 0.47, 0.17).mul(near).mul(facing).mul(rise.greaterThan(0).select(tower, mound)).mul(air.lamps))
    })
    // The name of the city shines on the yard it stands in.
    If(air.shown.greaterThan(0.001), () => {
      const from = at.sub(air.name)
      const gap = from.sub(from.clamp(air.span.negate(), air.span)).toVar()
      const away = length(gap)
      const facing = dot(normalWorld, gap).negate().div(away.add(0.1)).mul(0.5).add(0.5)
      light.addAssign(vec3(1, 0.5, 0.19).mul(exp(away.mul(-0.15))).mul(facing).mul(air.shown))
      // So do the two lanterns under the eaves of the hall.
      const [x, y, s] = hallway.lamp
      const lamp = vec3(at.x.abs().sub(x), at.y.sub(y), at.z.add(s)).toVar()
      const near = dot(lamp, lamp)
      const own = dot(normalWorld.mul(vec3(at.x.sign(), 1, 1)), lamp).negate().div(near.sqrt().add(0.05))
      const share = own.mul(0.6).add(0.4).max(0).mul(3.4).div(near.add(0.35))
      light.addAssign(vec3(1, 0.55, 0.22).mul(share).mul(smoothstep(-9, -5, at.z)))
    })
    return light
  })
  const level = smoothstep(0.45, 0.85, normalWorld.y.abs())
  // The shadow pass asks every colour for its opacity. This answer is the same for all
  // solid things, so they share one program there instead of bringing one each.
  const solidly = (color) => Object.defineProperty(color, 'a', { value: float(1) })

  // A lit surface: its colour, and the lamps that shine on it.
  const lit = (color, { depth = 0, glow = 1, side = T.DoubleSide, add = null, vertex = true } = {}) => {
    const material = new T.MeshLambertNodeMaterial({ side })
    const base = color.toVar()
    const own = vertex ? base.mul(painted).toVar() : base
    material.colorNode = solidly(vec4(own, 1))
    if (depth) material.normalNode = relief(base, depth)
    const lamps = own.mul(lampsOn(positionWorld, level)).mul(glow)
    material.emissiveNode = add ? lamps.add(add(own)) : lamps
    return material
  }
  const eye = normalize(positionWorld.sub(cameraPosition))
  // Multiplied and not pow(), which has no answer when rounding makes this a hair less than 0.
  const rim = pow4(abs(dot(eye, normalWorld)).oneMinus())
  // The low sun and the sky on smooth paint, wet stone and tiles.
  const gloss = (n, power, amount, sky) =>
    air.gold
      .mul(pow(max(dot(reflect(eye, n), air.sun), 0), power).mul(air.shine).mul(amount))
      .add(air.sheen.mul(rim).mul(sky))

  const patchAt = (scale) => texture(grain, positionWorld.xz.div(scale))
  const mud = varying(attribute('uv', 'vec2'))

  // Moss and leaves, trodden path and bare rock grow into each other. The first
  // texture coordinate tells how much rock there is, or below 0 how many fallen
  // leaves, the second one how much path. From 2 on the path is white gravel.
  const earth = (() => {
    const at = positionWorld.xz
    const color = Fn(() => {
      const patch = patchAt(17).r.toVar()
      // On a steep face the pictures are laid on from the side, or they would be drawn out.
      const n = normalWorldGeometry.abs()
      const face = n.y.lessThan(0.64).select(n.x.greaterThan(n.z).select(positionWorld.zy, positionWorld.xy), at).toVar()
      const bits = patchAt(2.6).b
      const loose = patch.mul(0.9).add(bits.mul(0.3)).sub(0.6)
      const path = texture(dirt, at.div(2.3)).rgb.mul(vec3(0.94, 0.9, 0.84))
      const green = texture(moss, face.div(2.6).add(patch.mul(0.12))).rgb
      const rock = texture(boulders, face.div(3.1)).rgb.mul(0.86)
      // White gravel is the same grit, washed pale. Beyond 3 it is raked in lines that
      // run along with the lane.
      const grit = dot(texture(dirt, at.div(1.25)).rgb, vec3(0.3, 0.5, 0.2))
      const rake = mud.y.sub(3).mul(6.2832 / 0.19).sin().mul(0.5).add(0.5)
      const lines = mix(float(1), rake.mul(0.42).add(0.7), smoothstep(2.6, 3, mud.y).mul(smoothstep(46, 14, length(positionWorld.sub(cameraPosition)))))
      const white = vec3(1.02, 0.99, 0.93).mul(grit.mul(1.9).add(0.2)).mul(patch.mul(0.22).add(0.84)).mul(lines)
      // Fallen leaves gather into a carpet, brown needles lie under the cedars.
      const tone = texture(grain, at.div(1.9)).a
      const heap = texture(grain, at.div(0.62))
      const leaves = mix(vec3(0.42, 0.035, 0.012), mix(vec3(0.7, 0.17, 0.022), vec3(0.78, 0.42, 0.05), smoothstep(0.84, 0.9, heap.a)), smoothstep(0.35, 0.8, heap.a.mul(0.6).add(tone.mul(0.4))))
        .mul(heap.g.mul(1.25).add(0.2))
        .mul(bits.mul(0.7).add(0.7))
      const needles = vec3(0.13, 0.075, 0.042).mul(bits.mul(0.9).add(0.55))
      const c = mix(green, path, smoothstep(0.36, 0.64, mud.y.min(1).add(loose.mul(mud.y.min(1).mul(-0.55).add(0.8))))).toVar()
      c.assign(mix(c, needles, smoothstep(0.5, 0.72, patch.add(bits.mul(0.2)).sub(0.06)).mul(air.moss).mul(0.75)))
      c.assign(mix(c, rock, smoothstep(0.42, 0.58, mud.x.max(0).add(loose.mul(0.9)))))
      c.assign(mix(c, leaves, smoothstep(0.3, 0.62, mud.x.negate().add(patch.mul(0.5)).add(bits.mul(0.3)).sub(0.42))))
      c.assign(mix(c, white, smoothstep(1.4, 1.6, mud.y.add(loose.mul(0.3)))))
      return c.mul(patch.mul(0.5).add(0.76))
    })()
    return lit(color, { depth: 0.05 })
  })()

  // Granite slabs. After the rain the hollows are still wet and mirror whatever
  // stands or glows above them.
  const paving = (() => {
    const color = texture(slabs, uv()).rgb
    const wet = Fn(() => {
      const patch = patchAt(7.3).r,
        near = patchAt(1.9).r
      return smoothstep(0.3, 0.72, patch.mul(0.62).add(near.mul(0.5)))
    })().toVar()
    const material = lit(color.mul(mix(vec3(1.06, 1.02, 0.96), vec3(0.6, 0.6, 0.62), wet.mul(air.damp))), { depth: 0.045, glow: 1.15 })
    // Only the wettest places are traced for reflections, the rest shines on its own.
    material.mrtNode = mrt({ mask: vec4(0, smoothstep(0.42, 0.9, wet.mul(air.damp.mul(0.6).add(0.4))).mul(0.86), 0, 1) })
    return material
  })()

  // Dressed stone, boulders and lanterns, mapped from three sides so that they need
  // no coordinates. Moss settles on whatever faces up.
  const stone = (() => {
    const p = positionWorld
    const n = normalWorld.abs()
    const face = n.y.greaterThan(0.6)
    const flat = face.select(p.xz, n.x.greaterThan(n.z).select(p.zy, p.xy)).toVar()
    const fine = texture(grain, flat.div(0.75)),
      large = texture(grain, flat.div(3.7))
    const old = large.r.mul(0.62).add(fine.r.mul(0.38))
    const green = smoothstep(0.25, 0.9, normalWorld.y).mul(smoothstep(0.42, 0.62, old)).mul(air.moss)
    const grey = mix(vec3(0.2, 0.195, 0.18), vec3(0.42, 0.405, 0.375), fine.b.mul(0.4).add(old.mul(0.95)).sub(0.16))
    // Rain leaves dark streaks and pale lichen on the old faces.
    const streak = texture(grain, vec2(p.x.add(p.z).div(0.9), p.y.div(4.3))).r
    const worn = smoothstep(0.52, 0.66, texture(grain, flat.div(1.7).add(0.37)).r)
    const skin = mix(grey, vec3(0.45, 0.46, 0.38), worn.mul(0.34))
      .mul(large.r.mul(0.5).add(0.72))
      .mul(mix(smoothstep(0.7, 0.42, streak).mul(0.4).add(0.6), float(1), face.select(1, 0)))
    return lit(mix(skin, vec3(0.085, 0.12, 0.034).mul(fine.b.mul(0.9).add(0.5)), green.mul(0.9)), { depth: 0.03 })
  })()
  const wall = lit(texture(boulders, uv()).rgb.mul(vec3(1.05, 1, 0.94)), { depth: 0.07 })

  // Timber: the colour of the wood comes from the vertices, the fibre runs along v.
  const wood = texture(fibre(), uv()).rgb
  const old = texture(grain, vec2(positionWorld.x.add(positionWorld.z).div(2.7), positionWorld.y.div(5))).r
  const timber = lit(wood.mul(old.mul(0.5).add(0.86)).mul(1.5), {
    depth: 0.007,
    add: () => gloss(normalWorld, 14, 0.05, 0.05),
  })
  // The floor of the hall at the start: dark boards that generations of feet have polished.
  // They mirror the evening between the pillars. It is worked out here and not taken from
  // the screen, where whatever hangs outside the picture would be missing.
  const boardwalk = (() => {
    const at = positionWorld
    const across = at.x.div(hallway.board).add(0.5)
    const mirror = Fn(() => {
      // No board lies quite level.
      const lie = texture(grain, vec2(floor(across).mul(0.37), at.z.div(29)))
      const n = normalize(vec3(lie.r.sub(0.5).mul(0.05), 1, lie.b.sub(0.5).mul(0.03))).toVar()
      const ray = reflect(eye, n).toVar()
      const way = max(at.z.add(hallway.front), 0).div(max(ray.z.negate(), 0.05)).toVar()
      const hit = at.add(ray.mul(way)).toVar()
      const soft = way.mul(0.035).add(0.015)
      const beside = (x, r) => smoothstep(soft.negate(), soft, abs(abs(hit.x).sub(x)).sub(r))
      const open = smoothstep(soft, soft.negate(), hit.y.sub(hallway.beam))
        .mul(beside(hallway.bay, 0.21))
        .mul(beside(hallway.wing, 0.21))
      // Cedars stand in front of the sky on the left.
      const aside = ray.x.div(max(ray.z.negate(), 0.05))
      const crowns = texture(grain, vec2(aside.mul(0.9), ray.y.mul(0.35))).r
      const woods = smoothstep(-0.22, -0.4, aside.add(crowns.sub(0.5).mul(0.34)))
      const low = normalize(ray.mul(vec3(1, 0.55, 1)))
      const sky = mix(mirrored(skyAt, low), vec3(0.05, 0.075, 0.035), woods)
      const glint = at.add(ray.mul(max(at.z.add(hallway.lamp[2]), 0).div(max(ray.z.negate(), 0.05))))
      const flames = pow2(abs(glint.x).sub(hallway.lamp[0]).div(0.17)).add(pow2(glint.y.sub(hallway.lamp[1]).div(0.3)))
      const share = pow(max(dot(eye, n).negate(), 0).oneMinus(), 3.2).mul(0.9).add(0.06)
      return sky.mul(open).add(vec3(1.5, 0.95, 0.42).mul(exp(flames.negate()))).mul(share)
    })()
    const joint = smoothstep(0.5, float(0.49).sub(fwidth(across)), abs(fract(across).sub(0.5))).mul(0.5).add(0.5)
    // Deeper inside it gets dark.
    const deep = smoothstep(9, -3, at.z)
    const board = wood.mul(old.mul(0.3).add(0.82)).mul(deep.mul(0.34).add(0.1))
    return lit(board.mul(joint), { depth: 0.002, add: () => mirror.mul(joint) })
  })()
  // Vermilion that has stood in the rain for years: streaks run down, the paint has
  // worn off to grey wood here and there, and damp climbs up from the ground.
  const lacquer = (() => {
    const at = uv()
    const tint = painted
    const streak = texture(grain, vec2(at.x.mul(0.47).add(positionWorld.x.mul(0.11)), at.y.mul(0.075))).r
    const crack = texture(grain, vec2(at.x.mul(1.7).add(positionWorld.z.mul(0.09)), at.y.mul(0.13).add(0.4))).b
    const worn = smoothstep(0.6, 0.78, streak.mul(0.62).add(old.mul(0.52)))
    const paint = tint.mul(streak.mul(0.62).add(0.6)).mul(crack.mul(0.34).add(0.82)).mul(old.mul(0.42).add(0.78))
    const bare = vec3(0.33, 0.17, 0.1).mul(crack.mul(0.7).add(0.45)).mul(dot(tint, vec3(1)).min(1))
    return lit(mix(paint, bare, worn.mul(0.62)).mul(wood.g.mul(0.4).add(0.66)), {
      depth: 0.012,
      vertex: false,
      add: (own) =>
        gloss(normalWorld, 22, 0.13, 0.12)
          .mul(worn.oneMinus())
          // Red light bounces to and fro between the gates.
          .add(own.mul(vec3(1, 0.36, 0.17)).mul(air.gates.mul(0.3))),
    })
  })()

  const tileMap = await done(tiles())
  const pantile = texture(tileMap, uv()).rgb
  const roof = lit(pantile.mul(old.mul(0.5).add(0.78)), {
    depth: 0.06,
    add: () => gloss(normalWorld, 9, 0.1, 0.42).mul(pantile.g.mul(2.4)),
  })

  const trunk = lit(texture(await done(bark()), uv()).rgb.mul(1.12), { depth: 0.05 })
  const cane = lit(texture(culm(), uv()).rgb, {
    depth: 0.012,
    add: (own) => gloss(normalWorld, 18, 0.16, 0.12).add(own.mul(air.gold).mul(air.shine).mul(rim).mul(0.5)),
  })
  const plain = lit(vec3(1).mul(patchAt(1.3).b.mul(0.16).add(0.9)))

  // Lime wash and clay: rain has drawn dark streaks from above, and in places the coat
  // has come off the clay.
  const plaster = (() => {
    const p = positionWorld
    const along = p.x.add(p.z)
    const stain = texture(grain, vec2(along.div(3.1), p.y.div(9))).r,
      bits = texture(grain, vec2(along.div(1.3), p.y.div(1.3))).b,
      patch = texture(grain, vec2(along.div(6.7), p.y.div(4.1)).add(0.21)).r,
      streak = texture(grain, vec2(along.div(0.8), p.y.div(11)).add(0.4)).r
    const own = painted
    const worn = smoothstep(0.6, 0.68, patch.add(bits.mul(0.12)).sub(0.03))
    const skin = own.mul(stain.mul(0.4).add(0.72)).mul(bits.mul(0.16).add(0.9)).mul(smoothstep(0.62, 0.4, streak).mul(0.24).add(0.78))
    return lit(mix(skin, own.mul(vec3(0.74, 0.62, 0.5)).mul(bits.mul(0.4).add(0.72)), worn.mul(0.75)), { depth: 0.012, vertex: false })
  })()

  // Painted house fronts. The whole number in u says how brightly the house is lit:
  // paper shines, and light falls through the gaps between the bars of a lattice.
  const front = (() => {
    const at = uv()
    const u = fract(at.x),
      power = floor(at.x.add(0.0001))
    const image = texture(machiya, at)
    const within = (a, b, x) => smoothstep(a, a + 0.002, x).mul(smoothstep(b, b - 0.002, x))
    // The red quarter was painted like the gates of the shrine. Iron oxide on old wood is
    // browner and darker than that.
    const grey = dot(image.rgb, vec3(0.3, 0.55, 0.15))
    const c = mix(image.rgb, mix(image.rgb, grey.mul(vec3(1.2, 0.8, 0.6)), 0.35).mul(0.75), within(0.25, 0.5, u)).toVar()
    const luma = grey.toVar()
    const golden = within(0.505, 0.745, u).mul(smoothstep(0.16, 0.4, luma))
    const door = within(0.886, 0.985, u).mul(within(0.06, 0.53, at.y)).mul(smoothstep(0.22, 0.45, luma))
    const gap = smoothstep(0.07, 0.012, luma)
    const bars = within(0.016, 0.235, u)
      .mul(within(0.07, 0.56, at.y))
      .add(within(0.258, 0.402, u).mul(within(0.08, 0.57, at.y)))
      .add(within(0.764, 0.872, u).mul(within(0.08, 0.57, at.y)))
      .add(within(0.82, 0.955, u).mul(within(0.7, 0.97, at.y)).mul(0.6))
      .mul(gap)
    // Brighter in the middle of a room than along its beams.
    const soft = sin(fract(u.mul(4)).mul(3.1416)).mul(0.5).add(0.62).mul(sin(at.y.mul(6.2832).sub(0.4)).mul(0.14).add(0.92))
    const paper = golden.add(door).min(1)
    // Doors that rush past at arm's length would flash in the corners of the eye, so they
    // calm down while they come closer.
    const calm = smoothstep(1.6, 10, length(positionWorld.sub(cameraPosition))).mul(0.88).add(0.12)
    const shine = paper.mul(0.95).add(bars.mul(0.4)).mul(power.mul(0.5)).mul(air.rooms).mul(soft).mul(calm).toVar()
    const material = lit(c.mul(mix(float(1.06), float(0.7), paper)), {
      depth: 0.03,
      glow: mix(float(1), calm, paper.mul(0.9)),
      add: () => vec3(1, 0.62, 0.27).mul(shine).mul(mix(vec3(1), c.mul(1.4), 0.5)),
    })
    material.mrtNode = mrt({ mask: vec4(shine.mul(0.24), 0, 0, 1) })
    return material
  })()
  const stalls = (() => {
    const c = texture(stall, uv()).rgb.toVar()
    const luma = dot(c, vec3(0.3, 0.55, 0.15))
    const material = lit(c.mul(1.1), { glow: 0.5, add: () => c.mul(smoothstep(0.02, 0.3, luma).mul(0.62).add(0.1)).mul(vec3(1.05, 0.86, 0.64)).mul(air.rooms) })
    material.mrtNode = mrt({ mask: vec4(smoothstep(0.5, 0.95, luma).mul(0.4).mul(air.rooms), 0, 0, 1) })
    return material
  })()

  // Paper lanterns: ribbed paper by day, a warm body of light in the evening. The
  // light sits in the middle of the paper.
  const lantern = (() => {
    const at = uv()
    const tint = painted
    const ribs = sin(at.y.mul(75)).mul(0.07).add(0.95)
    const heart = pow(sin(at.y.clamp(0.02, 0.98).mul(3.1416)), 0.7).mul(0.75).add(0.4)
    const facing = pow(abs(dot(eye, normalWorld)), 0.6).mul(0.45).add(0.6)
    const flicker = sin(air.clock.mul(3.1).add(positionWorld.x.mul(3)).add(positionWorld.z.mul(5))).mul(0.04).add(0.98)
    const material = new T.MeshBasicNodeMaterial({ side: T.DoubleSide })
    const day = tint.mul(air.tint).mul(0.62).mul(ribs)
    const shine = tint.mul(vec3(1.5, 1.12, 0.66)).mul(heart).mul(facing).mul(ribs).mul(flicker)
    const on = air.lamps.max(air.candles)
    // Right beside the rider they shine less, for the same reason as the doors.
    const calm = smoothstep(1.2, 6, length(positionWorld.sub(cameraPosition))).mul(0.5).add(0.5)
    material.colorNode = vec4(mix(day, shine.mul(calm.mul(0.5).add(0.5)), on), 1)
    material.mrtNode = mrt({ mask: vec4(on.mul(0.62).mul(calm), 0, 0, 1) })
    return material
  })()
  // The name of the city in the opening picture, and the numbers at the start: lanterns.
  // Oiled paper glows on hoops of bamboo, in frames of black lacquer. A letter is as thick
  // as a fifth of its height. The frame begins half way down the bevel.
  const letters = (() => {
    const at = positionLocal
    const back = float(0.1).sub(abs(at.z))
    const paper = smoothstep(0.0125, 0.011, back).toVar()
    const hoop = at.y.div(0.072)
    const blur = fwidth(hoop).mul(1.4).min(0.45)
    const rib = smoothstep(float(0.88).sub(blur), float(0.88).add(blur), abs(fract(hoop).sub(0.5)).mul(2))
    const fibre = texture(grain, at.xy.mul(0.9)).r
    // The flame stands in the middle, so the ends of the strokes are darker and redder.
    const heart = smoothstep(0.95, 0.12, length(at.xy.sub(vec2(0, 0.6))))
      .add(fibre.sub(0.5).mul(0.6))
      .clamp(0, 1)
    const warm = mix(vec3(0.92, 0.38, 0.09), vec3(1.12, 0.75, 0.35), heart)
      .mul(rib.mul(-0.34).add(1))
      .mul(mix(float(1), float(0.6), smoothstep(0, 0.011, back)))
      .mul(sin(air.clock.mul(2.3)).mul(0.02).add(0.98))
    const material = lit(mix(vec3(0.03, 0.018, 0.012), vec3(0.16, 0.13, 0.1), paper), {
      vertex: false,
      add: () => warm.mul(paper).add(gloss(normalWorld, 10, 0.5, 0.1).mul(paper.oneMinus())),
    })
    material.mrtNode = mrt({ mask: vec4(paper.mul(0.24), 0, 0, 1) })
    return Object.assign(material, { name: 'letters' })
  })()
  // Panes of coloured glass, lit by the sky outside and by the lamps below.
  const glass = (() => {
    const material = new T.MeshBasicNodeMaterial({ side: T.DoubleSide })
    const tint = painted
    const old = patchAt(2.1).r
    material.colorNode = vec4(tint.mul(old.mul(0.5).add(0.72)).mul(1.16), 1)
    material.mrtNode = mrt({ mask: vec4(0.16, 0, 0, 1) })
    return material
  })()

  // Cloth in the wind, and the light shines through it.
  const waving = (map, sway, extra = 0) => {
    const material = lit(map ? texture(map, uv()).rgb : vec3(1), {
      add: (own) => {
        const through = pow(max(dot(eye, air.sun), 0), 2).mul(air.shine)
        return own.mul(air.gold.mul(through.mul(0.9)).add(air.tint.mul(0.12))).add(own.mul(air.lamps).mul(extra))
      },
    })
    const local = positionLocal
    const gust = sin(air.clock.mul(1.9).add(local.x.mul(1.7)).add(local.z.mul(1.3)))
      .mul(0.65)
      .add(sin(air.clock.mul(4.3).add(local.x.mul(4.1)).add(local.z)).mul(0.25))
    material.positionNode = local.add(vec3(gust.mul(sway), 0, gust.mul(sway * 0.8)))
    return material
  }

  // Painted leaves and people carry their own shading. The normal of a bough points
  // out of its crown: the side towards the sun is golden, and leaves between the
  // rider and the sun light up. Leaves lie many layers deep and are full of holes, so all
  // of their light and of the haze is worked out at the corners of the cards.
  const cutout = (map, { sway = 0, sheer = 0, crown = false, soft = 1, alpha = 0.5 } = {}) => {
    const material = new T.MeshBasicNodeMaterial({
      map,
      side: T.DoubleSide,
      alphaTest: alpha,
      alphaToCoverage: true,
      fog: false,
    })
    const local = positionLocal
    if (sway) {
      const gust = sin(air.clock.mul(1.7).add(local.x.mul(0.35)).add(local.z.mul(0.27)))
        .mul(0.7)
        .add(sin(air.clock.mul(3.9).add(local.x.mul(1.1)).add(local.y.mul(0.8))).mul(0.3))
      material.positionNode = local.add(vec3(gust.mul(sway), gust.mul(sway * 0.35), gust.mul(sway * 0.6)))
    }
    const n = normalLocal
    // A card seen from its edge would be a streak. Close by it goes sooner.
    const close = smoothstep(26, 5, length(positionWorld.sub(cameraPosition)))
    const broad = crown ? smoothstep(close.mul(0.13).add(0.08), close.mul(0.22).add(0.26), abs(dot(eye, n))) : float(1)
    const through = pow(max(dot(eye, air.sun), 0), 3).mul(sheer)
    const facing = crown ? max(dot(n, air.sun), 0).mul(0.75) : float(0.12)
    const light = air.tint
      .mul(soft)
      .add(air.gold.mul(air.shine).mul(through.add(facing)))
      .add(lampsOn(positionWorld, float(0)).mul(0.9))
    const way = throughAir(positionWorld)
    const own = inside(vec4(attribute('color', 'vec3').mul(light).mul(way.w), broad)),
      haze = inside(way.xyz)
    const image = texture(map, uv())
    material.colorNode = vec4(image.rgb.mul(own.rgb).add(haze), outline(map, image.a).mul(own.a))
    return material
  }

  // Falling water: threads that run down, glassy where they break over the edge, white
  // further down and torn at the sides. Texture coordinates are metres. The colours say how
  // bright it is, how far it has fallen, and 0 at the sides.
  const falls = (() => {
    const at = uv()
    const own = painted
    const run = (wide, long, speed) => texture(grain, vec2(at.x.mul(wide), at.y.mul(long).sub(air.clock.mul(long * speed)))).r
    const threads = run(0.62, 0.055, 3.3).mul(0.56).add(run(0.21, 0.036, 2.6).mul(0.44))
    const hole = mix(float(0.62), float(0.37), own.b.clamp(0, 1))
    const white = smoothstep(0.36, 0.66, threads).mul(own.g.mul(0.62).add(0.38))
    const material = new T.MeshBasicNodeMaterial({ side: T.DoubleSide, alphaTest: 0.3, alphaToCoverage: true })
    material.colorNode = vec4(mix(vec3(0.13, 0.17, 0.16), vec3(0.94, 0.97, 0.98), white).mul(own.r).mul(air.tint.mul(0.86).add(0.04)), smoothstep(hole.sub(0.03), hole.add(0.06), threads))
    return material
  })()

  const leafage = cutout(await boughs(maple, cedar, bamboo, pause), { sway: 0.05, sheer: 1.15, crown: true, alpha: 0.4 })
  // Whoever looks down on water from high up sees its ground. From the hall the puddles in
  // the yard would mirror whatever lies along the edge of the picture.
  const puddle = puddleMaterial()
  const lofty = smoothstep(3, 9, cameraPosition.y.sub(positionWorld.y)).mul(air.deep)
  puddle.mrtNode = mrt({ mask: puddle.mrtNode.get('mask').mul(vec4(1, 1, 1, lofty.mul(-0.8).add(1))) })
  const mats = {
    falls,
    earth,
    paving,
    stone,
    wall,
    timber,
    boards: boardwalk,
    lacquer,
    roof,
    bark: trunk,
    cane,
    solid: plain,
    plaster,
    front,
    stalls,
    lantern,
    glass,
    cloth: waving(null, 0.02),
    print: waving(await done(boards()), 0.018, 0.25),
    glow: glows(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })),
    boughs: leafage,
    // The same leaves where the sun shall shine through them.
    leaves: leafage,
    trees: cutout(await trees(maple, cedar, pause), { sheer: 0.75, soft: 0.9, alpha: 0.4 }),
    people: cutout(crowd, { soft: 1.02 }),
    water: waterMaterial(skyAt, grain, { flow: [0.12, 1.1], scale: 0.16, rough: 2, deep: 0x10140e, mask: 0.5, white: true }),
    puddle: Object.assign(puddle, { forceSinglePass: true }),
  }
  for (const [name, material] of Object.entries(mats)) material.name = name
  // Whoever clears the place away looks for textures on the materials and in their nodes.
  // Those that are only read inside a function would stay behind, so the ground holds them.
  Object.assign(mats.earth, { _lamps: lampLight.value, _dirt: dirt, _moss: moss, _boulders: boulders, _slabs: slabs, _grain: grain })
  return { mats, letters, lampsOn, tileMap, treeMap: mats.trees.map }
}
