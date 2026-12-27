import * as T from 'three/webgpu'
import {
  atan,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  length,
  max,
  positionLocal,
  vec2,
  vec4,
} from 'three/tsl'
import { Batch } from './geometry.js'

// A painted panorama covers 308 degrees around the north and hangs on a cylinder
// 260 m away, from 261 m below the eye to 213 m above it.
const wide = 5.38,
  middle = 0.06
// Where a direction lies on the painting.
export const unrolled = (d) =>
  vec2(
    atan(d.x, d.z.negate()).sub(middle).div(wide).add(0.5),
    d.y
      .div(max(length(d.xz), 0.001))
      .mul(260)
      .add(261)
      .div(474),
  )

// Hangs up a painted sky and returns its material, whose colour may still be
// changed. Behind the rider its two ends go on mirrored until they meet.
export function panorama(stage, map) {
  const dome = new Batch()
  const all = (2 * Math.PI) / wide
  const fold = (u) => (u < 0 ? -u : u > 1 ? 2 - u : u)
  for (let j = 0; j < 188; j++) {
    const at = (u, height) => [
      260 * Math.sin((u - 0.5) * wide + middle),
      height,
      -260 * Math.cos((u - 0.5) * wide + middle),
    ]
    const a = 0.5 + all * (j / 188 - 0.5),
      b = 0.5 + all * ((j + 1) / 188 - 0.5)
    const u = fold(a),
      v = fold(b)
    dome.quad(at(a, 213), at(b, 213), [0, 360, 0], [0, 360, 0], 0xffffff, u, 1, v, 1)
    dome.quad(at(a, -261), at(b, -261), [0, -360, 0], [0, -360, 0], 0xada592, u, 0, v, 0)
    dome.quad(at(a, -261), at(b, -261), at(b, 213), at(a, 213), 0xffffff, u, 0, v, 1)
  }
  const material = new T.MeshBasicNodeMaterial({
    map,
    side: T.DoubleSide,
    depthWrite: false,
    fog: false,
  })
  // It goes with whoever looks at it, a mirror in the water included, and lies at
  // the very back, where nothing else can cut it off.
  material.positionNode = positionLocal.add(cameraPosition)
  const clip = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(positionLocal, 1))
  material.vertexNode = vec4(clip.xy, clip.w.mul(0.99999), clip.w)
  const mesh = dome.mesh(material, stage, false, false)
  mesh.renderOrder = -100
  mesh.frustumCulled = false
  return material
}
