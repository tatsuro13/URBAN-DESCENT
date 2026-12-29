import * as T from 'three/webgpu'
import { natas } from './natas.js'
import { cockpit } from './cockpit.js'
import { makeRush } from './rush.js'
import { particles } from './particles.js'
import { pose } from './ride.js'
import { title } from './title.js'
import { clamp, pacer, smooth } from './utils.js'

// Exposure for the travel blur, a little shorter than one 60 Hz frame.
const shutter = 1 / 240

// Scenery by course id. It is loaded and built when somebody rides there.
const builders = {
  porto: async (...on) => (await import('./oldtown.js')).oldtown(...on),
  douro: async (...on) => (await import('./valley.js')).valley(...on),
  newyork: async (...on) => (await import('./newyork.js')).newyork(...on),
  kyoto: async (...on) => (await import('./kyoto.js')).kyoto(...on),
}
// Gives back what a scenery holds on the graphics card. Its materials are graphs
// of nodes, so their pictures are found by walking through them.
function clear(group) {
  const seen = new Set()
  const walk = (node) => {
    if (seen.has(node)) return
    seen.add(node)
    if (node.value?.isTexture) node.value.dispose()
    node.getChildren().forEach(walk)
  }
  group.traverse((object) => {
    object.dispose?.()
    object.geometry?.dispose()
    const { material } = object
    if (!material || seen.has(material)) return
    seen.add(material)
    for (const value of Object.values(material)) {
      if (value?.isTexture) value.dispose()
      else if (value?.isNode) walk(value)
    }
    material.dispose()
  })
}

