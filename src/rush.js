import * as T from 'three/webgpu'
import {
  Break,
  Fn,
  If,
  Loop,
  abs,
  dot,
  float,
  getScreenPosition,
  getViewPosition,
  int,
  interleavedGradientNoise,
  clamp,
  length,
  log2,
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
  screenSize,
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
import { unrolled } from './sky.js'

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
  const calm = uniform(0)
  const ashore = uniform(new T.Vector3())
  const hang = uniform(0)
  const grain = uniform(0)
  const zenith = uniform(0)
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
    // Reflections follow their rays step by step.
    const traced = rich && tiles
    // Lamps are brighter than white and the glow lives on that, so the colours are
    // float. A pass turns to float by itself, but only when it is drawn, which is
    // too late for shaders that are built ahead.
    const target = { samples: tiles && smooth ? 4 : 0, type: T.HalfFloatType, colorSpace: T.SRGBColorSpace }
    const scenePass = pass(world, camera, target)
    const barsPass = pass(bars, barsCamera, { ...target, samples: smooth ? 4 : 0 })
    // Nothing reads the cockpit depth, so WebGL 2 only blits its colour.
    barsPass.renderTarget.resolveDepthBuffer = false
    const front = barsPass.getTextureNode()
    // Red marks light sources, green standing water and blue the drops and sparks
    // that the travel blur leaves alone. Materials override the mask, so every
    // world pass needs it. Transparent ones blend it as colour, which takes the
    // alpha channel. No lamp is brighter than 8. Without that limit a single broken
    // pixel would light up half a street in the smaller copies of the picture.
    const marks = mrt({ output: vec4(clamp(output.rgb, 0, 8), output.a), mask: vec4(0) })
    marks.setBlendMode('mask', new T.BlendMode(T.MaterialBlending))
    scenePass.setMRT(marks)
    scenePass.getTexture('mask').type = T.UnsignedByteType
    const mask = scenePass.getTextureNode('mask')
    const color = scenePass.getTextureNode().level(0)
    const depth = scenePass.getTextureNode('depth')

    const toView = uniform(camera.projectionMatrixInverse)
    const toWorld = uniform(camera.matrixWorld)
    const fromWorld = uniform(camera.matrixWorldInverse)
    const lens = uniform(camera.projectionMatrix)
    const viewAt = (st) => getViewPosition(st, depth.sample(st).level(0).r, toView)

    // The painted horizon in a direction.
    const horizon = (ray) => {
      const at = unrolled(toWorld.mul(vec4(ray, 0)).xyz)
      return panorama.sample(clamp(at, 0.002, 0.998)).level(2).rgb.mul(haze)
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
        const open = away.greaterThan(calm).and(length(world.xz.sub(ashore.xy)).greaterThan(ashore.z))
        const swell = mx_noise_vec3(vec3(world.xz.mul(select(open, 0.7, 3.4)), clock.mul(0.55)))
        const sway = swell.xy.mul(select(open, float(0.28), float(0.035).div(away.mul(0.2).add(1))))
        const up = normalize(vec3(sway.x, 1, sway.y))
        const level = normalize(fromWorld.mul(vec4(up, 0)).xyz)
        const eye = normalize(here)
        const ray = reflect(eye, level).toVar()
        const reach = away.mul(traced ? 0.05 : 4).add(0.15).toVar()
        const place = (distance) => getScreenPosition(here.add(ray.mul(distance)), lens)
        const picture = (at, blur) => color.sample(clamp(at, 0.004, 0.996)).level(blur).rgb
        // What hangs in front of a puddle, as the sign of a gate does, covers the
        // ray but is never met by it. What stands there on the ground is.
        const skyward = fromWorld.mul(vec4(0, 1, 0, 0)).xyz
        const aloft = (thing) =>
          open.not().and(thing.z.greaterThan(here.z.add(0.3))).and(dot(thing.sub(here), skyward).greaterThan(hang))
        // Smaller copies of the picture exist where the floor is damp.
        const blurs = open.not().and(grain.greaterThan(0))
        // Rays that went on behind something that hangs there. Nothing on the screen
        // tells what they meet.
        const slipped = float(0).toVar()
        // Damp stone is rougher than a puddle and draws its reflection out.
        const rough = select(open, float(0), water.oneMinus().mul(grain)).toVar()
        if (traced) {
          const nearer = float(0).toVar()
          const met = float(0).toVar()
          const left = float(0).toVar()
          const look = (distance) => {
            const depthOf = here.add(ray.mul(distance)).z
            const at = place(distance).toVar()
            const seen = viewAt(at).toVar()
            return {
              outside: at.y.lessThan(0).or(at.x.lessThan(0)).or(at.x.greaterThan(1)),
              covered: aloft(seen).and(seen.z.greaterThan(depthOf.add(0.3))),
              behind: depthOf.lessThan(seen.z.sub(0.03)),
              gap: seen.z.sub(depthOf).div(depthOf.mul(-0.04).add(0.25)),
            }
          }
          Loop(16, () => {
            const { outside, covered, behind } = look(reach)
            If(outside, () => {
              left.assign(1)
              Break()
            })
            slipped.assign(select(covered, float(1), float(0)))
            If(covered.not(), () => {
              If(behind, () => {
                met.assign(1)
                Break()
              })
              nearer.assign(reach)
            })
            reach.mulAssign(1.42)
          })
          If(met.add(left).greaterThan(0.5), () => {
            Loop(select(rough.greaterThan(0.012), int(5), int(8)), () => {
              const middle = nearer.add(reach).mul(0.5).toVar()
              const { outside, covered, behind } = look(middle)
              If(outside.or(select(covered, left.greaterThan(0.5), behind)), () => {
                reach.assign(middle)
              }).Else(() => {
                nearer.assign(middle)
              })
            })
          })
          // Having passed under a gate's board and come behind it only later is no crossing.
          If(met.greaterThan(0.5).and(blurs), () => {
            slipped.assign(smoothstep(1, 3, look(reach).gap))
          })
          // Without a crossing, the last thing a puddle could show is the best guess.
          If(met.lessThan(0.5).and(open.not()), () => {
            reach.assign(nearer)
          })
        }
        // On the river, rays that leave the frame find the horizon. A puddle has
        // houses around it, so the colour at the edge is the better guess there.
        const at = place(reach).toVar()
        const margin = min(min(at.x, at.x.oneMinus()), min(at.y, at.y.oneMinus()))
        // Near the edge of the picture a reflection loses its shape, so that nothing
        // jumps when the mirrored thing leaves the frame. So does what a slipped ray
        // shows: whatever lies on its way one blur before the thing it hid behind.
        const loose = max(smoothstep(0, 0.16, margin).oneMinus(), slipped)
        const melt = select(blurs, loose.mul(0.06), float(0)).toVar()
        If(slipped.mul(melt).greaterThan(0), () => {
          const way = at.sub(place(reach.mul(0.7))).toVar()
          const long = length(way.mul(vec2(screenSize.x.div(screenSize.y), 1)))
          at.subAssign(way.div(max(long, 0.0001)).mul(0.078).mul(slipped))
        })
        // The smaller copy for a blur, given as a share of the picture's height.
        const copy = (blur) => log2(max(1, blur.mul(screenSize.y)))
        const seen = picture(at, copy(melt)).toVar()
        If(rough.greaterThan(0.002), () => {
          const beside = (x, y) => at.add(vec2(rough.mul(x).mul(screenSize.y).div(screenSize.x), rough.mul(y)))
          const drawOut = () => {
            const blur = copy(max(rough.mul(0.5), melt)).toVar()
            const ends = picture(beside(0, -1), blur).add(picture(beside(0, 1), blur))
            seen.assign(picture(at, blur).mul(0.4).add(ends.mul(0.3)))
          }
          if (!traced) return drawOut()
          // The small copies mix what lies side by side in the picture. The sharp one
          // stays wherever something nearer than the mirrored thing is among it.
          const depthLimit = min(here.z.add(0.3), here.add(ray.mul(reach)).z.mul(0.8))
          const edge = lens.mul(vec4(0, 0, depthLimit, 1))
          const around = [[0, -1.2], [0, 1.2], [-0.5, 0], [0.5, 0], [-0.4, -0.7], [0.4, -0.7], [-0.4, 0.7], [0.4, 0.7]]
          const nearest = around.reduce((least, [x, y]) => min(least, depth.sample(beside(x, y)).level(0).r), float(1))
          If(nearest.greaterThan(edge.z.div(edge.w)).or(slipped.greaterThan(0.5)), drawOut)
        })
        // Seen from high up, a puddle sends its rays out through the upper edge of the
        // picture. They meet the sky, not what happens to lie along that edge.
        const lofty = select(zenith.greaterThan(0), smoothstep(2.5, 6, dot(here.negate(), skyward)), float(0))
        const share = max(smoothstep(0, 0.07, margin), select(open, enclosed, lofty.oneMinus()))
        const image = mix(horizon(ray).mul(select(open, float(1), zenith)), seen, share)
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
        const marked = mask.sample(at).level(0)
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

    const scenery = () => {
      const view = rich ? travel().toVar() : vec4(color.rgb, mask.g)
      return smooth ? mirror(view.rgb, view.a) : view.rgb
    }
    // Nobody sees the road where the handlebars cover it. FXAA looks at neighbours,
    // though, and would draw a dark seam around the gap.
    const uncovered = Fn(() => {
      const open = vec3(0).toVar()
      If(front.a.lessThan(0.999), () => {
        open.assign(scenery())
      })
      return open
    })
    let road = tiles ? uncovered() : scenery()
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
    pipeline.passes = [scenePass, barsPass]
    if (smooth) {
      // Damp ground mirrors blurred, from smaller copies of the picture.
      pipeline.picture = scenePass.getTexture('output')
      pipeline.picture.generateMipmaps = true
      pipeline.picture.minFilter = T.LinearMipmapLinearFilter
    }
    return pipeline
  }

  const modeOf = (options) => (options.lean ? 'lean' : options.quality === 'low' ? 'low' : 'rich')
  function render(options, flow, light) {
    const mode = modeOf(options)
    const pipeline = (pipelines[mode] ??= build(mode))
    const { night = 0 } = light
    flowView.value.multiplyMatrices(camera.matrixWorldInverse, flow)
    strength.value = mode === 'rich' && options.shake ? 1 : 0
    dusk.value = light.dusk * (1 - night)
    tunnel.value = light.tunnel
    wall.value = light.wall
    clock.value = light.clock
    enclosed.value = Math.max(light.shade, light.tunnel)
    // Water further away than this is a river. Wet streets set it higher.
    calm.value = light.calm ?? 42
    // A puddle on the far bank: x, z and how far around it the water is no river.
    ashore.value.set(...(light.ashore ?? [0, 0, -1]))
    // Whatever is higher above a puddle than this hangs in the air.
    hang.value = light.hang ?? 1.3
    // How far damp stone draws a reflection out, as a share of the picture's height.
    grain.value = light.grain ?? 0
    // How bright the sky stands in a puddle that is seen from high up.
    zenith.value = light.zenith ?? 0
    if (pipeline.picture) {
      // Dry places need no copies. They are made once for every size all the same,
      // because Firefox warns of copies that nobody has written.
      const { width, height } = renderer.domElement
      const size = width + ' ' + height
      pipeline.picture.mipmapsAutoUpdate = grain.value > 0 || pipeline.size !== size
      pipeline.size = size
    }
    // The strip lights beside a tunnel fill the frame edges. Keep their glow
    // from veiling the walls.
    shine.value = (0.55 + 0.3 * Math.max(light.dusk, night)) * (1 - 0.95 * light.tunnel)
    pipeline.render()
  }
  // Builds the shaders of all that is in view without drawing it. A pass keeps to
  // itself how far it is, but the renderer tells.
  render.prepare = async (options, report = () => {}) => {
    const { passes } = (pipelines[modeOf(options)] ??= build(modeOf(options)))
    const { compileAsync } = renderer
    let done = 0
    renderer.compileAsync = (scene, camera, target = null) =>
      compileAsync.call(renderer, scene, camera, target, ({ loaded, total }) => report((done + (total ? loaded / total : 1)) / passes.length))
    try {
      for (const one of passes) {
        await one.compileAsync(renderer)
        done++
      }
    } finally {
      delete renderer.compileAsync
    }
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
