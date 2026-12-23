import * as T from 'three/webgpu'
import { oldtown } from './oldtown.js'
import { valley } from './valley.js'
import { natas } from './natas.js'
import { cockpit } from './cockpit.js'
import { makeRush } from './rush.js'
import { particles } from './particles.js'
import { pose } from './ride.js'
import { clamp } from './utils.js'

// Exposure for the travel blur, a little shorter than one 60 Hz frame.
const shutter = 1 / 240

// Scenery by course id. A course is built the first time somebody rides it.
const builders = { porto: oldtown, douro: valley }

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
  const stages = new Map()
  let stage
  async function setCourse(course) {
    if (!stages.has(course.id)) {
      const group = new T.Group()
      stages.set(course.id, { group, ...(await builders[course.id](group)) })
      scene.add(group)
    }
    stage = stages.get(course.id)
    for (const each of stages.values()) each.group.visible = each === stage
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
  let clock = 0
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
  function travel(race, held) {
    const r = race.player
    if (last?.player !== r) {
      flow.identity()
    } else if (race.time > last.time) {
      const k = Math.min(shutter / (race.time - last.time), 3)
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
    last = { player: r, time: race.time, held }
  }

  const draw = (race, options, w, h, dt) => {
    const { point, route, curve } = race.course
    const r = race.player,
      s = r.s,
      p = route(s)
    const shake = options.shake ? 1 : 0
    const rider = pose(r, options.shake)
    const { tuck, bank, reach, pull, push } = rider
    const light = race.course.light(s)
    const { tunnel, dusk, shade } = light
    const pedal = r.pedal ? Math.cos(10.7 * race.time) * 0.009 : 0
    const grit = Math.sin(s * 2.91) * 0.38 + Math.sin(s * 4.87) * 0.23 + Math.sin(s * 1.27) * 0.39
    const buzz = r.flight
      ? 0
      : (r.stairs ? 0.019 : 0.005) * Math.min(r.v / 10, 1) * (grit + 0.65 * Math.sin(6 * Math.PI * s))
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
    travel(race, [pos[0], height, pos[2], pitch, -yaw, bank])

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
    sun.position.copy(sun.target.position).add(sunlight)
    lamp.position.fromArray(point(s + 0.42, r.x, 1.03))
    lamp.target.position.fromArray(point(s + 6.5, r.x * 0.42 + r.steer * 0.6, 0.08))
    stage.update(camera, s, light, clock, options)
    const steer = clamp(0.155 * r.steer + curve(s) * 1.05 - 0.19 * kick, -0.32, 0.32)
    handlebars.update(r, camera.aspect, shake, steer, buzz + pedal, rider, light, yaw)
    const wall = r.wallSide * Math.max(0, 1 - r.clearance / 0.8) * r.rush
    clock += Math.min(dt, 0.05)
    stir(dt, race, camera, light, options)
    bake(race, clock)
    optics(options, flow, { dusk, tunnel, shade, wall, clock })
  }
  return { draw, event, setCourse }
}
