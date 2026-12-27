import * as T from 'three/webgpu'
import {
  Fn,
  abs,
  cameraPosition,
  clamp,
  dot,
  float,
  floor,
  fract,
  fwidth,
  length,
  max,
  mix,
  normalLocal,
  normalWorld,
  normalize,
  positionLocal,
  positionWorld,
  reflect,
  select,
  sin,
  smoothstep,
  transformNormalToView,
  uniform,
  vec2,
  vec3,
} from 'three/tsl'
import { air } from './oldtown-air.js'

// The name of the town is laid with glazed tiles, as the fronts of its houses are: white
// ones with a little cobalt on the faces, and deep blue ones on the sides. Glaze never
// lies quite even, and so every tile mirrors another bit of sky.
const tiles = 11
const paint = (hex) => vec3(...new T.Color(hex).toArray())
// The numbers before a start have to be read at once, in the shade of a lane as well as
// in the sun. They are plain white and bring some light of their own.
const number = uniform(0).onObjectUpdate(({ object }) => (/\d/.test(object.name) ? 1 : 0))
const dice = (cell, n) => fract(sin(dot(cell, vec2(127.1, 311.7)).add(n * 74.7)).mul(43758.5453))

export function lettering() {
  const material = new T.MeshStandardNodeMaterial({ metalness: 0 })
  material.name = 'letters'
  const p = positionLocal,
    n = normalLocal
  const front = smoothstep(0.94, 0.98, abs(n.z)),
    // The narrow bevel around a face, and the sides.
    side = smoothstep(0.45, 0.55, abs(n.z)).oneMinus()
  const laid = select(abs(n.z).greaterThan(0.94), p.xy, select(abs(n.x).greaterThan(abs(n.y)), p.zy, p.xz)).mul(tiles)
  const cell = floor(laid)
  const u = abs(fract(laid).sub(0.5))
  // The size of a pixel in tiles. Whatever is finer fades into its average.
  const pixel = max(fwidth(laid.x), fwidth(laid.y)).clamp(0.001, 1)
  const line = (d, wide, mean) => {
    const drawn = max(wide, pixel.mul(0.7))
    const sharp = smoothstep(drawn.sub(pixel), drawn.add(pixel), d)
      .oneMinus()
      .mul(clamp(float(wide).div(drawn), 0, 1))
    return mix(sharp, mean, smoothstep(0.3, 0.6, pixel))
  }
  const joint = line(max(u.x, u.y).oneMinus().sub(0.5), 0.022, 0.09)
  // Diamonds where four tiles meet, and a small star in the middle of every other tile.
  const corner = vec2(0.5).sub(u)
  const diamond = line(corner.x.add(corner.y), 0.2, 0.08)
  const petal = u.x.mul(u.y).mul(22).add(length(u))
  const star = line(petal, 0.25, 0.05).mul(cell.x.add(cell.y).mod(2).abs())

  material.colorNode = Fn(() => {
    const one = dice(cell, 1).sub(0.5)
    const white = mix(paint(0xf3efe6), paint(0xdfe7ee), dice(cell, 2)).mul(one.mul(0.13).add(0.99))
    const blue = mix(paint(0x1d4a94), paint(0x123270), dice(cell, 3)).mul(one.mul(0.5).add(1))
    const face = mix(white, paint(0x2459b8), max(diamond.mul(0.85), star.mul(0.55)).mul(number.oneMinus()))
    const tile = mix(paint(0x14336e), mix(face, blue, side), max(front, side))
    return mix(tile, mix(paint(0xb9b4a8), paint(0x0d2450), side), joint.mul(max(front, side)).mul(0.75))
  })()
  const tilt = vec3(dice(cell, 4), dice(cell, 5), dice(cell, 6)).sub(0.5).mul(max(front, side)).mul(0.075)
  material.normalNode = transformNormalToView(normalize(n.add(tilt)))
  material.roughnessNode = mix(float(0.24), 0.8, joint)
  // The sky and the ground in the glaze.
  material.emissiveNode = Fn(() => {
    const ray = normalize(positionWorld.sub(cameraPosition))
    const facing = normalize(normalWorld.add(tilt.mul(1.6)))
    const back = reflect(ray, facing)
    const sky = mix(vec3(0.72, 0.84, 0.95), vec3(0.2, 0.42, 0.72), smoothstep(0, 0.7, back.y))
    const seen = mix(vec3(0.2, 0.12, 0.09), sky, smoothstep(-0.1, 0.03, back.y))
    const grazing = max(dot(ray, facing).negate(), 0).oneMinus()
    const glaze = seen.mul(grazing.pow(5).mul(0.55).add(0.05)).mul(joint.oneMinus()).mul(air.day)
    return glaze.add(vec3(0.62, 0.63, 0.62).mul(front).mul(number))
  })()
  return material
}
