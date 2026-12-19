import * as T from 'three'
import { Batch, paint } from './geometry.js'
import { bearing, center, elevation, grade } from './race.js'

const black = 0x141823,
  rubber = 0x161517,
  grey = 0x434653,
  silver = 0xb5b6b1,
  gold = 0xdba64a,
  white = 0xeeeae0
const alloy = new T.MeshPhongMaterial({ vertexColors: true, shininess: 42, specular: 0x383838 })
const fabric = new T.MeshPhongMaterial({ vertexColors: true, shininess: 12, specular: 0x111111 })
const shadowMaterial = new T.MeshBasicMaterial({
  map: paint(64, 128, (c, w, h) => {
    c.scale(w, h)
    const g = c.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5)
    g.addColorStop(0, '#0a090def')
    g.addColorStop(0.6, '#0c0b1055')
    g.addColorStop(1, '#0a090d00')
    c.fillStyle = g
    c.fillRect(0, 0, 1, 1)
  }),
  transparent: true,
  depthWrite: false,
})
const group = (parent) => {
  const g = new T.Group()
  parent.add(g)
  return g
}
const ring = (batch, at, r, t, c) =>
  batch.shape(new T.TorusGeometry(r, t, 8, 44), at, [1, 1, 1], c, [0, Math.PI / 2, 0])

export function makeWheel(detail) {
  const b = new Batch()
  ring(b, [0, 0, 0], 0.328, 0.036, rubber)
  ring(b, [0, 0, 0], 0.294, 0.017, black)
  ring(b, [0, 0, 0], 0.303, 0.012, grey)
  ring(b, [-0.055, 0, 0], 0.093, 0.009, silver)
  b.rod([-0.071, 0, 0], [0.071, 0, 0], 0.029, grey)
  for (let j = 0; j < 32; j++) {
    const t = (j * Math.PI) / 16
    const y = Math.cos(t),
      z = Math.sin(t)
    b.rod([0.042 * (j % 2 ? 1 : -1), -0.019 * z, 0.019 * y], [0, 0.29 * y, 0.29 * z], 0.0017, 0x939595)
    if (j % 4 === 0) b.rod([-0.055, 0, 0], [-0.055, 0.092 * y, 0.092 * z], 0.005, silver)
  }
  if (detail)
    for (let j = 0; j < 66; j++) {
      const t = (j * Math.PI) / 33
      for (const k of [-1, 1]) {
        const s = t + k * 0.018
        b.box(k * 0.017, 0.359 * Math.cos(s), 0.359 * Math.sin(s), 0.031, 0.016, 0.018, 0x242329, [s, 0, 0])
      }
    }
  return b
}
function chassis(b, c) {
  const hub = [0, 0.355, 0.056],
    top = [0, 0.86, 0.239],
    neck = [0, 0.895, -0.425]
  b.rod(hub, top, 0.033, black, 0.026)
  b.rod(top, neck, 0.026, c, 0.043)
  b.rod(hub, [0, 0.747, -0.48], 0.05, c, 0.059)
  b.rod([0, 0.752, 0.203], [0, 0.96, 0.27], 0.018, silver)
  b.ball(0, 0.954, 0.224, 0.078, 0.027, 0.16, rubber)
  b.rod([0, 0.696, -0.492], [0, 0.981, -0.386], 0.047, black)
  b.rod([0, 0.935, -0.401], [0, 0.983, -0.38], 0.037, c)
  b.rod([0, 0.985, -0.38], [0, 0.99, -0.468], 0.028, black)
  b.rod([0, 0.35, 0.13], [0, 0.727, -0.12], 0.023, grey)
  for (let i = 0; i < 11; i++)
    b.rod([0, 0.429 + 0.022 * i, 0.078 - 0.0146 * i], [0, 0.438 + 0.022 * i, 0.072 - 0.0146 * i], 0.04, c)
  for (const k of [-1, 1]) {
    const rear = [k * 0.077, 0.364, 0.613],
      front = [k * 0.071, 0.364, -0.631]
    b.rod(rear, [k * 0.045, 0.345, 0.023], 0.023, c, 0.03)
    b.rod(rear, [k * 0.039, 0.666, 0.125], 0.014, black, 0.022)
    b.rod(front, [k * 0.071, 0.68, -0.496], 0.031, black)
    b.rod([k * 0.071, 0.669, -0.5], [k * 0.071, 0.916, -0.414], 0.02, gold)
    b.rod([0, 0.916, -0.414], [k * 0.084, 0.916, -0.414], 0.028, grey)
    b.rod([0, 0.99, -0.47], [k * 0.174, 1.012, -0.463], 0.019, grey, 0.014)
    b.rod([k * 0.174, 1.012, -0.463], [k * 0.427, 1.03, -0.434], 0.014, black)
    b.rod([k * 0.295, 1.02, -0.446], [k * 0.427, 1.03, -0.434], 0.019, rubber)
    b.rod([k * 0.262, 1.02, -0.454], [k * 0.285, 1.02, -0.45], 0.021, silver)
    b.rod([k * 0.263, 1.02, -0.454], [k * 0.29, 0.98, -0.521], 0.009, black)
    b.rod([k * 0.29, 0.98, -0.521], [k * 0.38, 0.973, -0.516], 0.008, silver)
    const cable = new T.CatmullRomCurve3([
      new T.Vector3(k * 0.26, 1, -0.48),
      new T.Vector3(k * 0.16, 1.04, -0.59),
      new T.Vector3(-k * 0.12, 0.86, -0.598),
      new T.Vector3(-k * 0.075, 0.63, -0.515),
    ])
    b.shape(new T.TubeGeometry(cable, 15, 0.005, 5), [0, 0, 0], [1, 1, 1], black)
    b.rod([k * 0.071, 0.364, 0.613], [k * 0.101, 0.364, 0.613], 0.016, gold)
  }
  ring(b, [0.067, 0.35, 0.056], 0.091, 0.009, grey)
  b.rod([0.055, 0.364, 0.613], [0.081, 0.364, 0.613], 0.089, silver, 0.043)
  b.rod([0.08, 0.36, 0.615], [0.091, 0.225, 0.58], 0.016, black)
  b.rod([0.07, 0.44, 0.056], [0.077, 0.418, 0.613], 0.005, silver)
  b.rod([0.07, 0.26, 0.056], [0.085, 0.219, 0.58], 0.005, silver)
  b.box(0, 0.987, -0.368, 0.078, 0.032, 0.091, black)
  b.box(0, 1.005, -0.368, 0.062, 0.004, 0.068, 0x8eafae)
}

