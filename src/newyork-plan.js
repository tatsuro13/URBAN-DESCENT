import { newyork as course } from './courses/newyork.js'
import { clamp, profile } from './utils.js'

// Where things are in the city. North is -z, heights are world altitudes.
const { jumps } = course
export const { route, point, gapAt, stair, tunnel, gates, sections, finishLine, curve } = course

// The streets fall gently towards the harbour. From the neon square on they
// follow the lane, then they run on above the subway to the edge of the bluff.
const levels = profile([
  [-900, -256],
  [0, -262],
  [260, -274],
  [760, -311],
  [840, -314],
  [1100, -322],
  [1290, -330.5],
  [1345, -334],
  [1540, -349.5],
  [1700, -359.4],
  [1790, -366.2],
  [1850, -370],
  [1980, -381],
  [2063, -388.4],
  [2110, -392],
  [2300, -414],
])
export const street = (z) => levels(-z)
export const waterLevel = -495.2

// A place `n` metres outside the edge of the lane on side `k` (-1 is the left).
export const edge = (s, k, n = 0, h = 0) => point(s, k * (route(s).w + n), h)
// The same with a fixed altitude, for walls and roofs that stay level.
export const level = (s, k, n, y) => {
  const p = point(s, k * (route(s).w + n))
  p[1] = y
  return p
}

// Building sites: metres to the right, up and ahead of a corner stone.
export const site = ([x, y, z], turn) => {
  const c = Math.cos(turn),
    s = Math.sin(turn)
  return (i, h, j) => [x + i * c + j * s, y + h, z + i * s - j * c]
}
// A site beside the lane: right, up and ahead as the rider sees them.
export const beside = (s, k, n, h = 0) => site(edge(s, k, n, h), route(s).a)

// The nearest place on the lane to any point of the map: distance along it and
// metres to the right.
const beads = Array.from({ length: Math.ceil((finishLine + 44) / 2) }, (_, i) => ({ s: i * 2, ...route(i * 2) }))
// Asked thousands of times while the city goes up. So the beads hang on strings of 24,
// and a string that is too far away as a whole is not looked at bead by bead.
const strings = Array.from({ length: Math.ceil(beads.length / 24) }, (_, i) => {
  const list = beads.slice(i * 24, i * 24 + 24),
    [a, b] = [list[0], list.at(-1)]
  const x = (a.x + b.x) / 2,
    z = (a.z + b.z) / 2
  return { list, x, z, first: a.s, last: b.s, reach: Math.max(...list.map((p) => Math.hypot(p.x - x, p.z - z))) + 0.01 }
})
export function nearest(x, z, from = 0, to = Infinity) {
  // One of the beads is no further away than the far end of the closest string.
  let most = Infinity
  for (const { x: a, z: b, first, last, reach } of strings) {
    if (first >= from && last <= to) most = Math.min(most, Math.sqrt((a - x) ** 2 + (b - z) ** 2) + reach)
  }
  let best = Infinity,
    at = beads[0]
  for (const { list, x: a, z: b, first, last, reach } of strings) {
    if (last < from || first > to || Math.sqrt((a - x) ** 2 + (b - z) ** 2) - reach > most) continue
    for (const p of list) {
      if (p.s < from || p.s > to) continue
      const d = (p.x - x) ** 2 + (p.z - z) ** 2
      if (d < best) {
        best = d
        at = p
      }
    }
  }
  const n = Math.cos(at.a) * (x - at.x) + Math.sin(at.a) * (z - at.z)
  return { s: at.s, n, d: Math.sqrt(best), y: at.y }
}

// Cuts a stretch into slices that never span the lip or the landing of a jump.
// Each comes with its places along the lane and the jump it crosses, if any.
export function* slices(start, end, stride) {
  const cuts = [start]
  for (const { lip, gap } of jumps) for (const c of [lip, lip + gap]) if (c > start && c < end) cuts.push(c)
  cuts.push(end)
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i]
    const count = Math.max(1, Math.round((b - a) / stride))
    // Look just inside the slice, where the ground of this side of the lip is.
    yield {
      row: Array.from({ length: count + 1 }, (_, j) => clamp(a + ((b - a) * j) / count, a + 0.001, b - 0.001)),
      jump: gapAt((a + b) / 2),
    }
  }
}
