import * as T from 'three'
import { oldtown } from './oldtown.js'
import { cockpit } from './cockpit.js'
import { makeRush } from './rush.js'
import { point, route, curve } from './descent.js'
import { clamp } from './utils.js'

export async function createPorto(renderer) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(76, 1, 0.055, 500)
  scene.background = new T.Color(0x9aceef)
  scene.fog = new T.FogExp2(0xffefd9, 0.0082)
  const sun = new T.DirectionalLight(0xffedcf, 3.03)
  const bounce = new T.HemisphereLight(0xdaeaff, 0xffe3d6, 1.72)
  scene.add(sun, sun.target, bounce)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.015
  sun.shadow.bias = -0.00014
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 25, bottom: -25, near: 1, far: 120 })
  sun.shadow.camera.updateProjectionMatrix()
  const update = await oldtown(scene)
  const handlebars = cockpit()
  const drawRoad = makeRush(renderer)
  const sunlight = new T.Vector3(21, 52, -28)
  return (race, options, w, h) => {
    const r = race.player,
      s = r.s,
      p = route(s)
    const shake = options.shake ? 1 : 0
    const pedal = r.pedal ? Math.cos(10.7 * race.time) * 0.007 : 0
    const grit = Math.sin(s * 2.91) * 0.38 + Math.sin(s * 4.87) * 0.23 + Math.sin(s * 1.27) * 0.39
    const buzz = r.flight
      ? 0
      : (r.stairs ? 0.017 : 0.005) * Math.min(r.v / 10, 1) * (grit + 0.65 * Math.sin(6 * Math.PI * s))
    const kick = r.kick * r.strikeSide
    const bank = (r.lean - 0.25 * kick) * shake
    const skyline = route(s + 3.2 + r.rush * 1.8).a
    const yaw = p.a + r.angle * 0.48 + (skyline - p.a) * 0.48 - kick * 0.057 * shake
    const pos = point(s, r.x - 0.29 * bank)
    const tuck = r.rush * 0.305 + r.load * 0.061
    camera.position.set(
      pos[0],
      r.y + 1.43 + shake * (buzz * 0.8 - r.compression * 0.92 + pedal - tuck),
      pos[2],
    )
    camera.rotation.set(
      r.lookPitch + shake * (buzz * 0.29 - 0.42 * r.compression - 0.041 * r.load - r.kick * 0.044),
      -yaw,
      bank * 0.55 + (pedal + buzz * 0.23) * shake,
      'YXZ',
    )
    camera.aspect = w / h
    camera.fov = 75 + shake * (r.rush * 21 + r.near * 1.3 - r.load * 5.1 - 4.5 * r.kick) + (w < h ? 10 : 0)
    camera.updateProjectionMatrix()
    sun.target.position.fromArray(point(s + 10))
    sun.position.copy(sun.target.position).add(sunlight)
    update(camera, s)
    drawRoad(scene, camera, r, options, (skyline - yaw) * 0.23)
    const steer = clamp(0.14 * r.steer + curve(s) * 1.05 - shake * 0.19 * kick, -0.32, 0.32)
    handlebars(renderer, r, camera.aspect, shake, steer, buzz + pedal - r.load * 0.014)
  }
}
