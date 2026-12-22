import * as T from 'three'
import { createPorto } from './porto-view.js'
import { clamp } from './utils.js'

export async function createRenderer(canvas) {
  const context = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  if (!context) throw Error('WebGL2')
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  renderer.shadowMap.type = T.PCFShadowMap
  let mode = '',
    width = 0,
    height = 0,
    dpr = 1,
    slow = 0
  function resize(quality, dt) {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight
    if (mode !== quality || w !== width || h !== height) {
      mode = quality
      slow = 0
      dpr =
        quality === 'low'
          ? 0.78
          : Math.min(devicePixelRatio, Math.sqrt((quality === 'high' ? 4200000 : 2200000) / (w * h)), 2)
      renderer.shadowMap.enabled = quality !== 'low'
    } else if (mode === 'auto' && dt > 0) {
      slow = clamp(slow + (dt > 0.039 ? 1 : -0.45), 0, 22)
      if (slow >= 22) {
        if (dpr > 0.78) dpr = Math.max(0.7, dpr * 0.78)
        else renderer.shadowMap.enabled = false
        slow = 0
      }
    }
    const rw = Math.round(w * dpr),
      rh = Math.round(h * dpr)
    if (canvas.width !== rw || canvas.height !== rh) renderer.setSize(rw, rh, false)
    width = w
    height = h
  }

  const draw = await createPorto(renderer)
  return (race, options, dt = 0) => {
    resize(options.quality, dt)
    draw(race, options, width, height)
  }
}
