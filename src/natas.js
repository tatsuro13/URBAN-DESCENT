import * as T from 'three/webgpu'
import {
  dot,
  length,
  materialEmissive,
  max,
  normalView,
  normalize,
  pow,
  smoothstep,
  uv,
  vec2,
  vec3,
} from 'three/tsl'
import { paint } from './geometry.js'
import { glows } from './rush.js'

// A pastel de nata, twice the size of a real plate so it reads at speed: a cup
// of thin pastry around flat, glossy custard with a few burnt patches.
const brim = 0.14,
  custard = 0.108
// Uneven waves: how often around, how much, and where they begin. Equal teeth
// would turn the pastry into a cog.
const waves = [
  [3, 0.016, 0.4],
  [5, 0.02, 2.2],
  [8, 0.014, 4.1],
  [13, 0.007, 1.3],
]
const ripple = (a, shift = 0) =>
  waves.reduce((sum, [n, size, from]) => sum + size * Math.sin(a * n + from + shift), 0)
// Burnt patches: place and size as parts of the custard, then their shape. Some
// run into each other.
const burns = [
  [-0.36, -0.34, 0.23, 1],
  [-0.14, -0.47, 0.15, 3.7],
  [-0.56, -0.14, 0.09, 5],
  [0.43, -0.12, 0.2, 2.4],
  [0.54, 0.13, 0.12, 0.9],
  [-0.08, 0.45, 0.22, 4.4],
  [0.17, 0.57, 0.14, 2.2],
  [-0.62, 0.3, 0.11, 3.1],
  [0.3, -0.66, 0.1, 0.3],
  [0.05, 0.03, 0.08, 2],
]

// The tart from above on the left half of the picture, its wall on the right.
const picture = () =>
  paint(512, 256, (c, w, h) => {
    const half = h / 2,
      edge = (custard / brim) * half
    const wall = c.createLinearGradient(0, 0, 0, h)
    wall.addColorStop(0, '#efc478')
    wall.addColorStop(0.55, '#d69a4c')
    wall.addColorStop(1, '#9a5a24')
    c.fillStyle = wall
    c.fillRect(half * 2, 0, w, h)
    c.fillStyle = '#eabb6c'
    c.fillRect(0, 0, half * 2, h)
    // Sheets of pastry show as fine lines, on the wall and along the brim.
    const leaf = (i) => (i % 2 ? 'rgba(255, 228, 166, 0.7)' : 'rgba(158, 88, 30, 0.5)')
    for (let i = 0; i < 12; i++) {
      c.strokeStyle = leaf(i)
      c.lineWidth = 2.5 + (i % 3) * 1.5
      c.beginPath()
      for (let x = half * 2; x <= w; x += 8)
        c.lineTo(x, 14 + i * 20 + 7 * Math.sin(x * 0.045 + i * 1.9) + 4 * Math.sin(x * 0.11 + i))
      c.stroke()
      const from = i * 2.4
      c.beginPath()
      for (let a = 0; a < 2.6; a += 0.1) {
        const r = edge + 5 + ((i * 7) % 24) + 2.5 * Math.sin(a * 5 + i)
        c.lineTo(half + Math.cos(from + a) * r, half + Math.sin(from + a) * r)
      }
      c.stroke()
    }
    const glaze = c.createRadialGradient(half, half, 0, half, half, edge)
    glaze.addColorStop(0, '#ffd566')
    glaze.addColorStop(0.75, '#ffc243')
    glaze.addColorStop(1, '#e58f1e')
    c.fillStyle = glaze
    c.strokeStyle = 'rgba(140, 78, 24, 0.7)'
    c.lineWidth = 4
    c.beginPath()
    c.arc(half, half, edge, 0, 7)
    c.fill()
    c.stroke()
    // Dark in the middle, then caramel that melts into the yellow.
    for (const [grow, tint, soft, blur] of [
      [0.96, '#96501a', 'rgba(204, 112, 24, 0.95)', 14],
      [0.7, '#4a200a', '#4a200a', 9],
    ])
      for (const [x, y, size, shape] of burns) {
        c.fillStyle = tint
        c.shadowColor = soft
        c.shadowBlur = blur
        c.beginPath()
        for (let a = 0; a < 6.28; a += 0.15) {
          const uneven =
            0.2 * Math.sin(2 * a + shape) +
            0.13 * Math.sin(3 * a + 2.3 * shape) +
            0.1 * Math.sin(5 * a + 4 * shape)
          const r = size * grow * (1 + uneven)
          c.lineTo(half + (x + Math.cos(a) * r) * edge, half + (y + Math.sin(a) * r) * edge)
        }
        c.fill()
      }
  })