// Elliptical rings form the curved shell of the jersey. Its panels and seams
// share an outline so the rider can lean and tuck as a single unit.
function jersey(b, c) {
  const rings = [
    [0.942, 0.16, 0.162, 0.125, black],
    [1.014, 0.133, 0.18, 0.132, black],
    [1.028, 0.128, 0.175, 0.131, grey],
    [1.052, 0.117, 0.176, 0.139, black],
    [1.077, 0.102, 0.176, 0.14, c],
    [1.126, 0.066, 0.184, 0.139, c],
    [1.178, 0.023, 0.188, 0.147, black],
    [1.31, -0.104, 0.226, 0.158, black],
    [1.373, -0.18, 0.236, 0.153, c],
    [1.433, -0.239, 0.204, 0.12, c],
    [1.448, -0.253, 0.107, 0.089, black],
  ]
  const point = ([y, z, w, d], a) => [Math.sin(a) * w, y + 0.62 * Math.cos(a) * d, z + Math.cos(a) * d]
  for (let i = 1; i < rings.length; i++) {
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12,
        h = ((j + 1) * Math.PI) / 12
      const tint = i === 7 && (j === 4 || j === 19) ? grey : rings[i][4]
      b.quad(point(rings[i - 1], a), point(rings[i - 1], h), point(rings[i], h), point(rings[i], a), tint)
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.054
    b.quad(
      [x - 0.038, 1.322, 0.132],
      [x - 0.006, 1.322, 0.132],
      [x + 0.042, 1.392, 0.068],
      [x + 0.01, 1.392, 0.068],
      white,
    )
  }
  b.ball(0, 0.979, 0.17, 0.178, 0.137, 0.162, black)
  b.rod([0, 1.365, -0.222], [0, 1.522, -0.333], 0.084, 0x553e30)
  // Helmet, goggle strap, visor, ventilation slots and chin guard.
  b.ball(0, 1.609, -0.353, 0.151, 0.167, 0.195, 0x242832, [0.25, 0, 0])
  b.ball(0, 1.59, -0.356, 0.155, 0.063, 0.2, black, [0.24, 0, 0])
  b.ball(0, 1.574, -0.356, 0.157, 0.033, 0.202, c, [0.24, 0, 0])
  b.ball(0, 1.57, -0.42, 0.147, 0.092, 0.163, 0x372c28)
  b.ball(0, 1.485, -0.437, 0.137, 0.048, 0.163, black)
  b.box(0, 1.714, -0.52, 0.294, 0.021, 0.219, black, [0.18, 0, 0])
  b.box(0, 1.731, -0.578, 0.3, 0.012, 0.067, c, [0.18, 0, 0])
  for (const k of [-1, 1]) {
    b.ball(k * 0.06, 1.676, -0.199, 0.027, 0.015, 0.085, 0x07080c, [0.85, -k * 0.22, 0])
    b.ball(k * 0.11, 1.645, -0.239, 0.026, 0.019, 0.082, c, [0.83, -k * 0.35, 0])
    b.ball(k * 0.062, 1.743, -0.375, 0.021, 0.024, 0.092, 0x0b0c0f, [0.24, 0, 0])
    b.rod([k * 0.122, 1.566, -0.34], [k * 0.12, 1.474, -0.489], 0.022, black)
  }
}
function arms(b, c, fp = false) {
  for (const k of [-1, 1]) {
    if (!fp) {
      const shoulder = [k * 0.184, 1.356, -0.18],
        elbow = [k * 0.404, 1.166, -0.15]
      b.ball(...shoulder, 0.094, 0.104, 0.115, c)
      b.rod(shoulder, elbow, 0.097, c, 0.069)
      b.rod([k * 0.258, 1.294, -0.17], elbow, 0.093, black, 0.07)
      b.rod([k * 0.284, 1.27, -0.165], [k * 0.306, 1.252, -0.163], 0.093, white, 0.09)
      b.ball(...elbow, 0.076, 0.078, 0.082, black)
      b.rod(elbow, [k * 0.352, 1.033, -0.4], 0.074, black, 0.049)
      b.rod([k * 0.393, 1.135, -0.206], [k * 0.357, 1.045, -0.381], 0.074, c, 0.052)
    } else {
      b.rod([k * 0.554, 0.91, -0.09], [k * 0.35, 1.033, -0.41], 0.077, black, 0.048)
      b.rod([k * 0.52, 0.932, -0.135], [k * 0.388, 1.005, -0.35], 0.079, c, 0.054)
      b.rod([k * 0.478, 0.957, -0.197], [k * 0.47, 0.962, -0.21], 0.077, white, 0.075)
      b.rod([k * 0.462, 0.964, -0.221], [k * 0.45, 0.972, -0.24], 0.075, white, 0.073)
    }
    b.ball(k * 0.353, 1.034, -0.446, 0.067, 0.05, 0.068, rubber)
    b.box(k * 0.35, 1.075, -0.437, 0.085, 0.02, 0.06, grey)
    for (let i = 0; i < 4; i++) b.ball(k * (0.31 + i * 0.028), 1.02, -0.489, 0.014, 0.035, 0.024, black)
    b.ball(k * 0.302, 1.022, -0.42, 0.022, 0.029, 0.05, black)
  }
}

