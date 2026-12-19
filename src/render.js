import * as T from 'three'
import { cyclist } from './bike.js'
import { city } from './city.js'
import { kits, center, elevation, grade, bearing, clamp } from './race.js'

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

  const scenes = new Map()
  return async (porto) => {
    if (!scenes.has(porto)) {
      const init = porto ? (await import('./porto-view.js')).createPorto : createCity
      scenes.set(porto, await init(renderer, canvas))
    }
    const draw = scenes.get(porto)
    return (race, options, dt = 0) => {
      resize(options.quality, dt)
      draw(race, options, width, height)
    }
  }
}
async function createCity(renderer, canvas) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(57, 1, 0.065, 720)
  scene.background = new T.Color(0x8bafcf)
  scene.fog = new T.FogExp2(0xf0d8bb, 0.0068)
  const hemi = new T.HemisphereLight(0xcbe0ff, 0xfce6ce, 1.56)
  const sun = new T.DirectionalLight(0xffe1b0, 3.16)
  const rim = new T.DirectionalLight(0xd4e3ff, 0.54)
  rim.position.set(-5, 3, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.026
  sun.shadow.bias = -0.00016
  Object.assign(sun.shadow.camera, { left: -33, right: 33, top: 34, bottom: -34, near: 1, far: 152 })
  sun.shadow.camera.updateProjectionMatrix()
  renderer.shadowMap.type = T.PCFShadowMap
  scene.add(hemi, sun, sun.target, rim)
  const updateCity = await city(scene)
  const player = cyclist(scene, 0xff4508, true)
  const rivals = kits.map((c) => cyclist(scene, c))
  const focus = new T.Vector3()
  return (race, options, width, height) => {
    camera.aspect = width / height
    const r = race.player,
      s = r.s
    const helmet = options.cameraMode === 'helmet'
    const strength = options.shake ? 1 : 0
    const vibration =
      strength *
      (Math.sin(r.travel * 2.77) * 0.007 + Math.sin(r.travel * 1.62) * 0.005) *
      Math.min(1, r.v / 12)
    const turn = bearing(s),
      x = center(s) + r.x,
      y = elevation(s),
      slope = grade(s)
    const speed = r.v / 28
    const portrait = camera.aspect < 0.9
    camera.fov = (helmet ? 74 : 54) + strength * speed * 9 + (portrait ? 13 : 0)
    camera.updateProjectionMatrix()
    const bike = player(r, helmet, 0)
    if (helmet) {
      camera.position.set(0, 1.45 + vibration - 0.04 * r.bounce, 0.069)
      bike.localToWorld(camera.position)
      focus.set(center(s + 9) + r.x + r.vx * 0.116, elevation(s + 9) + r.air + 0.04 + r.pitch * 2, -s - 9)
      camera.lookAt(focus)
      camera.rotateZ(r.lean * 0.45 * strength)
    } else {
      const behind = (portrait ? 4.5 : 4.04) + 0.65 * speed
      camera.position.set(
        x - turn * behind - 0.19 * r.vx,
        y + 2.45 + slope * behind + r.air * 0.61 + vibration - r.bounce * 0.04,
        -s + behind,
      )
      focus.set(center(s + 6) + r.x * 0.94 + r.vx * 0.12, elevation(s + 6) + 1.27 + r.air * 0.42, -s - 6)
      camera.lookAt(focus)
      camera.rotateZ(-r.lean * 0.133 * strength)
    }
    sun.target.position.set(x, y - 2, -s - 13)
    sun.position.copy(sun.target.position).add(new T.Vector3(24, 43, -53))
    for (let i = 0; i < rivals.length; i++) rivals[i](race.rivals[i], false, race.rivals[i].s - s)
    updateCity(camera, s)
    renderer.render(scene, camera)
  }
}