function tart() {
  const around = 48
  // Radius, height, how far the pastry waves, and for the wall the height on its
  // picture. The brim comes twice, as the end of the wall and the start of the top.
  const rings = [
    [0, -0.055, 0, 0],
    [0.086, -0.055, 0, 0.08],
    [0.103, -0.018, 0.4, 0.42],
    [0.121, 0.022, 0.8, 0.74],
    [0.135, 0.048, 1, 1],
    [0.135, 0.048, 1],
    [0.137, 0.054, 1],
    [0.129, 0.057, 0.9],
    [0.118, 0.047, 0.5],
    [0.11, 0.034, 0.1],
    [0.1, 0.036, 0],
    [0.06, 0.042, 0],
    [0, 0.045, 0],
  ]
  const pos = [],
    map = [],
    index = []
  for (const [ring, [radius, height, sway, wall]] of rings.entries()) {
    for (let i = 0; i < around; i++) {
      const a = (i / around) * Math.PI * 2
      const r = radius * (1 + sway * ripple(a))
      pos.push(Math.cos(a) * r, height + 0.1 * sway * ripple(a, 2), Math.sin(a) * r)
      // The picture of the wall runs halfway around and back again, without a seam.
      if (wall === undefined)
        map.push(0.25 + (Math.cos(a) * radius) / brim / 4, 0.5 + (Math.sin(a) * radius) / brim / 2)
      else map.push(0.51 + 0.48 * Math.abs(1 - (2 * i) / around), wall)
      if (ring === rings.length - 1 || rings[ring][0] === rings[ring + 1][0]) continue
      const at = ring * around + i,
        next = ring * around + ((i + 1) % around)
      if (radius) index.push(at, at + around, next)
      if (rings[ring + 1][0]) index.push(next, at + around, next + around)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(map, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Draws the natas ahead of the rider. They face the rider, turn slowly and bob.
export function natas(scene) {
  const room = 36
  const map = picture()
  const material = glows(
    new T.MeshPhongNodeMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.2,
      shininess: 48,
      side: T.DoubleSide,
    }),
    0.12,
  )
  // Only the custard shines. Apart from the lamps it mirrors a patch of bright sky
  // above the rider, which slides over it as the tart turns.
  const wet = smoothstep(0.79, 0.74, length(uv().sub(vec2(0.25, 0.5)).mul(vec2(4, 2))))
  const sheen = pow(max(dot(normalView, normalize(vec3(-0.12, 0.69, 0.72))), 0), 130)
  material.specularNode = vec3(0.5, 0.45, 0.35).mul(wet).add(0.02)
  material.emissiveNode = materialEmissive.add(vec3(0.085, 0.082, 0.07).mul(sheen).mul(wet))
  const mesh = new T.InstancedMesh(tart(), material, room)
  mesh.frustumCulled = false
  mesh.castShadow = true
  scene.add(mesh)
  const m = new T.Matrix4(),
    at = new T.Vector3(),
    size = new T.Vector3(),
    turn = new T.Quaternion(),
    spin = new T.Quaternion(),
    axis = new T.Vector3(0, 1, 0),
    angle = new T.Euler()

  return (race, clock) => {
    const { basket, course, player } = race
    mesh.visible = !!basket
    if (!basket) return
    let shown = 0
    for (let i = 0; i < course.natas.length && shown < room; i++) {
      const { s, x, y } = course.natas[i]
      if (basket.taken[i] || s < player.s - 1) continue
      if (s > player.s + 95) break
      const wave = clock * 2.6 + i * 0.7
      const [px, , pz] = course.point(s, x)
      at.set(px, y + 0.035 * Math.sin(wave), pz)
      angle.set(1.02, -course.route(s).a + 0.42 * Math.sin(wave * 0.6), 0, 'YXZ')
      // Grow into view instead of popping up at the end of the row.
      size.setScalar(1.5 * Math.min(1, (player.s + 95 - s) / 14))
      // Every tart shows its burnt patches at another angle.
      turn.setFromEuler(angle).multiply(spin.setFromAxisAngle(axis, i * 2.4))
      mesh.setMatrixAt(shown++, m.compose(at, turn, size))
    }
    mesh.count = shown
    mesh.visible = shown > 0
    mesh.instanceMatrix.needsUpdate = true
  }
}
