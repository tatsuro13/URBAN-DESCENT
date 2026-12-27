import * as T from 'three/webgpu'
import { abs, attribute, cos, float, fract, length, max, mix, mrt, positionLocal, select, sin, smoothstep, uniform, uv, vec3, vec4 } from 'three/tsl'
import { hue, Kit } from './kit.js'
import { air } from './newyork-air.js'
import { car } from './newyork-cars.js'
import { edge, route, site, street } from './newyork-plan.js'
import { crossing } from './newyork-rail.js'
import { loft } from './newyork-rooftop.js'
import { rnd } from './utils.js'

// Pigeons that sit around their loft and on the parapet until the rider comes.
// Then they all go up at once, cross over the lane and circle away over the city.
const count = 34
const startle = 536
export function pigeons(stage) {
  const kit = new Kit()
  const { y } = route(loft.s)
  for (let i = 0; i < count; i++) {
    const r = (n) => rnd(i, n, 88)
    // Most of them on the loft, a few further down the edge of the roof.
    const s = loft.s + (r(1) - 0.5) * (i < 22 ? 3.4 : 26)
    const seat = i < 22 ? 2.5 + 0.2 * r(2) : 1.02
    const [x, , z] = edge(s, loft.k, i < 22 ? 1.6 + r(3) * 2 : 0.2)
    const place = [x, y + seat, z]
    const turn = r(4) * 6.3
    const size = 0.9 + 0.3 * r(5)
    // Body, tail and two wings. uv.x tells the wing (-1, 0, 1), uv.y how far out.
    const put = (points, wing) => {
      const o = kit.pos.length / 3
      for (const [f, u, w] of points) kit.vertex(place, [f * size, u * size, w * size], [turn, r(6), i / count], wing, Math.abs(w) / 0.34)
      for (let j = 1; j + 1 < points.length; j++) kit.index.push(o, o + j, o + j + 1)
    }
    put([[0.17, 0.02, 0], [0.02, 0.06, 0.055], [-0.2, 0.01, 0], [0.02, 0.06, -0.055]], 0)
    put([[0.17, 0.02, 0], [0.02, -0.05, 0.05], [-0.2, 0.01, 0]], 0)
    put([[0.17, 0.02, 0], [0.02, -0.05, -0.05], [-0.2, 0.01, 0]], 0)
    for (const k of [-1, 1]) put([[0.08, 0.05, k * 0.04], [0.05, 0.05, k * 0.2], [-0.08, 0.05, k * 0.34], [-0.07, 0.04, k * 0.05]], k)
  }
  const flight = uniform(-1)
  const local = attribute('normal', 'vec3')
  const dice = attribute('color', 'vec3')
  const wing = uv().x
  const material = new T.NodeMaterial()
  material.side = T.DoubleSide
  // Each bird needs a moment to notice.
  const t = max(flight.sub(dice.y.mul(0.45)), 0)
  const up = smoothstep(0, 0.35, t)
  const bank = dice.x.mul(0.12).add(dice.y.mul(0.5))
  // Over the lane to the right and ahead, climbing, then round in a wide circle.
  const round = t.mul(0.55).add(dice.y.mul(0.8))
  const way = vec3(
    t.mul(mix(3, 5.6, dice.z)).add(sin(round).mul(t).mul(1.6)),
    t.mul(mix(1.7, 3, fract(dice.y.mul(7)))).add(t.mul(t).mul(0.16)),
    t.mul(mix(-7.5, -3.5, fract(dice.y.mul(3)))).add(cos(round).mul(t).mul(1.3)),
  )
  const beat = sin(air.clock.mul(mix(27, 36, dice.y)).add(dice.z.mul(40)))
  const folded = select(abs(wing).greaterThan(0.5), mix(vec3(local.x, local.y.sub(0.02), local.z.mul(0.24)), vec3(local.x, local.y.add(uv().y.mul(beat).mul(0.24)), local.z.mul(abs(beat).mul(-0.25).add(1))), up), local)
  // They turn into the direction of their flight.
  const heading = mix(dice.x, float(0.95).add(bank), up)
  const c = cos(heading),
    q = sin(heading)
  const turned = vec3(folded.x.mul(q).add(folded.z.mul(c)), folded.y, folded.x.mul(c).negate().add(folded.z.mul(q)))
  material.positionNode = positionLocal.add(way).add(turned)
  const paint = mix(vec3(0.34, 0.36, 0.42), vec3(0.75, 0.73, 0.7), smoothstep(0.55, 0.9, fract(dice.y.mul(5))))
  const lit = mix(air.below, air.above, 0.6).mul(1.4).add(vec3(1, 0.72, 0.42).mul(mix(0.5, 0.09, smoothstep(0.2, 1.6, t))))
  material.colorNode = vec4(paint.mul(lit).mul(mix(1, 0.7, uv().y)), 1)
  material.mrtNode = mrt({ mask: vec4(0, 0, 0, 1) })
  const mesh = new T.Mesh(kit.geometry(), material)
  mesh.frustumCulled = false
  mesh.visible = false
  stage.add(mesh)
  let since = null
  return {
    // A speck of the same material for the first frame.
    extras() {
      const speck = new Kit()
      speck.face([0, -9e3, 0], [0, -9e3, 0], [0, -9e3, 0], [0, -9e3, 0], [0, 0, 0])
      return [new T.Mesh(speck.geometry(), material)]
    },
    update(distance, clock) {
      mesh.visible = distance > startle - 170 && distance < startle + 130
      if (distance < startle) since = null
      else if (since === null) since = clock
      flight.value = since === null ? -1 : clock - since
    },
  }
}

