import * as T from 'three/webgpu'
import {
  Break,
  Fn,
  If,
  Loop,
  abs,
  atan,
  dot,
  float,
  getScreenPosition,
  getViewPosition,
  interleavedGradientNoise,
  clamp,
  length,
  max,
  min,
  mix,
  mrt,
  mx_noise_vec3,
  normalize,
  output,
  pass,
  pow,
  reflect,
  renderOutput,
  rtt,
  sRGBTransferEOTF,
  screenCoordinate,
  select,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { fxaa } from 'three/addons/tsl/display/FXAANode.js'

// Camera optics in one node pipeline: optical flow from the rider's travel,
// reflections in standing water, glow around lamps, the established film grade
// and the sharp cockpit on top.
export function makeRush(renderer, world, camera, bars, barsCamera) {
  const flowView = uniform(new T.Matrix4())
  const strength = uniform(0)
  const dusk = uniform(0)
  const tunnel = uniform(0)
  const wall = uniform(0)
  const shine = uniform(0)
  const clock = uniform(0)
  const enclosed = uniform(0)
  // Replaced by the panorama of the course on stage.
  const panorama = texture(new T.Texture())
  const haze = uniform(new T.Color())
  const pipelines = {}
  // WebGPU resolves multisampling on the GPU almost for free. WebGL 2 has to blit
  // every attachment, which cost more than the scene itself at 1440p, so there
  // only the handlebars are multisampled and the road is smoothed with FXAA.
  const tiles = renderer.backend.isWebGPUBackend

  function build(mode) {
    const rich = mode === 'rich'
    const smooth = mode !== 'lean'
    // 8-bit sRGB targets, as before: the grade clips at 1, so float buys nothing.
    const target = { samples: tiles && smooth ? 4 : 0, type: T.UnsignedByteType, colorSpace: T.SRGBColorSpace }
    const scenePass = pass(world, camera, target)
    const barsPass = pass(bars, barsCamera, { ...target, samples: smooth ? 4 : 0 })
    // Nothing reads the cockpit depth, so WebGL 2 only blits its colour.
    barsPass.renderTarget.resolveDepthBuffer = false
    const front = barsPass.getTextureNode()
    // Red marks light sources, green standing water and blue the drops and sparks
    // that the travel blur leaves alone. Materials override the mask, so every
    // world pass needs it. Transparent ones blend it as colour, which takes the
    // alpha channel.
    const marks = mrt({ output, mask: vec4(0) })
    marks.setBlendMode('mask', new T.BlendMode(T.MaterialBlending))
    scenePass.setMRT(marks)
    scenePass.getTexture('mask').type = T.UnsignedByteType
    const mask = scenePass.getTextureNode('mask')
    const color = scenePass.getTextureNode()
    const depth = scenePass.getTextureNode('depth')

    const toView = uniform(camera.projectionMatrixInverse)
    const toWorld = uniform(camera.matrixWorld)
    const fromWorld = uniform(camera.matrixWorldInverse)
    const lens = uniform(camera.projectionMatrix)
    const viewAt = (st) => getViewPosition(st, depth.sample(st).level(0).r, toView)

    // The painted horizon in a direction, unrolled as in oldtown.js.
    const horizon = (ray) => {
      const d = toWorld.mul(vec4(ray, 0)).xyz
      const u = atan(d.x, d.z.negate()).sub(0.06).div(5.38).add(0.5)
      const v = d.y.div(max(length(d.xz), 0.001)).mul(260).add(261).div(474)
      return panorama.sample(clamp(vec2(u, v), 0.002, 0.998)).level(2).rgb.mul(haze)
    }

    // Still water mirrors what is already on the screen. Follow the reflected
    // ray until it passes behind the scenery, then narrow the crossing down.
    // The light path looks a single long step ahead instead.
    const mirror = Fn(([road, water]) => {
      const st = uv()
      const result = road.toVar()
      If(water.greaterThan(0.004), () => {
        const here = viewAt(st).toVar()
        const away = length(here).toVar()
        const world = toWorld.mul(vec4(here, 1)).xyz
        // Puddles barely stir. The river, always far below, carries a chop.
        const open = away.greaterThan(42)
        const swell = mx_noise_vec3(vec3(world.xz.mul(select(open, 0.7, 3.4)), clock.mul(0.55)))
        const sway = swell.xy.mul(select(open, float(0.28), float(0.035).div(away.mul(0.2).add(1))))
        const up = normalize(vec3(sway.x, 1, sway.y))
        const level = normalize(fromWorld.mul(vec4(up, 0)).xyz)
        const eye = normalize(here)
        const ray = reflect(eye, level).toVar()
        const reach = away.mul(rich && tiles ? 0.05 : 4).add(0.15).toVar()
        if (rich && tiles) {
          const found = float(0).toVar()
          const nearer = float(0).toVar()
          // Behind the scenery, or past the edge of the frame.
          const passed = (probe) => {
            const at = getScreenPosition(probe, lens)
            return at.y.lessThan(0).or(at.x.lessThan(0)).or(at.x.greaterThan(1)).or(probe.z.lessThan(viewAt(at).z.sub(0.03)))
          }
          Loop(16, () => {
            If(passed(here.add(ray.mul(reach))), () => {
              found.assign(1)
              Break()
            })
            nearer.assign(reach)
            reach.mulAssign(1.42)
          })
          If(found.greaterThan(0.5), () => {
            Loop(8, () => {
              const middle = nearer.add(reach).mul(0.5).toVar()
              If(passed(here.add(ray.mul(middle))), () => {
                reach.assign(middle)
              }).Else(() => {
                nearer.assign(middle)
              })
            })
          })
        }
        // On the river, rays that leave the frame find the horizon. A puddle has
        // houses around it, so the colour at the edge is the better guess there.
        const at = getScreenPosition(here.add(ray.mul(reach)), lens).toVar()
        const margin = min(min(at.x, at.x.oneMinus()), min(at.y, at.y.oneMinus()))
        const seen = color.sample(clamp(at, 0.004, 0.996)).level(0).rgb
        const image = mix(horizon(ray), seen, max(smoothstep(0, 0.07, margin), select(open, enclosed, float(1))))
        const facing = max(dot(eye.negate(), level), 0)
        const fresnel = pow(facing.oneMinus(), 2).mul(0.54).add(select(open, float(0.36), float(0.15)))
        result.assign(mix(road, image, water.mul(fresnel)))
      })
      return result
    })

    // Reproject each pixel to where the steady camera saw it a shutter earlier.
    // Near walls streak, the distant city stays crisp and turns smear sideways.
    // The edges of the water streak with the road, its reflections do not. Drops
    // and sparks have no depth of their own and stay out of the average.
    const travel = Fn(() => {
      const st = uv()
      const before = flowView.mul(toWorld.mul(vec4(viewAt(st), 1)))
      const flow = st.sub(getScreenPosition(before.xyz, lens)).mul(strength).toVar()
      flow.mulAssign(min(1, float(0.042).div(max(length(flow), 0.0001))))
      const jitter = interleavedGradientNoise(screenCoordinate)
      const sum = vec4(0).toVar()
      const share = float(0).toVar()
      Loop(10, ({ i }) => {
        const at = st.add(flow.mul(float(i).add(jitter).div(10).sub(0.5))).toVar()
        const marked = mask.sample(at)
        const weight = min(marked.b.mul(4), 1).oneMinus().toVar()
        sum.addAssign(vec4(color.sample(at).rgb, marked.g).mul(weight))
        share.addAssign(weight)
      })
      return sum.div(max(share, 0.001))
    })

    const grade = Fn(([input]) => {
      const st = uv()
      const p = abs(st.sub(0.5)).mul(2)
      const rim = smoothstep(0.31, 1.05, max(p.x, p.y.mul(0.96)))
      const nearSide = max(0, st.x.sub(0.5).mul(wall).mul(2))
      // Same response as the 8-bit target used before: clip, then grade.
      const base = min(input, 1)
      const luma = dot(base, vec3(0.2126, 0.7152, 0.0722))
      const film = mix(vec3(luma), base, 1.09).toVar()
      film.mulAssign(mix(vec3(0.85, 0.99, 1.1), vec3(1.1, 1.01, 0.91), smoothstep(0.045, 0.66, luma)))
      film.addAssign(vec3(0.004, 0.008, 0.015).mul(luma.oneMinus()))
      film.addAssign(
        vec3(0.26, 0.085, 0.022)
          .mul(pow(max(0, st.x.mul(st.y.oneMinus())), 1.8))
          .mul(dusk)
          .mul(tunnel.oneMinus()),
      )
      film.mulAssign(float(1).sub(dot(p, p).mul(0.108)).sub(rim.mul(nearSide).mul(0.13)))
      return max(vec3(0), film)
    })

    const view = rich ? travel().toVar() : vec4(color.rgb, mask.g)
    let road = smooth ? mirror(view.rgb, view.a) : view.rgb
    // Lay the sharp drops and sparks back over the blurred road and the water.
    road = mix(road, color.rgb, pow(mask.b, 0.6))
    if (rich) road = road.add(bloom(color.mul(mask.r), 1, 0.28, 0).rgb.mul(shine))
    const graded = grade(road)
    // The handlebars go on top in linear light, with their own edge coverage.
    const over = (base) => renderOutput(vec4(base.mul(front.a.oneMinus()).add(front.rgb), 1))
    let display = over(graded)
    if (smooth && !tiles) {
      // FXAA reads display values, so the road is encoded, smoothed and decoded
      // again. The handlebars go on afterwards, which keeps their thin cables whole.
      const smoothed = fxaa(rtt(renderOutput(vec4(graded, 1)), null, null, { type: T.UnsignedByteType }))
      display = over(sRGBTransferEOTF(smoothed.rgb))
    }
    // Dither the 8-bit canvas so the tunnel and dusk sky do not band.
    const dither = interleavedGradientNoise(screenCoordinate.add(17.3)).sub(0.5).div(255)
    const pipeline = new T.RenderPipeline(renderer)
    pipeline.outputColorTransform = false
    pipeline.outputNode = vec4(display.rgb.add(dither), 1)
    return pipeline
  }

  function render(options, flow, light) {
    const mode = options.lean ? 'lean' : options.quality === 'low' ? 'low' : 'rich'
    const pipeline = (pipelines[mode] ??= build(mode))
    flowView.value.multiplyMatrices(camera.matrixWorldInverse, flow)
    strength.value = mode === 'rich' && options.shake ? 1 : 0
    dusk.value = light.dusk
    tunnel.value = light.tunnel
    wall.value = light.wall
    clock.value = light.clock
    enclosed.value = Math.max(light.shade, light.tunnel)
    // The strip lights beside a tunnel fill the frame edges. Keep their glow
    // from veiling the walls.
    shine.value = (0.55 + 0.3 * light.dusk) * (1 - 0.95 * light.tunnel)
    pipeline.render()
  }
  render.setSky = ({ map, tint }) => {
    panorama.value = map
    haze.value = tint
  }
  return render
}

// Mark a material as standing water, which reflects the scenery.
export function mirrors(material, amount = 1) {
  material.mrtNode = mrt({ mask: vec4(0, amount, 0, 1) })
  return material
}

// Mark a material as a light source for the glow pass.
export function glows(material, amount = 1) {
  material.mrtNode = mrt({ mask: vec4(amount, 0, 0, 1) })
  return material
}
