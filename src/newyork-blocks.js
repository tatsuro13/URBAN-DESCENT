import { bake } from './newyork-light.js'
import { gates } from './newyork-plan.js'
import { gate } from './newyork-lane.js'
import { alley } from './newyork-alley.js'
import { rail } from './newyork-rail.js'
import { roofs } from './newyork-roofs.js'
import { square } from './newyork-square.js'
import { harbour } from './newyork-harbour.js'
import { subway } from './newyork-subway.js'
import { tower } from './newyork-tower.js'

const size = 40
// The stretches with the walls close to the lane, where gates rest on the houses.
const walled = (s) => s > 1140 && s < 1560

const stretches = [
  [-13, 378, tower],
  [404, 1140, roofs],
  [1128, 1606, alley],
  [1590, 2004, rail],
  [1962, 2444, square],
  [2430, 2728, subway],
  [2726, 3112, harbour],
]

// Lamp light goes onto these when all pieces of a block are in place.
const lit = ['stone', 'paving', 'brick', 'mural', 'asphalt', 'roof', 'timber', 'solid', 'steel', 'gloss', 'tile', 'print']
const thin = ['people', 'grate']
function* lamplight(b, first, fine) {
  for (const name of [...lit, ...thin]) {
    const kit = b[name]
    let i = first[name]
    const end = kit.pos.length / 3
    while (i < end) {
      i = bake(kit, i, thin.includes(name), 1500)
      if (fine) yield
    }
  }
}

export function* block(b, start, fine) {
  const end = start + size
  const from = start === 0 ? -13 : start
  const first = Object.fromEntries([...lit, ...thin].map((name) => [name, b[name].pos.length / 3]))
  for (const [a, c, draw] of stretches) if (a < end && c > from) yield* draw(b, Math.max(a, from), Math.min(c, end), fine)
  for (const s of gates) if (s >= start && s < end) gate(b, s, fine, walled(s))
  yield
  yield* lamplight(b, first, fine)
}
