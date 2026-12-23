import * as T from 'three/webgpu'
import { createView } from './view.js'
import { clamp, forceWebGL } from './utils.js'

// WebGPU first. Without an adapter, Three.js runs the same node materials and
// effects on its WebGL 2 backend. Add ?renderer=webgl to force the fallback.
export async function createRenderer(canvas, { onLost } = {}) {
  const renderer = new T.WebGPURenderer({
    canvas,
    alpha: false,
    // MSAA belongs to the scene passes. The final full-screen copy needs none.
    antialias: false,
    powerPreference: 'high-performance',
    forceWebGL: forceWebGL(),
  })
  try {
    await renderer.init()
  } catch (e) {
    console.error(e)
    throw Error('GPU')
  }
  // The cockpit pass is laid over the road through its alpha channel.
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.type = T.PCFShadowMap
  const lost = renderer.onDeviceLost
  renderer.onDeviceLost = (info) => {
    lost.call(renderer, info)
    onLost?.(info)
  }
  let mode = '',
    width = 0,
    height = 0,
    dpr = 1,
    slow = 0,
    lean = false
  function resize(quality, dt) {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight
    if (mode !== quality || w !== width || h !== height) {
      mode = quality
      slow = 0
      lean = false
      dpr =
        quality === 'low'
          ? 0.78
          : Math.min(devicePixelRatio, Math.sqrt((quality === 'high' ? 4200000 : 2200000) / (w * h)), 2)
      renderer.shadowMap.enabled = quality !== 'low'
    } else if (mode === 'auto' && dt > 0) {
      // Shed resolution first, then shadows, then the post effects.
      slow = clamp(slow + (dt > 0.039 ? 1 : -0.45), 0, 22)
      if (slow >= 22) {
        if (dpr > 0.78) dpr = Math.max(0.7, dpr * 0.78)
        else if (renderer.shadowMap.enabled) renderer.shadowMap.enabled = false
        else lean = true
        slow = 0
      }
    }
    const rw = Math.round(w * dpr),
      rh = Math.round(h * dpr)
    if (canvas.width !== rw || canvas.height !== rh) renderer.setSize(rw, rh, false)
    width = w
    height = h
  }

  const { draw, event, setCourse } = await createView(renderer)
  const frame = (race, options, dt = 0) => {
    resize(options.quality, dt)
    draw(race, lean ? { ...options, lean } : options, width, height, dt)
  }
  frame.event = event
  frame.setCourse = setCourse
  frame.backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'
  // Effect passes render once per animation frame, so the game loop runs on
  // the renderer's own frame clock.
  frame.loop = (callback) => renderer.setAnimationLoop(callback)
  // Stops the renderer's frame clock and frees what the lost device still holds.
  frame.dispose = () => renderer.dispose().catch(() => {})
  return frame
}
