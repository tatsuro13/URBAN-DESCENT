import * as T from 'three/webgpu'
import { openings } from './openings/index.js'
import { plaster, word } from './letters.js'
import { smooth } from './utils.js'

// The name of a place in its own air, the camera in front of it, and the way from
// there to the start line.
const shapes = { wide: 1.5, tall: 9 / 16 }
const shapeOf = (w, h) => (w >= h ? 'wide' : 'tall')
// Half of a round trip of the drifting camera, in seconds.
const round = 19

export function title() {
  const eye = new T.Vector3(),
    look = new T.Vector3(),
    right = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    ahead = new T.Vector3()
  const here = new T.Quaternion(),
    home = new T.Quaternion(),
    turned = new T.Matrix4()
  // Where the pointer pulls the camera, eased.
  const lean = new T.Vector2(),
    still = { x: 0, y: 0 }
  let place = null

  // Puts up the letters. `material` is what they are made of at this place.
  function raise(course, material = plaster()) {
    const group = new T.Group()
    group.name = 'letters'
    const opening = openings[course.id]
    const sets = {}
    for (const shape of ['wide', 'tall']) {
      const set = (sets[shape] = new T.Group())
      for (const [text, at, turn, high, options] of opening[shape].words) {
        const line = word(text, material, options)
        line.position.set(...at)
        line.rotation.y = turn
        line.scale.setScalar(high)
        set.add(line)
      }
      group.add(set)
    }
    // The numbers before a start, all three in one place.
    const digits = new T.Group()
    for (const sign of '321') digits.add(word(sign, material))
    digits.children.forEach((digit) => (digit.visible = false))
    digits.traverse((part) => (part.frustumCulled = false))
    group.add(digits)
    place = { group, sets, digits, opening }
    return group
  }

  // The numbers stand in the lane ahead of a gate. `count` is 3 to 1, with a fraction:
  // each rises out of the ground and sinks back just before the next one.
  const high = 2.4
  function count(course, from, left) {
    const { digits } = place
    const shown = left > 0 ? Math.ceil(left) : 0
    const p = course.route(from + 7)
    digits.position.set(p.x, p.y, p.z)
    digits.rotation.y = -course.route(from + 6).a
    digits.scale.setScalar(high)
    digits.children.forEach((digit, i) => {
      digit.visible = 3 - i === shown
      if (!digit.visible) return
      const age = shown - left
      digit.position.y = -1.3 * (1 - smooth(0, 0.16, age)) - 1.3 * smooth(0.86, 1, age)
    })
  }

  // Moves the camera, which stands where the rider's eyes are, to where it has to be
  // on its way from the opening picture (0) to the start line (1). `time` counts from
  // the moment the picture appeared: it starts out exactly like the photograph.
  function film(camera, w, h, approach, time, pull) {
    const shape = shapeOf(w, h)
    const { opening } = place
    const { eye: from, look: at, fov } = opening[shape]
    home.copy(camera.quaternion)
    const end = camera.position.clone(),
      view = camera.fov
    eye.fromArray(from)
    look.fromArray(at)
    ahead.copy(look).sub(eye).normalize()
    right.crossVectors(ahead, up).normalize()
    lean.lerp(pull ?? still, 0.05)
    const [x, y, z] = opening.sway
    // Slowly under way, then at a steady pace.
    const turn = ((time * time) / (time + 4) / round) * Math.PI
    const swing = Math.sin(turn)
    eye
      .addScaledVector(right, x * (swing + 0.6 * lean.x))
      .addScaledVector(up, y * (Math.sin(turn * 0.7) - 0.8 * lean.y))
      .addScaledVector(ahead, z * (1 - Math.cos(turn)) * 0.5)
    here.setFromRotationMatrix(turned.lookAt(eye, look, up))
    // The same cut that a poster gets which covers the screen.
    const cut = Math.min(1, shapes[shape] / (w / h))
    const start = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * cut) * (180 / Math.PI)
    if (approach <= 0) {
      camera.position.copy(eye)
      camera.quaternion.copy(here)
      camera.fov = start
    } else {
      const k = approach < 0.5 ? 4 * approach ** 3 : 1 - (-2 * approach + 2) ** 3 / 2
      const through = opening.through[shape].map((p) => new T.Vector3(...p))
      const way = new T.CatmullRomCurve3([eye.clone(), ...through, end], false, 'centripetal')
      way.getPoint(k, camera.position)
      camera.quaternion.slerpQuaternions(here, home, smooth(0.12, 0.92, k))
      // The lens opens later than the camera sets off. Otherwise the name would shrink
      // while one flies towards it.
      camera.fov = start + (view - start) * smooth(0.3, 1, approach)
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  return {
    raise,
    film,
    count,
    // Where the sun's shadows are needed while the camera is not with the rider.
    get focus() {
      return place.opening.wide.words[0][1]
    },
    // The name may stay where it is until the rider at `s` has left it behind.
    show(w, h, filming, s, primed) {
      const { opening, sets, digits } = place
      const up = filming || s < (opening.until ?? 0)
      for (const [shape, set] of Object.entries(sets)) set.visible = up && shape === shapeOf(w, h)
      // Drawn once as a speck with everything else that comes into view later. Wherever it
      // is, the sun has to see it as well: its shadow has a shader of its own.
      if (primed) {
        digits.children[0].visible = true
        digits.scale.setScalar(1e-4)
      }
    },
  }
}