function leg(parent, k, c) {
  function bone(tip, r1, r2, thigh) {
    const b = new Batch()
    b.rod([0, 0, 0], [0, -1, 0], r1, black, r2)
    b.ball(0, 0, 0, r1, r1 / tip, r1, black)
    if (thigh) {
      b.rod([0, -0.58, 0], [0, -0.625, 0], 0.092, grey)
      b.box(k * 0.091, -0.38, 0, 0.008, 0.31, 0.044, c, [0, 0, -k * 0.048])
    } else {
      b.rod([0, -0.03, 0], [0, -0.26, 0], 0.087, 0x2c3037, 0.078)
      b.rod([0, -0.72, 0], [0, -0.77, 0], 0.056, grey)
    }
    return b.mesh(fabric, parent)
  }
  const upper = bone(0.454, 0.103, 0.078, true),
    lower = bone(0.428, 0.077, 0.049, false)
  const shoe = new Batch()
  shoe.ball(0, 0.048, -0.024, 0.063, 0.061, 0.143, black)
  shoe.box(0, 0.011, -0.012, 0.121, 0.028, 0.265, grey)
  shoe.box(0, 0.067, 0.09, 0.092, 0.035, 0.024, c)
  shoe.box(0, -0.019, 0, 0.114, 0.028, 0.093, black)
  const foot = shoe.mesh(fabric, parent)
  const crankBatch = new Batch()
  crankBatch.box(k * 0.093, 0.082, 0, 0.019, 0.177, 0.026, grey)
  crankBatch.rod([k * 0.078, 0.166, 0], [k * 0.145, 0.166, 0], 0.011, silver)
  const crank = crankBatch.mesh(alloy, parent)
  crank.position.set(0, 0.355, 0.056)
  const hip = new T.Vector3(k * 0.102, 0.982, 0.18)
  const knee = new T.Vector3(),
    ankle = new T.Vector3(),
    axis = new T.Vector3(),
    bend = new T.Vector3()
  const down = new T.Vector3(0, -1, 0)
  function aim(part, a, b) {
    axis.subVectors(b, a)
    part.position.copy(a)
    part.scale.y = axis.length()
    part.quaternion.setFromUnitVectors(down, axis.normalize())
  }
  // Analytic two-link inverse kinematics keeps each sole on its moving pedal.
  return (phase) => {
    const angle = phase + (k > 0 ? Math.PI : 0)
    crank.rotation.x = angle
    foot.position.set(k * 0.141, 0.378 + 0.166 * Math.cos(angle), 0.056 + 0.166 * Math.sin(angle))
    ankle.copy(foot.position)
    ankle.y += 0.085
    ankle.z += 0.052
    axis.subVectors(ankle, hip)
    const dist = axis.length(),
      along = (dist * dist + 0.454 ** 2 - 0.428 ** 2) / (2 * dist)
    axis.normalize()
    bend.set(k * 0.19, 0, -1)
    bend.addScaledVector(axis, -bend.dot(axis)).normalize()
    knee
      .copy(hip)
      .addScaledVector(axis, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, 0.454 ** 2 - along ** 2)))
    aim(upper, hip, knee)
    aim(lower, knee, ankle)
  }
}

