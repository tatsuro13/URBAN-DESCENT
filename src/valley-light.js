import * as T from 'three/webgpu'
import {
  attribute,
  cameraPosition,
  cross,
  length,
  mrt,
  normalize,
  positionWorld,
  sin,
  smoothstep,
  varying,
  vec3,
  vec4,
} from 'three/tsl'
import { rnd } from './utils.js'
import { air, cellar } from './valley-air.js'
import { beside } from './valley-land.js'
import { douro } from './courses/douro.js'

const { route, point } = douro

// Shafts of sunlight between the crowns: from where to where along the lane, how
// many and how bright.
const groves = [
  [772, 912, 16, 0.55],
  [926, 982, 17, 1],
  [996, 1140, 17, 0.6],
  [1150, 1200, 12, 0.8],
]
export function shafts(stage) {
  const root = [],
    look = []
  for (const [from, to, count, strength] of groves)
    for (let i = 0; i < count; i++) {
      const r = (n) => rnd(from, i, 700 + n)
      const s = from + ((to - from) * (i + r(1))) / count
      // They fall in from the right, so most of them end left of the lane.
      const n = -9 + 17 * r(2)
      const [x, y, z] = beside(s, Math.sign(n) || 1, Math.abs(n))
      root.push(x, y - 0.3, z, 0.22 + 0.62 * r(3) ** 2)
      look.push(12 + 7 * r(4), strength * (0.55 + 0.45 * r(5)), r(6) * 6.3)
    }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('root', new T.InstancedBufferAttribute(new Float32Array(root), 4))
  g.setAttribute('look', new T.InstancedBufferAttribute(new Float32Array(look), 3))
  g.instanceCount = look.length / 3
  const material = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    fog: false,
  })
  const corner = attribute('position', 'vec3'),
    foot = attribute('root', 'vec4'),
    kind = attribute('look', 'vec3')
  // Each one is a ribbon along the sunlight that always shows its broad side.
  const middle = foot.xyz.add(air.sun.mul(corner.y.mul(kind.x)))
  const side = normalize(cross(air.sun, cameraPosition.sub(middle)))
  material.positionNode = middle.add(side.mul(corner.x).mul(foot.w).mul(corner.y.mul(0.7).add(0.75)))
  const u = varying(corner.x),
    v = varying(corner.y),
    strength = varying(kind.y),
    phase = varying(kind.z)
  const away = length(positionWorld.sub(cameraPosition))
  const soft = u.mul(u).oneMinus()
  const light = soft
    .mul(soft)
    .mul(smoothstep(0, 0.16, v))
    .mul(smoothstep(1, 0.45, v))
    .mul(smoothstep(1.5, 9, away))
    .mul(smoothstep(74, 24, away))
    .mul(strength)
    .mul(sin(air.clock.mul(0.5).add(phase)).mul(0.22).add(0.78))
  material.colorNode = vec4(vec3(1, 0.86, 0.6).mul(light).mul(0.42), 1)
  material.mrtNode = mrt({ mask: vec4(0) })
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  stage.add(mesh)
  return (distance, warm) => {
    mesh.visible = warm || (distance > groves[0][0] - 80 && distance < groves.at(-1)[1])
  }
}

// Eyes used to the dark see nothing but white in the gate at the end of the
// cellar. The square appears as the rider gets there.
export function daylight(stage) {
  const s = cellar[1] + 0.2
  const { w } = route(s)
  const g = new T.BufferGeometry()
  const wide = w + 1.2
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [point(s, -wide, -0.4), point(s, wide, -0.4), point(s, wide, 3.6), point(s, -wide, 3.6)].flat(),
      3,
    ),
  )
  g.setIndex([0, 1, 2, 0, 2, 3])
  const material = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
  })
  const away = length(positionWorld.sub(cameraPosition))
  const cover = smoothstep(0.3, 5, away).mul(air.inside)
  material.colorNode = vec3(1, 0.95, 0.82)
  material.opacityNode = cover
  material.mrtNode = mrt({ mask: vec4(0.5, 0, 0, cover) })
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  stage.add(mesh)
  return (distance, warm) => {
    mesh.visible = warm || (distance > cellar[0] - 40 && distance < cellar[1])
  }
}
