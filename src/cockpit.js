import * as T from 'three'
import { makeWheel } from './bike.js'
import { Batch } from './geometry.js'
import { clamp } from './race.js'

// Foreground camera independent of the world field of view. The rider's
// elbows can stay outside the frame as the head looks into the next bend.
export function cockpit() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(76, 1, 0.035, 3)
  const fork = new T.Group()
  scene.add(fork)
  const sun = new T.DirectionalLight(0xffeee1, 3.9)
  sun.position.set(-3, 6, -2)
  scene.add(sun, new T.HemisphereLight(0xe5efff, 0xbac3d5, 1.52))
  const metal = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x5f6065, shininess: 38 })
  const kit = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x151718, shininess: 10 })
  const bar = new Batch(),
    suit = new Batch()
  const alloy = 0x979b9e,
    matte = 0x191b1d,
    carbon = 0x292c2f,
    silver = 0xe1e0da,
    orange = 0xff4c16
  // Head tube, adjustable air spring and damping knobs.
  bar.rod([0, -0.35, 0.12], [0, -0.046, 0.038], 0.042, orange, 0.049)
  bar.rod([0, -0.163, 0.067], [0, -0.322, 0.68], 0.045, carbon, 0.036)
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
    // Gloved palm, armoured knuckles and an extended braking finger.
    const palm = [k * 0.36, 0.049, 0.011]
    suit.ball(...palm, 0.067, 0.044, 0.066, matte, [0.13, -k * 0.32, 0])
    suit.ball(k * 0.362, 0.067, 0.008, 0.061, 0.029, 0.057, orange, [0.06, -k * 0.3, 0])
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
      suit.box(k * (0.36 + i * 0.012), 0.096, 0.013, 0.007, 0.0013, 0.021, silver, [0, -k * 0.27, 0])
    }
    suit.rod([k * 0.37, 0.047, 0.029], [k * 0.422, 0.041, 0.129], 0.047, matte, 0.053)
    suit.rod([k * 0.391, 0.044, 0.074], [k * 0.405, 0.043, 0.099], 0.054, carbon, 0.052)
    suit.rod([k * 0.402, 0.042, 0.099], [k * 0.419, 0.038, 0.127], 0.058, orange)
    suit.rod([k * 0.411, 0.038, 0.117], [k * 0.6, -0.083, 0.356], 0.062, matte, 0.091)
    suit.rod([k * 0.426, 0.028, 0.134], [k * 0.447, 0.016, 0.163], 0.069, orange)
    suit.rod([k * 0.45, 0.012, 0.169], [k * 0.456, 0.009, 0.179], 0.07, silver)
  }
  bar.mesh(metal, fork, false, false)
  suit.mesh(kit, fork, false, false)
  const wheel = makeWheel(true).mesh(kit, fork, false, false)
  wheel.position.set(0, -0.495, -0.55)
  return (renderer, r, aspect, shake, steer, phase) => {
    camera.aspect = aspect
    camera.fov = 75
    camera.updateProjectionMatrix()
    const portrait = clamp((1.37 - aspect) * 0.48, 0, 0.45)
    const wobble = shake * (Math.sin(r.travel * 4.1) * 0.0028 + r.compression * 0.23)
    const retreat = clamp(0.655 / aspect - 0.92, 0, 0.66)
    camera.position.set(0, 0.411 + wobble + 0.35 * retreat, 0.43 + portrait * 0.59 + retreat)
    camera.rotation.x = -0.312 + portrait * 0.31
    fork.rotation.set(
      (0.19 + r.airborneBlend * 0.35) * r.pitch - 0.62 * r.compression * shake,
      -steer,
      -r.lean * 0.26 + 0.26 * r.strikeSide * r.kick * shake,
      'YXZ',
    )
    fork.position.y = (phase - 0.036 * r.kick) * shake
    fork.position.x = -steer * 0.076 - r.strikeSide * r.kick * 0.04 * shake
    wheel.rotation.x = -r.travel / 0.364
    wheel.position.y = -0.495 + shake * (r.compression * 0.87 - phase * 0.84)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(scene, camera)
    renderer.autoClear = true
  }
}