export function cyclist(scene, color, player = false) {
  const root = group(scene),
    bike = group(root),
    body = group(bike)
  const shade = new T.Mesh(new T.PlaneGeometry(1.03, 2.55), shadowMaterial)
  shade.rotation.x = -Math.PI / 2
  shade.position.y = 0.026
  root.add(shade)
  const frame = new Batch(),
    suit = new Batch(),
    sleeves = new Batch()
  chassis(frame, color)
  jersey(suit, color)
  arms(sleeves, color)
  frame.mesh(alloy, bike)
  suit.mesh(fabric, body)
  const normalArms = sleeves.mesh(fabric, bike)
  let firstPerson
  if (player) {
    const hands = new Batch()
    arms(hands, color, true)
    firstPerson = hands.mesh(fabric, bike)
  }
  const back = makeWheel(player).mesh(alloy, bike)
  const front = back.clone()
  bike.add(front)
  back.position.set(0, 0.367, 0.613)
  front.position.set(0, 0.367, -0.631)
  const legs = [leg(body, 1, color), leg(body, -1, color)]
  return (r, helmet, dist) => {
    root.visible = dist > -3 && dist < 132
    if (!root.visible) return
    root.position.set(center(r.s) + r.x, elevation(r.s), -r.s)
    root.rotation.set(-Math.atan(grade(r.s)), -Math.atan(bearing(r.s)), 0, 'YXZ')
    bike.rotation.set(r.pitch, -Math.atan2(r.vx, r.v + 3) * 0.7, r.lean, 'YXZ')
    bike.position.y = r.air + 0.03 * Math.abs(r.lean)
    body.visible = normalArms.visible = !helmet
    if (firstPerson) firstPerson.visible = helmet
    body.position.y = (r.pedal ? 0.012 * Math.cos(2 * r.phase) : 0) - r.bounce * 0.068
    body.rotation.z = r.pedal ? 0.021 * Math.sin(r.phase) : 0
    front.rotation.x = back.rotation.x = -r.travel / 0.365
    for (const pose of legs) pose(r.phase)
    shade.visible = r.air < 0.42
    return bike
  }
}