export async function createView(renderer) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(76, 1, 0.045, 500)
  scene.background = new T.Color(0x9aceef)
  scene.fog = new T.FogExp2(0xffefd9, 0.0082)
  const sun = new T.DirectionalLight(0xffedcf, 3.03)
  const bounce = new T.HemisphereLight(0xcadfff, 0xf2b58d, 1.72)
  const lamp = new T.SpotLight(0xe4f5ff, 0, 40, 0.38, 0.82, 1.45)
  const gold = new T.Color(0xffad68)
  const haze = new T.Color(0xffebcf)
  const duskFog = new T.Color(0xffb582)
  const smoke = new T.Color(0x151f2c)
  const daylight = sun.color.clone()
  const skylight = bounce.color.clone(),
    paving = bounce.groundColor.clone(),
    torch = lamp.color.clone()
  scene.add(sun, sun.target, bounce, lamp, lamp.target)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.015
  sun.shadow.bias = -0.00014
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 25, bottom: -25, near: 1, far: 150 })
  sun.shadow.camera.updateProjectionMatrix()
  let stage = null
  const opening = title()
  // `signal` calls the building off, for somebody who picks another place meanwhile.
  async function setCourse(course, signal, report = () => {}) {
    if (stage?.id !== course.id) {
      // One place at a time. Four of them would fill the memory of a phone.
      if (stage) {
        scene.remove(stage.group)
        clear(stage.group)
        stage = raised = null
      }
      // On a slow line the pictures of a place take longer than all the building. Nobody
      // knows beforehand how many there are, so each one goes a quarter of the way left.
      let ahead = 1,
        done = 0
      const tell = () => report(0.6 * (1 - ahead) + 0.4 * done)
      T.DefaultLoadingManager.onProgress = () => {
        ahead *= 0.75
        tell()
      }
      const pause = pacer(signal, (share) => {
        done = share
        tell()
      })
      const group = new T.Group()
      try {
        const built = await builders[course.id](group, pause)
        group.add(opening.raise(course, built.letters))
        stage = { id: course.id, group, ...built }
      } catch (e) {
        clear(group)
        throw e
      }
      scene.add(group)
    }
    optics.setSky(stage.sky)
    // Open country is seen much further than the streets of the old town.
    scene.fogNode = stage.fog ?? null
    sun.shadow.autoUpdate = true
    // Shadows are drawn in a box around the rider: metres to each side, and up
    // and down as the sun sees them.
    const [wide, tall] = stage.shadow ?? [24, 25]
    Object.assign(sun.shadow.camera, { left: -wide, right: wide, top: tall, bottom: -tall })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = 0.015 * (wide / 24) ** 2
    camera.near = stage.reach?.[0] ?? 0.045
    camera.far = stage.reach?.[1] ?? 500
  }
  const handlebars = cockpit()
  camera.coordinateSystem = handlebars.camera.coordinateSystem = renderer.coordinateSystem
  const optics = makeRush(renderer, scene, camera, handlebars.scene, handlebars.camera)
  const { event, update: stir } = particles(renderer, scene)
  const bake = natas(scene)
  let clock = 0,
    // When the opening picture appeared.
    raised = null
  const sunlight = new T.Vector3()
  // The shutter follows the steady head path. Stair chatter shakes the view
  // but would only flicker the streaks from one frame to the next.
  const steady = new T.Matrix4(),
    earlier = new T.Matrix4(),
    flow = new T.Matrix4()
  const spot = new T.Vector3(),
    unit = new T.Vector3(1, 1, 1),
    angle = new T.Euler(),
    turn = new T.Quaternion()
  const place = (m, [x, y, z, pitch, yaw, roll]) =>
    m.compose(spot.set(x, y, z), turn.setFromEuler(angle.set(pitch, yaw, roll, 'YXZ')), unit)
  let last = null
  // `who` moves: the rider by the clock of the race, or the camera ahead of it by its own.
  function travel(who, time, held) {
    if (last?.who !== who) {
      flow.identity()
    } else if (time > last.time) {
      const k = Math.min(shutter / (time - last.time), 3)
      if (Math.hypot(held[0] - last.held[0], held[1] - last.held[1], held[2] - last.held[2]) > 12) flow.identity()
      else {
        place(steady, held)
        place(
          earlier,
          held.map((v, i) => v + (last.held[i] - v) * k),
        )
        flow.copy(earlier).invert().premultiply(steady)
      }
    } else return
    last = { who, time, held }
  }

  // Every quality has shaders of its own. After a change, all that comes into view
  // later is drawn as a speck once more. Otherwise the ride would stop for each of them.
  let fresh = false
  const change = (kind) => {
    if (!stage.kind || stage.kind === kind) return
    stage.group.userData.prime?.()
    stage.kind = kind
    fresh = true
  }
  const kindOf = (race, options) =>
    [options.lean ? 'lean' : options.quality === 'low' ? 'low' : 'rich', renderer.shadowMap.enabled, !!race.basket].join()

  // Puts everything in its place for one picture. Returns the light for the optics.
  // `all` puts the bars and a number there as well, which otherwise come on the way to the line.
  const arrange = (race, options, w, h, dt, all = false) => {
    const { point, route } = race.course
    const r = race.player,
      s = r.s,
      p = route(s)
    // Before the ride: 0 is the opening picture, 1 the view of the rider at the line.
    const { approach = 1 } = race
    const filming = approach < 1
    const shake = options.shake ? 1 : 0
    const rider = pose(r, options.shake)
    const { tuck, bank, reach, pull, push } = rider
    const light = race.course.light(s)
    const { tunnel, dusk, shade } = light
    const pedal = r.pedal ? Math.cos(10.7 * race.time) * 0.009 : 0
    const grit = Math.sin(s * 2.91) * 0.38 + Math.sin(s * 4.87) * 0.23 + Math.sin(s * 1.27) * 0.39
    // A tyre that slides wide in a bend chatters across the ground, nearly as on stairs.
    const rough = r.stairs ? 0.019 : 0.005 + 0.011 * clamp(2 * r.wide - 0.5, 0, 1)
    const buzz = r.flight ? 0 : rough * Math.min(r.v / 10, 1) * (grit + 0.65 * Math.sin(6 * Math.PI * s))
    const kick = r.kick * r.strikeSide * shake
    const skyline = route(s + 3.2 + r.rush * 2.8).a
    const yaw = p.a + r.angle * 0.47 + (skyline - p.a) * 0.5 - kick * 0.06
    const side = clamp(r.x - 0.33 * bank, -p.w + 0.22, p.w - 0.22)
    const pos = point(s, side)
    const height = r.y + 1.48 - push * 0.17 - tuck * 0.22 + reach * 0.11
    camera.position.set(pos[0], height + shake * (buzz * 0.75 + pedal), pos[2])
    const dive =
      r.launch?.big ? Math.min(1, Math.max(0, (3.8 - r.flightTime) / 2.5)) * r.airborneBlend : 0
    const pitch =
      r.lookPitch -
      (0.28 + 0.17 * reach) * dive -
      shake * 0.045 * r.kick -
      0.064 * push +
      0.046 * pull -
      0.046 * reach
    camera.rotation.set(pitch + shake * buzz * 0.25, -yaw, bank + (pedal + buzz * 0.21) * shake, 'YXZ')
    camera.aspect = w / h
    camera.fov = 76 + rider.fov + (w < h ? 10 : 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    opening.show(w, h, filming, s, fresh || all)
    raised = filming ? (raised ?? clock) : null
    if (filming) {
      opening.film(camera, w, h, approach, clock - raised, race.pull)
      const { x, y, z } = camera.position
      travel(stage, clock, [x, y, z, camera.rotation.x, camera.rotation.y, camera.rotation.z])
    } else travel(r, race.time + race.after, [pos[0], height, pos[2], pitch, -yaw, bank])
    if (!fresh && !all) opening.count(race.course, s, race.count ?? 0)

    if (stage.weather) stage.weather({ sun, sunlight, bounce, lamp }, light, camera.position.y, clock)
    else {
      sun.color.copy(daylight).lerp(gold, dusk)
      sun.intensity = (3.6 + dusk * 0.8) * (1 - tunnel)
      bounce.color.copy(skylight)
      bounce.groundColor.copy(paving)
      bounce.intensity = (1.78 - shade * 0.21 - dusk * 0.37) * (1 - 0.94 * tunnel)
      sunlight.set(27, 41 - dusk * 23, -34)
      scene.fog.color.copy(haze).lerp(duskFog, dusk).lerp(smoke, tunnel)
      // The exposed river has a deeper view than the old town. Let the haze
      // clear on the approach so the skyline stays visible through takeoff.
      const valley = clamp((s - 2320) / 60, 0, 1)
      scene.fog.density =
        0.008 - valley * 0.0037 - (1 - valley) * reach * 0.003 - 0.0009 * dive + tunnel * 0.029
      lamp.color.copy(torch)
      lamp.intensity = tunnel * 74
    }
    sun.target.position.fromArray(point(s + 10))
    if (filming) sun.target.position.lerp(spot.fromArray(opening.focus), 1 - smooth(0.3, 0.9, approach))
    sun.position.copy(sun.target.position).add(sunlight)
    lamp.position.fromArray(point(s + 0.42, r.x, 1.03))
    lamp.target.position.fromArray(point(s + 6.5, r.x * 0.42 + r.steer * 0.6, 0.08))
    stage.update(camera, s, light, clock, options)
    const steer = clamp(0.28 * r.steer + r.arc * 1.05 - 0.19 * kick, -0.36, 0.36)
    handlebars.update(r, camera.aspect, shake, steer, buzz + pedal, rider, light, yaw)
    // The bars rise into the picture as the camera comes down to the rider.
    handlebars.scene.visible = all || approach > 0.4
    if (!all) handlebars.camera.position.y += 0.75 * (1 - smooth(0.4, 1, approach))
    // Lamplight and neon fall on the rider as well.
    stage.lamps?.(handlebars.lamps, light, yaw, clock)
    const wall = r.wallSide * Math.max(0, 1 - r.clearance / 0.8) * r.rush
    clock += Math.min(dt, 0.05)
    stir(dt, race, camera, light, options, fresh)
    bake(race, clock, fresh)
    fresh = false
    return { ...light, wall, clock }
  }
  const draw = (race, options, ...rest) => {
    change(kindOf(race, options))
    optics(options, flow, arrange(race, options, ...rest))
  }
  // Nobody can ask ahead for the shaders of the shadows and of the effects. They are made
  // when a picture needs them, one after the other, and that took longer than all the
  // rest. So the first picture is gone through once without drawing anything, only to put
  // on order what it is going to need.
  async function order(paint, report) {
    const pipelines = renderer._pipelines,
      orders = []
    let made = 0
    const get = pipelines.getForRender
    pipelines.getForRender = (object) => get.call(pipelines, object, orders)
    pipelines.isReady = () => false
    try {
      paint()
    } finally {
      delete pipelines.getForRender
      delete pipelines.isReady
    }
    await Promise.all(orders.map((one) => one.then(() => report(++made / orders.length))))
    // The next picture is another one, even if the page has not been painted meanwhile.
    renderer._nodes.nodeFrame.update()
  }
  // WebGL hands a shader to the graphics card when something is first drawn with it, and
  // the whole browser stands still meanwhile: two seconds for all of them. So there are
  // only a few new ones in each picture, and the page has its turn in between.
  async function introduce(paint, report) {
    const pipelines = renderer._pipelines,
      known = new Set()
    const { isReady } = pipelines
    let room,
      more,
      ahead = 1
    pipelines.isReady = (object) => {
      if (!isReady.call(pipelines, object)) return false
      const { vertexProgram, fragmentProgram } = pipelines.get(object).pipeline
      const shader = vertexProgram.id + ' ' + fragmentProgram.id
      if (known.has(shader)) return true
      more ||= !room
      if (!room) return false
      room--
      known.add(shader)
      return true
    }
    try {
      do {
        more = false
        room = 6
        paint()
        renderer._nodes.nodeFrame.update()
        await renderer.backend.utils._clientWaitAsync()
        report(1 - (ahead *= 0.8))
      } while (more)
    } finally {
      delete pipelines.isReady
    }
  }
  // The first picture of a place. Its shaders are built side by side while the page
  // goes on. Drawn right away, it would wait for one after the other. A retry finds
  // them all there and must not lose a frame here, or the title would flash up.
  const prepare = async (race, options, w, h, dt, report = () => {}) => {
    const kind = kindOf(race, options)
    if (stage.kind === kind) return false
    change(kind)
    await stage.gather?.(race.player.s)
    const light = arrange(race, options, w, h, dt, true)
    // Some places have shaders of their own to make first.
    let own = 0
    const ready = await stage.prepare?.(renderer, scene, camera, options, (share) => report((own = 0.3) * share))
    await optics.prepare(options, (share) => report(own + (0.7 - own) * share))
    ready?.()
    const { needsUpdate } = sun.shadow
    const paint = () => optics(options, flow, light)
    await order(paint, (share) => report(0.7 + 0.15 * share))
    if (!renderer.backend.isWebGPUBackend) await introduce(paint, (share) => report(0.85 + 0.15 * share))
    const first = arrange(race, options, w, h, 0)
    // Some shadows are drawn once only, and so far there was nothing to see of them.
    sun.shadow.needsUpdate ||= needsUpdate
    optics(options, flow, first)
    stage.kind = kind
    return true
  }
  return { draw, event, prepare, setCourse }
}
