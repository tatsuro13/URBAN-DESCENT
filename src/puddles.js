import * as T from 'three/webgpu'
import { float, length, mix, mrt, mx_noise_float, positionWorld, smoothstep, uv, vec3, vec4 } from 'three/tsl'

// Damp stone reaches a little beyond the water, whose edge follows the noise.
const rim = 1.4

// Lay the puddles of one 40 m block flush with its paving, which bends every
// half metre. UVs run from the middle of the puddle, 1 at its nominal edge.
export function layPuddles(batch, start, { point, puddles, route }) {
  for (const { s, x, length: long, width } of puddles) {
    if (s < start || s >= start + 40) continue
    const from = s - long * rim,
      to = s + long * rim
    const cuts = [from]
    for (let t = Math.floor(from * 2) / 2 + 0.5; t < to; t += 0.5) cuts.push(t)
    cuts.push(to)
    const lane = Math.min(...cuts.map((t) => route(t).w)) - 0.02
    const left = Math.max(x - width * rim, -lane),
      right = Math.min(x + width * rim, lane)
    const u = (at) => (at - x) / width,
      v = (at) => (at - s) / long
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1],
        b = cuts[i]
      batch.quad(
        point(a, left, 0.007),
        point(a, right, 0.007),
        point(b, right, 0.007),
        point(b, left, 0.007),
        0xffffff,
        u(left),
        v(a),
        u(right),
        v(b),
      )
    }
  }
}

// The surface only darkens the stone. The optics pass adds the reflection
// wherever the mask says there is water.
export function puddleMaterial() {
  const material = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide })
  const at = positionWorld.xz
  const ragged = mx_noise_float(at.mul(2.3))
    .mul(0.5)
    .add(0.5)
    .mul(0.44)
    .add(mx_noise_float(at.mul(7)).mul(0.1))
  const d = length(uv()).add(ragged)
  const water = smoothstep(0.98, 1.06, d).oneMinus()
  const damp = smoothstep(1, rim, d).oneMinus()
  material.colorNode = vec3(0.012, 0.015, 0.02)
  material.opacityNode = mix(damp.mul(0.36), float(0.56), water)
  material.mrtNode = mrt({ mask: vec4(0, 1, 0, water) })
  return material
}
