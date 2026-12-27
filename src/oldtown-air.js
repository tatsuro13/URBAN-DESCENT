import * as T from 'three/webgpu'
import {
  Fn,
  atan,
  cameraPosition,
  exp,
  max,
  mix,
  mx_noise_float,
  normalize,
  output,
  positionLocal,
  positionView,
  positionWorld,
  renderGroup,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { porto as opening } from './openings/porto.js'
import { smooth } from './utils.js'

// Light and air at the start, where one looks far over the town and the river: a clear
// afternoon with the sun behind the left shoulder. On the stairs the walls shut out all
// of this. There the view is taken away together with the name of the town, and the light
// of the rest of the ride takes over while the lane lies in the shade.
export const gone = opening.until
// One value for a whole picture. As values of single objects they would go stale: of all
// objects with the same plain material only the first is brought up to date each time.
const shared = (value) => uniform(value).setGroup(renderGroup)
export const air = {
  // 1 on the terrace, 0 between the houses.
  open: shared(1),
  density: shared(0.008),
  haze: shared(new T.Color()),
  // How much of the daylight there is, for whatever mirrors the sky.
  day: shared(1),
}
const paint = (hex) => vec3(...new T.Color(hex).toArray())
// Over the sea the sky is paler than inland.
const distant = (ray) => mix(paint(0xb9d2e2), paint(0x8fbbdf), smoothstep(-0.62, 0.02, ray.x))

const throughAir = Fn(([color]) => {
  const away = positionWorld.sub(cameraPosition)
  const thick = air.density.mul(positionView.z.negate())
  const close = exp(thick.mul(thick).negate())
  // Clear air fades slowly and evenly, so that each row of houses is paler than the last.
  const clear = exp(max(0, away.length().sub(60)).mul(-0.00072))
  return mix(mix(air.haze, distant(normalize(away)), air.open), color, mix(close, clear, air.open))
})
export const fog = vec4(throughAir(output.rgb), output.a)

// The painted panorama has its horizon 54 m below the eye on a cylinder 260 m away. At
// the start it hangs higher, so that the horizon lies level. The land hides the
// painted city then, and the sky is as deep as on a clear day in the north.
const painted = -54.1,
  level = 43
export function heaven(map) {
  const tint = uniform(new T.Color())
  const height = positionLocal.y.sub(painted).div(260)
  const deep = mix(vec3(0.88, 0.94, 0.98), vec3(0.4, 0.6, 0.83), smoothstep(-0.02, 0.2, height)).mul(
    mix(vec3(1), vec3(0.62, 0.74, 0.88), smoothstep(0.12, 0.6, height)),
  )
  // The sky of the view is only some four hundred dots of the picture wide. Below the
  // clouds its smaller copies blur the squares that the packing has left.
  const even = smoothstep(0.24, 0.33, height).oneMinus()
  const sky = texture(map).bias(air.open.mul(even).mul(5)).rgb.mul(tint)
  // Two rows of hills at the height of the eye, which begin beside the sea and rise inland.
  const bearing = atan(positionLocal.x, positionLocal.z.negate()),
    above = positionLocal.y.add(level).div(260)
  const ridge = (from, high, scale, n, below, tint) => {
    const rough = mx_noise_float(vec2(bearing.mul(scale), n))
      .mul(0.5)
      .add(mx_noise_float(vec2(bearing.mul(scale * 3.3), n + 9)).mul(0.22))
    const top = smoothstep(from, from + 0.9, bearing)
      .add(0.55)
      .add(rough)
      .mul(high)
      .mul(smoothstep(from - 0.12, from + 0.25, bearing))
    // Paler towards their feet, where the haze is thicker.
    const slope = mix(
      distant(vec3(bearing, 0, 0)),
      paint(tint),
      above.div(top.max(0.002)).clamp(0, 1).mul(0.4).add(0.42),
    )
    return mix(
      below,
      slope,
      smoothstep(-0.0009, 0.0009, above.sub(top))
        .oneMinus()
        .mul(smoothstep(from - 0.12, from, bearing)),
    )
  }
  const land = ridge(0.02, 0.0075, 7, 21, ridge(-0.12, 0.0135, 5, 3, sky.mul(deep), 0x7ba7d0), 0x6896c0)
  const material = new T.MeshBasicNodeMaterial({ side: T.DoubleSide, depthWrite: false, fog: false })
  material.colorNode = vec4(mix(sky, land, air.open), 1)
  // Whatever is painted without light of its own takes the colour of the sky.
  tint.value = material.color
  return material
}

const early = new T.Vector3(-0.529, 0.568, 0.63),
  gold = new T.Color(0xffe3bd),
  dome = new T.Color(0xb9d3ff),
  ground = new T.Color(0xe0a988)
const start = new T.Vector3(0, 1.48, 0),
  stage = new T.Vector3(-14, 0, -20)
// Comes after the light settings that all the old town shares.
export function daylight(scene, camera, distance, horizon) {
  const open = 1 - smooth(gone - 7, gone, distance)
  air.open.value = open
  horizon.position.copy(camera.position)
  horizon.position.y += level * open
  const { fog: mist } = scene
  air.density.value = mist.density
  air.haze.value.copy(mist.color)
  const sun = scene.children.find((one) => one.isDirectionalLight),
    bounce = scene.children.find((one) => one.isHemisphereLight)
  // While the name of the town is on the screen, the shadows reach over all the terrace.
  const aloft = distance < 1 ? smooth(0.3, 3, camera.position.distanceTo(start)) : 0
  if (distance < gone) {
    sun.target.position.lerp(stage, aloft)
    sun.position.copy(sun.target.position).addScaledVector(early, 70)
  }
  const wide = 24 + 32 * aloft
  Object.assign(sun.shadow.camera, { left: -wide, right: wide, top: wide + 1, bottom: -wide - 1 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.015 * (wide / 24) ** 2
  sun.color.lerp(gold, open)
  sun.intensity += (4.3 - sun.intensity) * open
  // Never seen to change its place in the sky.
  sun.intensity *= smooth(0, 6, Math.abs(distance - gone))
  bounce.color.lerp(dome, open)
  bounce.groundColor.lerp(ground, open)
  bounce.intensity += (1.45 - bounce.intensity) * open
  air.day.value = bounce.intensity / 1.6
}