// A patrol car that waits in the street below the missing span. Its lamps swing
// slowly from red to blue, a little more than once a second.
export function patrol(stage, mats) {
  const kits = { gloss: new Kit(), solid: new Kit(), glow: new Kit() }
  car(kits, site([0, 0, 0], 0), 0xe6e8ea, 3, { fine: true, lights: 2 })
  kits.solid.block([0, 1.5, 0.3], [1.1, 0.06, 0.24], 0, hue(0x1a1c1f))
  const lamps = new Kit()
  // uv.x: -1 the red lamp, 1 the blue one. uv.y: 0 the lamp, 1 the light it throws.
  for (const k of [-1, 1]) {
    const first = lamps.uv.length
    lamps.block([k * 0.3, 1.56, 0.3], [0.42, 0.16, 0.2], 0, [1, 1, 1])
    for (let i = first; i < lamps.uv.length; i += 2) [lamps.uv[i], lamps.uv[i + 1]] = [k, 0]
  }
  const blink = new T.NodeMaterial()
  const swing = sin(air.clock.mul(7.2)).mul(0.5).add(0.5)
  const red = vec3(1, 0.05, 0.03),
    blue = vec3(0.1, 0.3, 1)
  const side = uv().x
  const power = mix(swing, swing.oneMinus(), smoothstep(-0.1, 0.1, side)).pow(2)
  blink.colorNode = vec4(mix(red, blue, smoothstep(-0.1, 0.1, side)).mul(power.mul(1.3).add(0.05)), 1)
  blink.mrtNode = mrt({ mask: vec4(power, 0, 0, 1) })
  // What the lamps throw on the road and the walls around.
  const wash = new T.NodeMaterial()
  const off = length(uv().sub(0.5)).mul(2)
  wash.colorNode = vec4(mix(blue, red, swing.pow(2)).mul(smoothstep(1, 0, off).pow(2)).mul(0.5), 0)
  Object.assign(wash, { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, fog: false })
  wash.mrtNode = mrt({ mask: vec4(0, 0, 0, 0) })
  const pool = new Kit()
  pool.face([-11, 0.08, 11], [11, 0.08, 11], [11, 0.08, -11], [-11, 0.08, -11], [1, 1, 1], 0, 0, 1, 1)
  pool.face([7.36, 0, -9], [7.36, 0, 8], [7.36, 13, 8], [7.36, 13, -9], [1, 1, 1], 0, -0.1, 1, 1)
  const group = new T.Group()
  for (const [kit, material] of [...Object.entries(kits).map(([name, kit]) => [kit, mats[name]]), [lamps, blink], [pool, wash]]) {
    const mesh = new T.Mesh(kit.geometry(), material)
    mesh.frustumCulled = false
    group.add(mesh)
  }
  const [x, , z] = edge(crossing, 1, 0),
    [u, , w] = edge(crossing, 1, 1)
  const { a } = route(crossing)
  const turn = a - Math.PI / 2
  group.rotation.y = -turn
  group.visible = false
  stage.add(group)
  return {
    extras() {
      const speck = (material) => {
        const kit = new Kit()
        kit.face([0, -9e3, 0], [0, -9e3, 0], [0, -9e3, 0], [0, -9e3, 0], [0, 0, 0])
        return new T.Mesh(kit.geometry(), material)
      }
      return [speck(blink), speck(wash)]
    },
    update(distance) {
      group.visible = distance > 1770 && distance < 1880
      if (!group.visible) return
      // It rolls up to the corner while the rider comes near.
      const n = 13 + 16 * Math.max(0, 1 - (distance - 1770) / 76)
      group.position.set(x + (u - x) * n, 0, z + (w - z) * n)
      group.position.y = street(group.position.z)
    },
  }
}
