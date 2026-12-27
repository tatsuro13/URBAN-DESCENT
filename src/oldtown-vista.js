import * as T from 'three/webgpu'
import { hue, Kit } from './kit.js'
import { gone } from './oldtown-air.js'
import { flow, river } from './oldtown-river.js'
import {
  bend,
  beyond,
  bluff,
  cliff,
  coast,
  corner,
  head,
  mouth,
  noise,
  place,
  polar,
  quay,
  rnd,
  shore,
  smooth,
  town,
  water,
} from './oldtown-land.js'
import { belfry, bridge, church, gulls } from './oldtown-sights.js'
import { ceiling, houses, lookout, room, tone } from './oldtown-row.js'
import { span } from './oldtown-shapes.js'
import { shadows, start } from './oldtown-start.js'
import { farBank, townscape, tuft } from './oldtown-town.js'

// What the start looks out over. It stands still in the world and is taken away as soon
// as the lane has dived between the houses.

const soil = hue(0x7d7466),
  green = hue(0x5c6b38),
  rock = hue(0x8b8172)

function ground(k) {
  // The town's hill as a fan of rows from the start down to the river.
  const bearings = span(-78, 78, 104)
  const reach = (b, t) => {
    const end = b < mouth ? quay(b) : bend
    return 0.6 + (end - 0.6) * t ** 1.7
  }
  const rows = span(0, 1, 84).map((t) =>
    bearings.map((b) => {
      const r = reach(b, t)
      const [x, z] = place(b, r)
      return [x, town(b, r), z]
    }),
  )
  const colour = (x, y, z) => {
    const n = noise(x / 23, z / 23, 31)
    // Gardens lie beside the ramp.
    const wild = Math.max(smooth(0.15, 0.6, n), smooth(48, 20, Math.hypot(x, z)))
    return soil.map((v, i) => (v + (green[i] - v) * wild) * (0.7 + 0.25 * noise(x / 9, z / 9, 32)))
  }
  k.solid.sheet(rows, (i, j) => [colour(...rows[i][j]), 0, 0])
  // The heights above the gorge.
  const far = span(bend, 2700, 40).map((r) =>
    span(0, 1, 30).map((u) => {
      const b = cliff(r) + (78 - cliff(r)) * u ** 1.8
      const [x, z] = place(b, r)
      return [x, town(b, r), z]
    }),
  )
  const slope = (x, y, z) => green.map((v, i) => (v + (rock[i] - v) * smooth(0, 0.5, noise(x / 60, z / 60, 33))) * 0.8)
  k.solid.sheet(far, (i, j) => [slope(...far[i][j]), 0, 0])
  const other = span(0, 1, 40).map((t) =>
    span(0, 1, 60).map((u) => {
      const from = head + (corner - head) * u
      const r0 = shore(from)
      const r = r0 + (2700 - r0) * t ** 1.8
      const b = from + u ** 3 * (Math.max(bluff(r), corner) - corner) + (1 - u) ** 2 * (coast(r) - head)
      const [x, z] = place(b, r)
      return [x, beyond(b, r), z]
    }),
  )
  k.solid.sheet(other, (i, j) => [slope(...other[i][j]), 0, 0])
  // Walls along the water.
  const wall = (line, top, tint) => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      k.solid.face([a[0], water - 2, a[1]], [b[0], water - 2, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], tint)
    }
  }
  wall(
    span(head, corner, 40).map((b) => place(b, shore(b))),
    water + 4.2,
    hue(0xb7a68c),
  )
}

// Trees and bushes on the slope beside the ramp. Those on the left stand in the shade.
function garden(k) {
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1
    const [x, z] = [side * (3.4 + 9.5 * rnd(i, 1, 57) ** 1.2), -2.6 - 16 * rnd(i, 2, 57)]
    const foot = town(...polar(x, z))
    const size = Math.min(2.2 + 3.4 * rnd(i, 3, 57), lookout(x, z) - foot + 0.6)
    if (size < 1.2) continue
    const tint = tone(x, z)(hue(0xffffff, 0.62 + 0.4 * rnd(i, 4, 57)))
    for (const turn of [0.3 + i, 1.8 + i]) {
      const [a, b] = [size * 0.5 * Math.cos(turn), size * 0.5 * Math.sin(turn)]
      k.tree.face(
        [x - a, foot - 0.3, z - b],
        [x + a, foot - 0.3, z + b],
        [x + a, foot + size, z + b],
        [x - a, foot + size, z - b],
        tint,
      )
    }
  }
}

// Built once, while the course loads. Returns what has to be done for every picture.
export async function vista(stage, mats, pause) {
  const group = new T.Group()
  group.name = 'vista'
  stage.add(group)
  const kits = (names) => Object.fromEntries(names.map((name) => [name, new Kit()]))
  const near = kits(['house', 'roof', 'solid', 'stone', 'cobble', 'tree'])
  start(near)
  houses(near)
  belfry(near)
  garden(near)
  await pause()
  for (const [name, kit] of Object.entries(near)) kit.mesh(mats[name], group, name !== 'cobble', name !== 'tree')
  const painted = shadows(group)
  painted.frustumCulled = false
  const k = kits(['house', 'roof', 'solid', 'leaf'])
  ground(k)
  await pause()
  bridge(k)
  await pause()
  const free = (x, z, w) => room(x, z, w) && Math.hypot(x - church.at[0], z - church.at[1]) > 13 + w / 2
  await townscape(k, free, ceiling, tone, pause)
  pause.at(0.6)
  await farBank(k, pause)
  pause.at(0.9)
  // Trees along the edges of the gorge.
  for (let i = 0; i < 300; i++) {
    const r = 660 + 900 * rnd(i, 1, 55) ** 1.5
    const b = cliff(r) + 0.6 + 26 * rnd(i, 2, 55) ** 2
    const [x, z] = place(b, r)
    tuft(k, x, town(b, r) - 2, z, 7 + 5 * rnd(i, 3, 55), 11, hue(0x4d6a30, 0.7 + 0.5 * rnd(i, 4, 55)))
  }
  await pause()
  for (const [name, kit] of Object.entries(k)) {
    const mesh = kit.mesh(mats[name] ?? mats.solid, group, false, true)
    mesh.name = 'far ' + name
    await pause()
  }
  river(group)
  const glide = gulls(group, mats.solid)
  // `sunny` tells whether the sun throws shadows at this quality, and `fresh` whether its
  // shaders are still missing. Further down the course a speck is enough to make them.
  return (distance, clock, sunny, fresh) => {
    const seen = distance < gone
    group.visible = seen || fresh
    group.scale.setScalar(seen ? 1 : 1e-4)
    if (!group.visible) return
    flow.clock.value = clock
    painted.visible = !sunny
    glide(clock)
  }
}
