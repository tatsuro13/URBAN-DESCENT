import * as T from 'three/webgpu'
import {
  Fn,
  abs,
  cameraPosition,
  dot,
  exp,
  length,
  max,
  mix,
  mrt,
  normalLocal,
  normalView,
  normalWorld,
  positionLocal,
  positionWorld,
  pow,
  screenUV,
  sin,
  smoothstep,
  texture,
  vec2,
  vec3,
  vec4,
  viewportTexture,
} from 'three/tsl'
import { word } from './letters.js'
import { douro as opening } from './openings/douro.js'
import { solid } from './surface.js'
import { air, depth, east } from './valley-air.js'

// The name of the valley: glass as high as a mountain, filled with port wine.
const [text, , , , cut] = opening.wide.words.at(-1)

// The sun of the painted sky stands lower than the one that throws the shadows.
const sunrise = vec3(Math.sin(east), -0.08, -Math.cos(east)).normalize()
// How much of the light a letter's thickness of wine takes away.
const wine = vec3(1.05, 4.4, 4.2)

export function glassOfWine(hidden) {
  const material = new T.MeshBasicNodeMaterial({ name: 'letters', transparent: true, fog: false })
  // What is drawn so far is copied before the glass, for each pass into a clone of this picture.
  const screen = new T.FramebufferTexture()
  screen.minFilter = screen.magFilter = T.LinearFilter
  screen.clone = () => {
    const copy = new T.FramebufferTexture().copy(screen)
    hidden.push(copy)
    return copy
  }
  const color = Fn(() => {
    const at = positionLocal
    const line = positionWorld.sub(cameraPosition).toVar()
    const away = length(line).toVar()
    const ray = line.div(away).toVar()
    const near = max(dot(ray, sunrise), 0).toVar(),
      toward = max(dot(ray, air.sun), 0).toVar()
    // The numbers in the lane are small beside the name.
    const small = smoothstep(80, 30, away).toVar()
    const flat = abs(normalLocal.z)
    const face = smoothstep(0.97, 0.995, flat).toVar(),
      bevel = smoothstep(0.3, 0.5, flat).mul(face.oneMinus()).toVar()
    const wall = face.oneMinus().mul(bevel.oneMinus())
    // A face lets the valley through as it is, only cast glass is never quite even. The cut
    // edges bend it aside, and mirror what stands next to them.
    const uneven = vec2(sin(at.y.mul(9).add(at.x.mul(4))), sin(at.x.mul(11).sub(at.y.mul(5)))).mul(face)
    const aside = normalView.xy.mul(vec2(1, -1)).toVar()
    const bent = screenUV.sub(aside.mul(bevel.mul(0.07).add(wall.mul(0.03)))).add(uneven.mul(0.004))
    const behind = viewportTexture(bent, null, screen)
    const beside = behind.sample(screenUV.add(aside.mul(0.07))).rgb.min(3).toVar()
    // The wine stands a little below the rim and never comes quite to rest. In the wide picture
    // one looks straight at the letters: there an empty rim would read as a second outline, and
    // the wine fills them.
    const tilt = sin(air.clock.mul(0.8)).mul(0.012)
    const level = at.y.sub(at.x.sub(0.4).mul(tilt)).sub(air.brim.mul(0.3).add(0.9)).toVar()
    const full = smoothstep(0.005, -0.005, level).toVar()
    // Around it runs a wall of clear glass.
    const rim = smoothstep(0.114, 0.108, abs(at.z)).mul(bevel)
    const thick = face.add(bevel.mul(0.8)).add(wall.mul(0.66)).mul(smoothstep(0.75, 0, at.y).mul(0.5).add(1))
    const kept = mix(vec3(0.9, 0.86, 0.84), exp(wine.mul(thick).negate()), full.mul(rim.mul(0.35).oneMinus()))
    const light = behind.rgb.min(3).mul(kept).toVar()
    // Where the sun stands behind it, its light spreads in the wine.
    const through = pow(near, 7).mul(0.12).add(pow(near, 60).mul(0.42))
    light.addAssign(vec3(1, 0.13, 0.02).mul(through).add(vec3(0.03, 0.002, 0.003)).mul(full))
    light.addAssign(vec3(0.5, 0.02, 0.03).mul(small).mul(full).mul(at.y.mul(0.7).add(0.35)))
    light.addAssign(beside.mul(smoothstep(0.011, 0, abs(level))).mul(0.3))
    const shine = pow(abs(dot(ray, normalWorld)).oneMinus(), 4).mul(0.85).add(0.05).mul(face.oneMinus())
    light.assign(mix(light, beside, shine))
    // A fine line of light where two faces meet, golden towards the sun. The edges at the back
    // stay faint, or every letter would be there twice.
    const border = (z, wide) => smoothstep(wide, 0.001, abs(abs(at.z).sub(z)))
    const glint = beside.mul(0.4).add(vec3(1, 0.62, 0.25).mul(pow(near, 24).add(small.mul(0.7))))
    const edges = border(0.15, 0.006).add(border(0.1, 0.004)).min(1)
    light.addAssign(glint.mul(edges).mul(mix(0.2, 0.6, smoothstep(-0.02, 0.02, at.z))).mul(face.oneMinus()))
    // Less haze than there is, or nothing would be left of the colour. The mist of the
    // wood hides it like everything else.
    const haze = mix(air.cool, air.warm, pow(toward, 5).mul(0.85).add(0.15))
    light.assign(mix(haze, light, exp(away.mul(air.thin).mul(-0.25))))
    const deep = depth(line, away).toVar()
    light.assign(mix(air.veil, light, exp(deep.mul(deep).negate())))
    // There it is gone for good before it is taken away. Its feet are lost in the sea.
    const foot = smoothstep(0.3, 0.06, at.y)
    return vec4(light, max(air.shown.mul(foot.oneMinus()), small))
  })().toVar()
  material.colorNode = solid(color.rgb)
  material.opacityNode = color.a
  material.mrtNode = mrt({ mask: vec4(0, 0, 0, color.a) })
  return material
}

