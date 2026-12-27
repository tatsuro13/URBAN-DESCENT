import * as T from 'three/webgpu'
import { douro } from './courses/douro.js'
import { hue } from './kit.js'
import { douro as opening } from './openings/douro.js'
import { noise, rnd } from './utils.js'
import { dawnlight } from './valley-air.js'
import { beside, columns, crown } from './valley-land.js'
import { boards, rail } from './valley-sights.js'
import { aged, lay, ribs, stones, tor } from './valley-trail.js'

const { route, point } = douro

// The top of the mountain behind the start line, where the opening picture is taken: the
// ramp begins as a deck in the heather, and the ground of the lane goes on around it.
const deck = -5
// Great rocks: how far along, on which side, metres from the edge and size.
const tors = [
  [-9, -1, 3.4, 2.1],
  [-8, 1, 3.2, 2.3],
]
export function* summit(b, fine) {
  yield* lay(b, crown, fine, 0)
  // At its end the ground dips below the open country.
  for (const k of [-1, 1]) {
    const row = columns.slice(0, -1).map((n) => beside(crown, k, n))
    const low = row.map(([x, y, z]) => [x, y - 6, z + 4])
    b.earth.sheet([low, row], () => [hue(0x9b8a66), 0.3, 0], k < 0)
  }
  yield
  const every = fine ? 1 : 4
  const across = (s) => ribs.map((u) => point(s, u * route(s).w))
  const rows = []
  for (let s = crown; s <= deck; s += every) rows.push(across(s))
  b.earth.sheet(rows, (i, j) => [hue(0xf4e6cc, 0.7), 0.35, 0.5 * (1 - Math.abs(ribs[j]))])
  const planks = [deck, deck / 2, 0]
  b.timber.sheet(planks.map(across), (i, j) => [
    hue(0xe4d6c4, (0.98 - 0.28 * Math.max(0, (Math.abs(ribs[j]) - 0.7) / 0.3)) * aged(0)),
    (ribs[j] * 1.5) / 2.6,
    planks[i] / 2.6,
  ])
  // On the side the camera comes from the rail only begins at the start line.
  for (let s = deck; s < 0; s++) {
    boards(b, s, s + 1, false)
    rail(b, s, s + 1, 1, fine, { every: 2 })
  }
  yield
  for (const [s, k, n, size] of tors) tor(b, s, k, n, size, s + 40, fine)
  if (fine) for (let s = crown + 4; s < -13; s++) for (const k of [-1, 1]) stones(b, s, k, fine)
  yield
}

// Heather covers the top and hangs over the edges of the ramp, but not into the lens.
const eyes = [opening.wide.eye, opening.tall.eye]
export function heather(grass) {
  for (let s = -5; s < 12; s++)
    for (const k of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const r = (j) => rnd(s * 9 + i, k, 300 + j)
        const n = 0.3 + 7 * r(1) ** 1.25
        const p = beside(s + r(2), k, n)
        if (eyes.some(([x, , z]) => Math.hypot(p[0] - x, p[2] - z) < 4)) continue
        const bloom = noise(p[0] / 1.9, p[2] / 1.9, 92) > 0.12
        const tint = hue(bloom ? 0x8a5a68 : 0x5d5a34, 0.4 + 0.3 * r(3))
        grass.heath.add([p[0], p[1] - 0.06, p[2]], 0.42 + 0.4 * r(4), tint, r(5) * 6.3)
      }
}

// Something above the picture keeps the sun off its foreground, as a photographer's flag
// does: the ramp and the heather lie dark in front of the bright valley.
export function shade(stage) {
  const form = new T.Shape()
  form.moveTo(-15, 7)
  for (let a = -15; a <= 15; a += 0.25) form.lineTo(a, 0.34 * noise(a / 1.7, 0.5, 93) + 0.2 * noise(a / 0.6, 0.5, 94))
  form.lineTo(15, 7)
  const flag = new T.Mesh(
    new T.ShapeGeometry(form),
    new T.MeshBasicNodeMaterial({ side: T.DoubleSide, colorWrite: false, depthWrite: false }),
  )
  // The foot of the flag falls on this place of the ground.
  flag.position.set(1, 0, 0.6).addScaledVector(dawnlight, 32)
  flag.lookAt(flag.position.clone().add(dawnlight))
  flag.castShadow = true
  stage.add(flag)
  return flag
}
