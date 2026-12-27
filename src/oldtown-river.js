import * as T from 'three/webgpu'
import {
  Fn,
  attribute,
  cameraPosition,
  exp,
  length,
  max,
  mix,
  mx_noise_float,
  normalize,
  positionWorld,
  smoothstep,
  uniform,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { Kit } from './kit.js'
import { bend, bluff, clamp, cliff, corner, head, mouth, place, quay, shore, smooth, water } from './oldtown-land.js'
import { span } from './oldtown-shapes.js'

// The river below the town and the sea it runs into, seen from far above. Its colour is
// worked out from the angle of sight: dark where one looks down into it, bright as the sky
// where one looks along it, and dark again below the other bank.
export const flow = { clock: uniform(0) }
const paint = (hex) => vec3(...new T.Color(hex).toArray())

function surface() {
  const material = new T.MeshBasicNodeMaterial({ fog: false, side: T.DoubleSide })
  const bank = attribute('uv', 'vec2').x
  material.colorNode = Fn(() => {
    const ray = positionWorld.sub(cameraPosition)
    const away = length(ray)
    const down = ray.y.negate().div(away)
    const at = positionWorld.xz
    const drift = flow.clock.mul(0.9)
    // Wind draws long streaks. The fine ones fade out before they get smaller than a pixel.
    const slow = mx_noise_float(vec2(at.x.mul(0.006), at.y.mul(0.021)).add(drift.mul(0.004)))
    const broad = mx_noise_float(vec2(at.x.mul(0.021), at.y.mul(0.075)).sub(drift.mul(0.012)))
    const fine = mx_noise_float(vec2(at.x.mul(0.09), at.y.mul(0.33)).add(drift.mul(0.03))).mul(
      smoothstep(420, 1100, away).oneMinus(),
    )
    const rough = slow.mul(0.55).add(broad.mul(0.5)).add(fine.mul(0.5))
    const bright = mix(0.92, 0.3, smoothstep(0.02, 0.24, down)).add(rough.mul(0.2))
    const deep = paint(0x0f4a63),
      sky = paint(0x7fb4dc)
    const water = mix(deep, sky, max(0, bright))
    const mirrored = mix(water, paint(0x3c5a55), bank.mul(0.62).mul(rough.mul(0.5).add(1)))
    const west = smoothstep(-0.62, 0.02, normalize(ray).x)
    const haze = mix(paint(0x8fb9d8), paint(0x82accd), west)
    return vec4(mix(mirrored, haze, exp(away.mul(-0.00028)).oneMinus()), 1)
  })()
  return material
}

export function river(group) {
  const kit = new Kit()
  const white = [1, 1, 1]
  // In front of the far bank.
  const near = span(0, 1, 16).map((t) =>
    span(head, corner + 2, 60).map((b) => {
      const [from, to] = [quay(b) - 8, shore(clamp(b, head, corner)) + 10]
      const r = from + (to - from) * t
      const [x, z] = place(b, r)
      return [x, water, z, smooth(150, 6, to - r)]
    }),
  )
  kit.sheet(near, (i, j) => [white, near[i][j][3], 0])
  // Out to the sea, which goes on behind the low tongue of land at the mouth. Inland the
  // same sheet is the plain in the haze below the hills.
  const out = span(0, 1, 30).map((t) =>
    span(-88, 80, 120).map((b) => {
      const from = b < head ? quay(b) - 8 : b < corner ? shore(b) + 60 : 2500
      const [x, z] = place(b, from + (13000 - from) * t ** 3.2)
      return [x, water - (b < head ? 0 : 0.5), z]
    }),
  )
  kit.sheet(out, () => [white, 0, 0])
  // Up the gorge.
  const up = span(0, 1, 40).map((t) => {
    const r = bend - 40 + 2100 * t ** 1.4
    return span(0, 1, 12).map((u) => {
      const [a, b] = [bluff(Math.max(r, 760)) - (r < 780 ? 3 : 0.5), (r < bend ? mouth : cliff(r)) + 0.6]
      const [x, z] = place(a + (b - a) * u, r)
      return [x, water + 0.05, z, r < 780 ? 0 : 1 - Math.abs(2 * u - 1) ** 0.6 < 0.4 ? 0.8 : 0.15]
    })
  })
  kit.sheet(up, (i, j) => [white, up[i][j][3], 0])
  const mesh = kit.mesh(surface(), group, false, false)
  mesh.name = 'river'
  mesh.frustumCulled = false
  return mesh
}