// The low sun throws the colour of the wine far over the mist in front of the name. For that
// the name is drawn once as a soft picture, in units of its height.
const wide = 6.4,
  tall = 2
function picture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 160
  const pen = c.getContext('2d')
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, c.width, c.height)
  pen.fillStyle = '#fff'
  const scale = c.width / wide
  for (const { geometry, position } of word(text, undefined, cut).children) {
    const at = geometry.attributes.position,
      normal = geometry.attributes.normal
    for (let i = 0; i < at.count; i += 3) {
      if (normal.getZ(i) < 0.99) continue
      pen.beginPath()
      for (let k = i; k < i + 3; k++)
        pen.lineTo((at.getX(k) + position.x + wide / 2) * scale, c.height - (at.getY(k) + 0.5) * scale)
      pen.fill()
    }
  }
  const map = new T.CanvasTexture(c)
  map.minFilter = T.LinearMipmapLinearFilter
  return map
}
// How much of the sunlight at a place has come through the wine.
export function stained(hidden) {
  const map = picture()
  hidden.push(map)
  const ahead = vec3(air.turn.y, 0, air.turn.x),
    along = vec3(air.turn.x, 0, air.turn.y.negate())
  return (at) => {
    const way = dot(air.name.sub(at), ahead).div(dot(air.sun, ahead))
    const hit = at.add(air.sun.mul(way)).sub(air.name).div(air.high)
    const st = vec2(dot(hit, along).div(wide).add(0.5), hit.y.add(0.5).div(tall))
    // The further away, the softer.
    const far = way.div(air.high).toVar()
    const spot = texture(map, st).level(smoothstep(0, 2.4, far).mul(3).add(1.8)).r
    return spot.mul(smoothstep(0, 0.1, far)).mul(smoothstep(3.6, 0.6, far)).mul(air.shown)
  }
}
