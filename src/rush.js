import * as T from 'three/webgpu'
import {
  Fn,
  Loop,
  abs,
  dot,
  float,
  getScreenPosition,
  getViewPosition,
  interleavedGradientNoise,
  length,
  max,
  min,
  mix,
  mrt,
  output,
  pass,
  pow,
  renderOutput,
  rtt,
  sRGBTransferEOTF,
  screenCoordinate,
  smoothstep,
  uniform,
  uv,
  vec3,
  vec4,
} from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { fxaa } from 'three/addons/tsl/display/FXAANode.js'

// Camera optics in one node pipeline: optical flow from the rider's travel,
// glow around lamps, the established film grade and the sharp cockpit on top.
export function makeRush(renderer, world, camera, bars, barsCamera) {
  const flowView = uniform(new T.Matrix4())
  const strength = uniform(0)
  const dusk = uniform(0)
  const tunnel = uniform(0)
  const wall = uniform(0)
  const shine = uniform(0)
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
    // Lamp materials override the glow target, so every world pass needs it.
    scenePass.setMRT(mrt({ output, glow: float(0) }))
    const mask = scenePass.getTexture('glow')
    mask.type = T.UnsignedByteType
    mask.format = T.RedFormat
    const glowMask = scenePass.getTextureNode('glow')
    const color = scenePass.getTextureNode()
    const depth = scenePass.getTextureNode('depth')

    // Reproject each pixel to where the steady camera saw it a shutter earlier.
    // Near walls streak, the distant city stays crisp and turns smear sideways.
    const travel = Fn(() => {
      const st = uv()
      const here = getViewPosition(st, depth.sample(st).r, uniform(camera.projectionMatrixInverse))
      const before = flowView.mul(uniform(camera.matrixWorld).mul(vec4(here, 1)))
      const flow = st.sub(getScreenPosition(before.xyz, uniform(camera.projectionMatrix))).mul(strength).toVar()
      flow.mulAssign(min(1, float(0.042).div(max(length(flow), 0.0001))))
      const jitter = interleavedGradientNoise(screenCoordinate)
      const sum = vec3(0).toVar()
      Loop(10, ({ i }) => {
        sum.addAssign(color.sample(st.add(flow.mul(float(i).add(jitter).div(10).sub(0.5)))).rgb)
      })
      return sum.div(10)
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

    let road = rich ? travel() : color.rgb
    if (rich) road = road.add(bloom(color.mul(glowMask.r), 1, 0.28, 0).rgb.mul(shine))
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

  return (options, flow, light) => {
    const mode = options.lean ? 'lean' : options.quality === 'low' ? 'low' : 'rich'
    const pipeline = (pipelines[mode] ??= build(mode))
    flowView.value.multiplyMatrices(camera.matrixWorldInverse, flow)
    strength.value = mode === 'rich' && options.shake ? 1 : 0
    dusk.value = light.dusk
    tunnel.value = light.tunnel
    wall.value = light.wall
    // The strip lights beside a tunnel fill the frame edges. Keep their glow
    // from veiling the walls.
    shine.value = (0.55 + 0.3 * light.dusk) * (1 - 0.95 * light.tunnel)
    pipeline.render()
  }
}

// Mark a material as a light source for the glow pass.
export function glows(material, amount = 1) {
  material.mrtNode = mrt({ glow: typeof amount === 'number' ? float(amount) : amount })
  return material
}
