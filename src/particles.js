import * as T from 'three/webgpu'
import {
  Fn,
  If,
  abs,
  cameraPosition,
  cross,
  dot,
  exp,
  float,
  fract,
  hash,
  instanceIndex,
  instancedArray,
  length,
  max,
  mix,
  mrt,
  normalize,
  positionGeometry,
  pow,
  select,
  smoothstep,
  step,
  uint,
  uniform,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { halfBar, frontWheel } from './course.js'
import { Spray, WATER, SPARK, DUST, CRUMB } from './spray.js'
import { clamp } from './utils.js'

// Launch ranges per kind: speed along the lane as a share of the bike's, then
// lift and sideways speed in m/s, life in seconds and size in metres.
const launch = [
  { ahead: [1, 1.3], rise: [1.2, 6], out: [0.9, 4.4], life: [0.28, 0.65], size: [0.0025, 0.0075] },
  { ahead: [0.55, 1], rise: [-0.6, 2.6], out: [0.2, 2.2], life: [0.18, 0.5], size: [0.003, 0.006] },
  // Dust rolls forward from the tyre. Behind the bars nobody would see it.
  { ahead: [1, 1.24], rise: [0.3, 1.9], out: [1, 4], life: [0.35, 0.9], size: [0.1, 0.32] },
  { ahead: [0.72, 1.04], rise: [0.4, 2.6], out: [0.3, 1.9], life: [0.25, 0.6], size: [0.005, 0.015] },
]

// Three tints of crumbs for every treat: pastry; dough, icing and sprinkles; rice
// dough in its three colours.
const crumbs = {
  nata: [[0.98, 0.7, 0.3], [0.98, 0.7, 0.3], [0.98, 0.7, 0.3]],
  donut: [[0.93, 0.6, 0.25], [1, 0.32, 0.58], [1, 0.74, 0.86]],
  dango: [[0.92, 0.38, 0.5], [0.96, 0.92, 0.84], [0.42, 0.56, 0.15]],
}

// Water, sparks, dust and crumbs live in one pool that the GPU moves. WebGL 2 runs the
// same kernel through transform feedback, with a quarter of the particles.
export function particles(renderer, scene) {
  const native = renderer.backend.isWebGPUBackend
  const size = native ? 6144 : 1536
  const spray = new Spray(size)

  const spot = instancedArray(size, 'vec4') // position, age
  const speed = instancedArray(size, 'vec4') // velocity, life
  const trait = instancedArray(size, 'vec4') // kind, size, seed, body

  const span = uniform(0)
  const stride = uniform(0)
  const seed = uniform(0, 'uint')
  const along = uniform(new T.Vector3())
  const across = uniform(new T.Vector3())
  const ground = uniform(new T.Vector3())
  const normal = uniform(new T.Vector3(0, 1, 0))
  // Metres from the tyre to where dust has to stop, to the left and to the right.
  const walls = uniform(new T.Vector2(1, 1))
  const slots = launch.map((range) => ({
    range,
    start: uniform(0, 'uint'),
    count: uniform(0, 'uint'),
    origin: uniform(new T.Vector3()),
    pace: uniform(0),
    power: uniform(1),
    side: uniform(0),
    // How thick a grain of dust is.
    body: uniform(1),
  }))

  const move = Fn(() => {
    // Work on copies and store them once: transform feedback writes every
    // output of every particle.
    const p = spot.element(instanceIndex).toVar()
    const v = speed.element(instanceIndex).toVar()
    const k = trait.element(instanceIndex).toVar()
    const dice = (n) => hash(instanceIndex.add(seed).add(uint(n * 7919)))
    const pick = ([a, b], n) => mix(float(a), float(b), dice(n))
    const fresh = float(0).toVar()

    slots.forEach(({ range, start, count, origin, pace, power, side, body }, kind) => {
      If(instanceIndex.add(uint(size)).sub(start).mod(uint(size)).lessThan(count), () => {
        const hand = select(side.equal(0), select(dice(1).lessThan(0.5), float(-1), float(1)), side)
        const flow = along
          .mul(pick(range.ahead, 2).mul(pace))
          .add(vec3(0, 1, 0).mul(pick(range.rise, 3).mul(power)))
          .add(across.mul(hand.mul(pick(range.out, 4)).mul(power)))
        // Spread births over the distance covered since the last frame.
        const birth = dice(5)
        const from = origin
          .sub(along.mul(stride.mul(birth)))
          .add(across.mul(dice(6).sub(0.5).mul(0.12)))
          .add(flow.mul(span.mul(birth)))
        p.assign(vec4(from, 0))
        v.assign(vec4(flow, pick(range.life, 7)))
        k.assign(vec4(kind, pick(range.size, 8).mul(body.mul(0.08).add(0.92)), dice(9), body))
        fresh.assign(1)
      })
    })

    If(fresh.equal(0).and(p.w.lessThan(v.w)), () => {
      const water = k.x.lessThan(0.5)
      const dust = k.x.equal(DUST)
      const drag = select(water, float(0.5), select(dust, float(1.3), float(1)))
      const fall = select(dust, float(-0.3), float(9.81))
      const flow = v.xyz.mul(exp(drag.mul(span).negate())).sub(vec3(0, 1, 0).mul(fall.mul(span))).toVar()
      const next = p.xyz.add(flow.mul(span)).toVar()
      const age = p.w.add(span).toVar()
      const height = dot(next.sub(ground), normal)
      If(height.lessThan(0.006).and(dust.not()), () => {
        // Drops end on the paving. Sparks skip off it.
        next.addAssign(normal.mul(height.negate().add(0.008)))
        flow.subAssign(normal.mul(dot(flow, normal).mul(1.42)))
        age.assign(select(water, v.w, age.add(0.05)))
      })
      // Dust does not go through a wall but up along it.
      const aside = dot(next.sub(ground), across)
      const past = aside.sub(aside.clamp(walls.x.negate(), walls.y))
      If(dust.and(past.notEqual(0)), () => {
        const speed = dot(flow, across)
        next.subAssign(across.mul(past))
        flow.assign(flow.sub(across.mul(speed)).add(vec3(0, 0.35, 0).mul(abs(speed))))
      })
      p.assign(vec4(next, age))
      v.assign(vec4(flow, v.w))
    })

    spot.element(instanceIndex).assign(p)
    speed.element(instanceIndex).assign(v)
    trait.element(instanceIndex).assign(k)
  })().compute(size)

  // One premultiplied draw covers all three looks: water and dust hide what is
  // behind them, sparks carry no alpha and add their light.
  const glass = (material) =>
    Object.assign(material, {
      transparent: true,
      depthWrite: false,
      fog: false,
      side: T.DoubleSide,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
    })
  const drift = uniform(new T.Vector3()) // the camera's own velocity
  const shutter = uniform(0)
  const air = uniform(new T.Color())
  const sunny = uniform(0)
  const bits = crumbs.nata.map(() => uniform(new T.Color()))

  // A quad that faces the camera and stretches along its motion in the frame.
  const streak = (centre, flow, width, exposure) => {
    const path = flow.mul(exposure)
    const reach = length(path)
    const axis = normalize(path.add(vec3(0.00001, 0.0001, 0)))
    const wide = normalize(cross(axis, cameraPosition.sub(centre)).add(vec3(0.00001, 0, 0)))
    const q = positionGeometry.xy
    return {
      position: centre.add(axis.mul(q.y.mul(width.add(reach)))).add(wide.mul(q.x.mul(width))),
      slim: varying(width.div(max(width.add(reach), 0.0001))),
    }
  }
  // Distance from the centre line of the streak, 1 at its outline.
  const capsule = (slim) => {
    const q = abs(uv().sub(0.5).mul(2))
    return length(vec2(q.x, max(0, q.y.sub(slim.oneMinus())).div(slim)))
  }

  const plane = new T.PlaneGeometry()
  const drops = glass(new T.MeshBasicNodeMaterial())
  {
    const p = spot.toAttribute(),
      v = speed.toAttribute(),
      k = trait.toAttribute()
    const age = p.w.div(max(v.w, 0.001))
    const live = select(p.w.lessThan(v.w), float(1), float(0))
    const isWater = k.x.lessThan(0.5)
    const isDust = k.x.equal(DUST)
    const haze = step(0.66, k.z)
    const width = select(
      isWater,
      k.y.mul(mix(1, 34, haze)),
      select(isDust, k.y.mul(age.mul(1.6).add(1)), k.y),
    ).mul(live)
    // Only sparks draw long lines. A crumb stretched like one would look like a straw.
    const exposure = select(isWater, shutter.mul(0.6), select(isDust, float(0), shutter.mul(select(k.x.equal(CRUMB), 0.7, 2.4))))
    const { position, slim } = streak(p.xyz, v.xyz.sub(drift), width, exposure)
    drops.positionNode = position

    const kind = varying(k.x),
      old = varying(age),
      chance = varying(k.z),
      body = varying(k.w)
    const near = varying(smoothstep(0.2, 0.9, length(cameraPosition.sub(p.xyz))))
    const d = capsule(slim)
    const soft = smoothstep(0, 1, d).oneMinus()
    const sharp = smoothstep(0.2, 1, d).oneMinus()
    const fade = old.oneMinus().max(0)
    const spark = pow(soft, 1.5).mul(pow(fade, 0.6))
    const q = uv().sub(0.5).mul(2)
    const lit = smoothstep(0.08, 0.62, length(q.sub(vec2(-0.24, 0.3)))).oneMinus()
    const veil = step(0.66, chance)

    const wet = kind.lessThan(0.5),
      flaky = kind.greaterThan(2.5),
      dusty = kind.greaterThan(1.5).and(flaky.not())
    const cover = select(
      wet,
      mix(sharp.mul(0.8), soft.mul(soft).mul(0.13), veil).mul(smoothstep(0.1, 0.9, fade)),
      select(dusty, pow(soft, 1.4).mul(pow(fade, 1.3)).mul(0.13).mul(body), select(flaky, sharp.mul(0.95).mul(smoothstep(0, 0.4, fade)), float(0))),
    ).mul(near)
    // Thick dust is sandy and no grain like the other. It is dark, because it has no light of its
    // own: in the shade of a house anything brighter shines.
    const thick = body.sub(1).mul(1.5)
    const sand = mix(vec3(air), vec3(1, 0.87, 0.7), 0.3).mul(vec3(0.31, 0.265, 0.206)).mul(chance.mul(0.5).add(0.72))
    // Crumbs keep some of the light that treats carry, or the night would swallow them.
    const crumb = select(chance.lessThan(0.34), bits[0], select(chance.lessThan(0.67), bits[1], bits[2]))
    const tint = select(
      wet,
      vec3(air).mul(lit.mul(veil.oneMinus()).mul(0.5).add(0.8)),
      select(flaky, mix(vec3(air), vec3(1), 0.3).mul(crumb), mix(vec3(air).mul(vec3(0.64, 0.56, 0.47)), sand, thick)),
    )
    const ember = mix(vec3(1, 0.6, 0.2), vec3(1, 0.22, 0.03), old).mul(spark).mul(2.4).mul(near)
    const sparkle = lit.mul(step(0.9, fract(chance.mul(37)))).mul(sharp).mul(sunny).mul(veil.oneMinus())
    const burning = wet.or(dusty).or(flaky).not()
    drops.colorNode = select(burning, ember, tint.mul(cover))
    drops.opacityNode = cover
    const glow = select(burning, spark.mul(near), select(wet, sparkle.mul(near), float(0)))
    // Clear drops and sparks bring their own streak, so the travel blur skips
    // them. The soft veil and the dust may smear with the wall behind.
    const crisp = select(burning, spark.mul(near), select(wet.and(veil.lessThan(0.5)).or(flaky), cover, float(0)))
    drops.mrtNode = mrt({ mask: vec4(glow, 0, crisp, cover) })
  }
  const cloud = new T.Mesh(plane, drops)
  cloud.count = size
  cloud.frustumCulled = false
  cloud.renderOrder = 6
  scene.add(cloud)

  // Specks hanging in the air need no simulation: a box of fixed points wraps
  // around the camera, so passing through it reads as speed.
  const motes = glass(new T.MeshBasicNodeMaterial())
  const centre = uniform(new T.Vector3())
  const breeze = uniform(new T.Vector3())
  const density = uniform(0)
  {
    const box = vec3(10, 4, 12)
    const dice = (n) => hash(instanceIndex.add(uint(n * 7919)))
    const home = vec3(dice(1), dice(2), dice(3)).mul(box).add(breeze.mul(dice(4).add(0.5)))
    const p = home.sub(centre).div(box).fract().sub(0.5).mul(box).add(centre)
    const away = length(cameraPosition.sub(p))
    const fine = mix(float(0.006), float(0.014), dice(5))
    // Never thinner than a pixel. Dim the far ones instead of letting them flicker.
    const width = max(fine, away.mul(0.0019))
    const { position, slim } = streak(p, drift.negate(), width, shutter)
    motes.positionNode = position
    const edge = length(p.sub(centre).div(box).mul(2))
    const bright = varying(
      smoothstep(0.25, 1, away)
        .mul(smoothstep(0.5, 1, edge).oneMinus())
        .mul(fine.div(width))
        .mul(dice(6).mul(0.7).add(0.3)),
    )
    const cover = smoothstep(0.1, 1, capsule(slim)).oneMinus().mul(bright).mul(density)
    motes.colorNode = vec3(air).mul(cover)
    motes.opacityNode = cover.mul(0.6)
    motes.mrtNode = mrt({ mask: vec4(0, 0, 0, cover.mul(0.6)) })
  }
  const dustyAir = new T.Mesh(plane, motes)
  dustyAir.count = native ? 900 : 260
  dustyAir.frustumCulled = false
  dustyAir.renderOrder = 7
  scene.add(dustyAir)

  const before = new T.Vector3()
  const ahead = new T.Vector3()
  const day = new T.Color(0xf3f7fb),
    evening = new T.Color(0xffdfc6),
    dark = new T.Color(0x56627c),
    cellar = new T.Color(0x625a50)
  // Run and draw the pool once while the course loads. Compiling it at the
  // first splash would drop frames.
  let quiet = 0
  let frames = 0
  let place = null

  let eaten = 0
  function event(name, r, index) {
    if (name === 'splash') spray.hit(WATER, clamp(r.v / 18, 0.35, 1.3))
    if (name === 'land') spray.hit(DUST, r.bounce)
    if (name === 'bump') spray.hit(SPARK, r.kick)
    if (name === 'nata') {
      spray.hit(CRUMB, 1)
      eaten = index
    }
    if (name === 'fall') {
      spray.hit(DUST, 0.8)
      if (r.clearance < 0.01) spray.hit(SPARK, 1.4)
    }
  }

  function update(dt, race, camera, light, options, fresh) {
    const r = race.player
    const { point, route } = race.course
    const calm = options.quality === 'low' || options.lean
    const elapsed = Math.min(dt, 0.05)
    const { night = 0 } = light
    air.value.copy(day).lerp(evening, light.dusk).lerp(dark, night).lerp(cellar, light.tunnel)
    air.value.multiplyScalar(1 - 0.3 * light.shade * (1 - light.tunnel))
    sunny.value = (1 - light.tunnel) * (0.25 + 0.6 * light.dusk) * (1 - 0.7 * night)
    // Streaks shorten with camera motion off, but a spark must not shrink to a dot.
    shutter.value = options.shake ? 1 / 120 : 1 / 400
    // Specks show how fast one is. Standing still they would be dirt on the glass.
    const flow = Math.min(1, r.v / 8),
      specks = options.shake && !calm
    dustyAir.visible = specks && flow > 0
    density.value = (0.2 + 0.06 * light.dusk + 0.9 * light.tunnel + 0.8 * light.shade) * flow
    camera.getWorldDirection(ahead)
    centre.value.copy(camera.position).addScaledVector(ahead, 5)

    if (elapsed > 0) {
      drift.value.copy(camera.position).sub(before).divideScalar(elapsed)
      if (drift.value.length() > 60) drift.value.set(0, 0, 0)
      breeze.value.add(ahead.set(0.32, -0.05, 0.21).multiplyScalar(elapsed))
    }
    before.copy(camera.position)
    // Another place or quality gives the pool another shader. It is built with the first
    // picture.
    if (race.course !== place || fresh) {
      place = race.course
      quiet = 0
      cloud.visible = true
      dustyAir.visible = specks
    }
    if (!elapsed && frames) return

    spray.amount = (native ? 1 : 0.3) * (calm ? 0.4 : 1)
    const bursts = spray.step(elapsed, r, !race.failure)
    quiet = bursts.some((b) => b.count) ? 0 : quiet + elapsed
    // Nothing outlives 1.2 s. After that the pool costs neither GPU pass.
    cloud.visible = quiet < 1.2
    if (!cloud.visible) return

    const { a } = route(r.s)
    const foot = point(r.s + frontWheel, r.x, 0.04)
    const next = point(r.s + frontWheel + 0.8, r.x)
    for (const [i, tint] of crumbs[race.course.treat.id].entries()) bits[i].value.setRGB(...tint)
    // Another course may have fewer of them.
    const taken = race.course.natas[eaten] ?? race.course.natas[0]
    const bite = point(taken.s, taken.x)
    bite[1] = taken.y
    along.value.fromArray(next).sub(ahead.fromArray(foot)).normalize()
    across.value.set(Math.cos(a), 0, Math.sin(a))
    normal.value.crossVectors(across.value, along.value)
    ground.value.fromArray(foot)
    span.value = elapsed
    stride.value = race.failure ? 0 : r.v * elapsed
    seed.value = ++frames * 40503
    // At a wall it is the hand on that side, after a hit the one that was hit.
    const side = (r.clearance < 0.01 && r.wallSide) || r.strikeSide || r.wallSide || 1
    // Dust comes from under a landing or out of the stairs to both sides, but a tyre that slides
    // wide in a bend throws it thick and to the outside.
    const slide = clamp(2 * r.wide - 0.5, 0, 1),
      out = -Math.sign(race.course.curve(r.s)) * slide
    const puff = point(r.s + frontWheel + 0.5, r.x + 0.2 * out, 0.05)
    const { w } = route(r.s)
    walls.value.set(Math.max(0.1, w + r.x - 0.25), Math.max(0.1, w - r.x - 0.25))
    const grip = point(r.s + 0.5, r.x + side * halfBar, 0.98 + (r.y - route(r.s).y))
    for (const [kind, { start, count, origin, pace, power, side: lean, body }] of slots.entries()) {
      start.value = bursts[kind].start
      count.value = bursts[kind].count
      origin.value.fromArray([foot, grip, puff, bite][kind])
      pace.value = r.v
      power.value = kind === SPARK ? 1 : (0.55 + 0.45 * Math.min(r.v / 16, 1.4)) * (kind === DUST ? 1 + 0.4 * slide : 1)
      lean.value = kind === SPARK ? -side : kind === DUST ? Math.sign(out) : 0
      body.value = kind === DUST ? 1 + 0.6 * slide : 1
    }
    renderer.compute(move)
  }
  return { event, update }
}
