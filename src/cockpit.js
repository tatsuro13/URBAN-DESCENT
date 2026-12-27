import * as T from 'three/webgpu'
import { makeWheel } from './bike.js'
import { Batch } from './geometry.js'
import { sleeve, textile } from './sleeve.js'
import { clamp } from './utils.js'

// Foreground camera independent of the world field of view. The rider's
// elbows can stay outside the frame as the head looks into the next bend.
export function cockpit() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(76, 1, 0.035, 3)
  const fork = new T.Group()
  scene.add(fork)
  const sun = new T.DirectionalLight(0xffeee1, 3.9)
  sun.position.set(-3, 6, -2)
  const fill = new T.HemisphereLight()
  const rim = new T.DirectionalLight()
  const sunset = new T.Color(0xffa45f)
  const daylight = sun.color.clone()
  scene.add(sun, fill, rim)
  const fabric = textile()
  const arms = [-1, 1].map((k) => sleeve(scene, fabric, k))
  const metal = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x858784, shininess: 70 })
  const kit = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x171819, shininess: 16 })
  const bar = new Batch(),
    suit = new Batch()
  const alloy = 0x979b9e,
    greyCap = 0x343b41,
    matte = 0x191b1d,
    carbon = 0x292c2f,
    silver = 0xe1e0da,
    ivory = 0xf1eadd,
    orange = 0xff4c16
  // Head tube, adjustable air spring and damping knobs.
  bar.rod([0, -0.35, 0.12], [0, -0.046, 0.038], 0.042, orange, 0.049)

  bar.rod([0, -0.163, 0.067], [0, -0.322, 0.68], 0.045, orange, 0.036)
  for (let i = 0; i < 3; i++) {
    const z = 0.265 + 0.039 * i
    bar.rod(
      [-0.032, -0.12 - 0.26 * (z - 0.067), z],
      [0.032, -0.124 - 0.26 * (z - 0.067), z + 0.018],
      0.007,
      matte,
    )
  }
  // Faceplate, recessed bolt heads, headset bearing and steering index.
  bar.box(0, 0.003, 0.022, 0.094, 0.039, 0.058, matte)
  bar.box(0, 0.023, 0.022, 0.066, 0.004, 0.044, carbon)
  for (const z of [0.004, 0.041])
    for (const k of [-1, 1]) {
      bar.rod([k * 0.037, 0.021, z], [k * 0.037, 0.026, z], 0.0066, alloy)
      bar.rod([k * 0.037, 0.026, z], [k * 0.037, 0.0264, z], 0.0032, matte)
    }
  for (let i = 0; i < 3; i++)
    bar.box(-0.014 + i * 0.014, 0.026, 0.022, 0.007, 0.001, 0.025, ivory, [0, -0.39, 0])
  bar.rod([0, -0.168, 0.08], [0, -0.2, 0.2], 0.048, orange, 0.045)
  for (let i = 0; i < 3; i++) {
    const z = 0.212 + i * 0.019
    bar.rod([0, -0.147 - 0.26 * z, z], [0, -0.15 - 0.26 * z, z + 0.01], 0.045, silver)
  }
  bar.rod([0, -0.051, 0.039], [0, 0.005, 0.023], 0.031, matte)
  bar.rod([0, -0.019, 0.035], [0, -0.006, -0.023], 0.024, carbon)
  bar.rod([0, 0.005, 0.023], [0, 0.011, 0.023], 0.023, 0x35383c)
  bar.rod([0, 0.011, 0.023], [0, 0.014, 0.023], 0.007, alloy)
  for (const k of [-1, 1]) {
    bar.rod([k * 0.078, -0.495, -0.55], [k * 0.078, -0.14, -0.042], 0.028, carbon)
    bar.rod([k * 0.078, -0.236, -0.132], [k * 0.078, -0.093, 0.011], 0.021, 0xdca549)
    bar.rod([k * 0.078, -0.093, 0.011], [0, -0.101, 0.031], 0.025, carbon)
    bar.rod([k * 0.078, -0.096, 0.01], [k * 0.078, -0.067, 0.018], 0.021, matte)
    bar.rod([k * 0.078, -0.067, 0.018], [k * 0.078, -0.054, 0.022], 0.018, k > 0 ? 0x286dae : 0xe25824)
    bar.rod([k * 0.078, -0.055, 0.022], [k * 0.078, -0.051, 0.022], 0.008, silver)
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      bar.box(
        k * 0.078 + 0.021 * Math.cos(a),
        -0.061,
        0.017 + 0.021 * Math.sin(a),
        0.005,
        0.007,
        0.004,
        alloy,
        [0, -a, 0],
      )
    }
    // Riser bar with taper and visible clamp hardware.
    bar.rod([0, 0, 0], [k * 0.102, 0, 0], 0.019, carbon, 0.0165)
    bar.rod([k * 0.101, 0, 0], [k * 0.183, 0.018, -0.008], 0.0165, carbon, 0.0148)
    bar.rod([k * 0.182, 0.018, -0.008], [k * 0.428, 0.023, 0.016], 0.0149, carbon, 0.013)
    bar.rod([k * 0.012, 0, 0], [k * 0.031, 0, 0], 0.025, matte)
    for (const z of [-0.017, 0.018]) {
      bar.rod([k * 0.021, 0.009, z], [k * 0.021, 0.023, z], 0.0064, carbon)
      bar.rod([k * 0.021, 0.023, z], [k * 0.021, 0.025, z], 0.004, silver)
      bar.rod([k * 0.021, 0.025, z], [k * 0.021, 0.026, z], 0.002, matte)
    }
    for (let n = 0; n < 6; n++) {
      const d = k * (0.045 + n * 0.003)
      bar.rod([d, 0, 0], [d + k * 0.0008, 0, 0], 0.0187, n % 2 ? silver : orange)
    }
    bar.rod([k * 0.253, 0.02, -0.001], [k * 0.28, 0.02, 0.001], 0.021, matte)
    bar.rod([k * 0.275, 0.02, 0.001], [k * 0.299, 0.02, 0.003], 0.019, alloy)
    bar.rod([k * 0.297, 0.02, 0.003], [k * 0.43, 0.024, 0.016], 0.022, matte)
    bar.rod([k * 0.235, 0.022, -0.002], [k * 0.245, 0.022, -0.002], 0.019, 0xd6d6d6)
    bar.rod([k * 0.267, 0.022, -0.004], [k * 0.247, 0.004, -0.078], 0.014, matte, 0.01)
    bar.rod([k * 0.247, 0.004, -0.078], [k * 0.335, 0.002, -0.059], 0.008, alloy, 0.005)
    bar.rod([k * 0.247, 0.009, -0.063], [k * 0.248, 0.02, -0.064], 0.005, alloy)
    const cable = new T.CatmullRomCurve3([
      new T.Vector3(k * 0.249, 0.006, -0.064),
      new T.Vector3(k * 0.2, 0.035, -0.15),
      new T.Vector3(k * 0.053, 0.054, -0.213),
      new T.Vector3(-k * 0.095, 0.015, -0.135),
      new T.Vector3(-k * 0.035, -0.15, 0.015),
    ])
    bar.shape(new T.TubeGeometry(cable, 35, 0.0037, 6), [0, 0, 0], [1, 1, 1], matte)
    // Hydraulic brake reservoir, clamp bolts and ferrules.
    bar.box(k * 0.244, 0.031, -0.033, 0.057, 0.035, 0.065, matte, [0.16, -k * 0.1, 0])
    bar.box(k * 0.244, 0.05, -0.03, 0.052, 0.006, 0.061, greyCap, [0.16, -k * 0.1, 0])
    for (const j of [-1, 1]) {
      const x = k * (0.244 + 0.016 * j)
      bar.rod([x, 0.046, -0.03], [x, 0.056, -0.03], 0.0041, alloy)
    }
    for (let j = 0; j < 10; j++) {
      const x = k * (0.123 + j * 0.005)
      bar.box(x, 0.014 + j * 0.00098, -0.011, 0.001, 0.006, j % 3 ? 0.006 : 0.012, silver, [0, 0, k * 0.17])
    }
    bar.rod([k * 0.244, 0.028, -0.057], [k * 0.241, 0.026, -0.086], 0.0085, 0xbba075)
    // Gloved palm, armoured knuckles and an extended braking finger.
    const palm = [k * 0.36, 0.049, 0.011]
    suit.ball(...palm, 0.067, 0.044, 0.066, matte, [0.13, -k * 0.32, 0])
    suit.ball(k * 0.362, 0.067, 0.008, 0.061, 0.029, 0.057, carbon, [0.06, -k * 0.3, 0])
    suit.ball(k * 0.323, 0.024, 0.037, 0.023, 0.026, 0.036, matte, [0.15, -k * 0.56, 0])
    suit.ball(k * 0.334, 0.046, 0.043, 0.029, 0.018, 0.03, carbon, [0.24, -k * 0.55, 0])
    for (let i = 0; i < 4; i++) {
      const x = k * (0.312 + i * 0.028),
        z = -0.036 + i * 0.006
      suit.ball(x, 0.049, z, 0.017, 0.025, 0.029, i === 0 ? matte : orange, [0.29, -k * 0.11, 0.03])
      suit.ball(x, 0.025, z - 0.01, 0.0155, 0.027, 0.018, matte)
      suit.ball(x, 0.074, z + 0.014, 0.012, 0.009, 0.019, carbon, [0.46, 0, 0])
    }
    for (let i = -1; i <= 1; i++) {
      suit.box(
        k * (0.36 + i * 0.017),
        0.095 - i * i * 0.002,
        0.01,
        0.009,
        0.003,
        0.039 - i * i * 0.006,
        ivory,
        [0.07, -k * 0.43, -k * i * 0.22],
      )
    }
    for (let i = 0; i < 4; i++) {
      const x = k * (0.316 + i * 0.028)
      suit.ball(x, 0.075, -0.009, 0.012, 0.011, 0.018, 0x424549, [0.43, 0, 0])
      for (let j = 0; j < 3; j++) suit.box(x, 0.081, -0.031 + j * 0.006, 0.016, 0.003, 0.003, matte)
    }
    suit.rod([k * 0.37, 0.049, 0.031], [k * 0.422, 0.035, 0.139], 0.052, matte, 0.056)
    suit.rod([k * 0.392, 0.044, 0.072], [k * 0.411, 0.037, 0.115], 0.058, 0x2b3032, 0.06)
    suit.box(k * 0.4, 0.098, 0.086, 0.064, 0.008, 0.032, matte, [0.07, k * 0.41, 0])
    suit.box(k * 0.4, 0.103, 0.086, 0.04, 0.003, 0.014, orange, [0.07, k * 0.41, 0])
  }
  bar.mesh(metal, fork, false, false)
  suit.mesh(kit, fork, false, false)
  const wheel = makeWheel().mesh(kit, fork, false, false)
  wheel.position.set(0, -0.495, -0.55)
  // The render pipeline draws this scene in its own pass and lays it over the road.
  const update = (r, aspect, shake, steer, phase, rider, light, yaw) => {
    const { tuck, lean, reach, push, pull } = rider
    const { tunnel, dusk, shade } = light
    const exterior = (1 - tunnel) * (1 - shade * 0.76)
    // A place may colour these lamps after this function, but only for one frame.
    fill.color.set(0xe5efff)
    fill.groundColor.set(0xbac3d5)
    rim.color.set(0xffb15c)
    rim.position.set(-3, 1, -4)
    sun.intensity = 3.6 * exterior
    sun.color.copy(daylight).lerp(sunset, dusk)
    sun.position.set(
      27 * Math.cos(yaw) - 34 * Math.sin(yaw),
      41 - 23 * dusk,
      -27 * Math.sin(yaw) - 34 * Math.cos(yaw),
    )
    fill.intensity = 1.8 - 0.35 * shade - 1.13 * tunnel
    rim.intensity = 0.18 + exterior * (0.65 + dusk * 1.9) + 0.24 * tunnel
    camera.aspect = aspect
    camera.fov = 74 + rider.fov * 0.61
    camera.updateProjectionMatrix()
    const portrait = clamp((1.32 - aspect) * 0.52, 0, 0.5)
    const retreat = clamp(0.57 / aspect - 0.77, 0, 0.74)
    const depth = 0.525 + portrait * 0.65 + retreat - pull * 0.225 + reach * 0.205 - 0.09 * push
    const height = 0.43 + portrait * 0.143 + retreat * 0.4 - 0.078 * tuck - 0.134 * push + 0.075 * reach
    camera.position.set(-0.15 * lean, height + phase * 0.42 * shake, depth)
    camera.rotation.x = -0.267 + portrait * 0.29 + 0.108 * tuck + 0.035 * pull + 0.04 * reach
    fork.rotation.set(
      -0.08 + 0.25 * r.pitch + pull * 0.42 - reach * 0.16 - push * 0.105,
      -steer - 0.19 * lean,
      -lean * 0.55 + 0.29 * r.strikeSide * r.kick * shake,
      'YXZ',
    )
    fork.position.y = (phase - 0.036 * r.kick) * shake + 0.021 * pull
    fork.position.x = -steer * 0.09 + lean * 0.11 - r.strikeSide * r.kick * 0.066 * shake
    for (const arm of arms) arm(fork, lean, push, reach)
    wheel.rotation.x = -r.travel / 0.364
    wheel.position.y = -0.495 + r.compression * 0.87 - phase * 0.84 * shake
  }
  return { scene, camera, lamps: { sun, fill, rim }, update }
}
