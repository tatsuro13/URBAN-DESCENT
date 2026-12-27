import { hue, lerp, up } from './kit.js'
import { bead, bulb, globe } from './newyork-parts.js'
import { shine } from './newyork-light.js'
import { amberLight, blueLight, bulbLight, cone, iron, panel, redLight } from './newyork-lane.js'
import { beside, edge, point, route } from './newyork-plan.js'
import { bar, bays, laced, on, pairs, run } from './newyork-steel.js'
import { rnd } from './utils.js'

// The old swing bridge on the way down to the water. The lane runs between its
// trusses, a lamp hangs from every frame, and on top the keeper is still awake.
export const harbourRed = 0x9c4630
const first = 2738,
  long = 8,
  count = 12
const node = (i) => first + long * i
const rise = (i) => 4.7 + 2.3 * Math.sin((Math.PI * i) / count)
const frames = Array.from({ length: count - 1 }, (_, i) => i + 1)
const middle = count / 2
// The trusses stand just behind the railing.
const joint = (i, k, h) => edge(node(i), k, 0.46, h)
const crown = (i, k) => joint(i, k, rise(i))
const sideways = (s) => {
  const { a } = route(s)
  return [Math.cos(a), 0, Math.sin(a)]
}
const upright = [0, 1, 0]
const warm = [1, 0.72, 0.4]

export function bridgeLamps() {
  for (const i of frames) shine(point(node(i), 0, rise(i) - 1.35), 'bulb', 8.5, 12, 1)
}

// Two laced posts, a lattice beam above the lane and braces in the corners.
export function frame(b, s, high, fine, { n = 0.46, paint = harbourRed, foot = -0.4 } = {}) {
  const c = hue(paint)
  const across = sideways(s)
  const [l, r] = [-1, 1].map((k) => edge(s, k, n, 0))
  for (const e of [l, r]) {
    if (fine) laced(b.steel, up(e, foot), up(e, high), across, 0.36, 0.26, c)
    else bar(b.steel, up(e, foot), up(e, high), across, 0.32, 0.26, c)
  }
  const deep = 0.66
  const [p, q] = [up(l, high - deep / 2), up(r, high - deep / 2)]
  if (fine) laced(b.steel, p, q, upright, deep, 0.2, c, { pitch: 0.55, thick: 0.11 })
  else for (const h of [-0.27, 0.27]) bar(b.steel, up(p, h), up(q, h), upright, 0.11, 0.2, c)
  if (fine)
    for (const [e, g] of [
      [l, r],
      [r, l],
    ])
      bar(b.steel, up(e, high - 1.9), up(lerp(e, g, 0.24), high - deep), [-Math.sin(route(s).a), 0, Math.cos(route(s).a)], 0.1, 0.1, c)
}

export function swing(b, from, to, fine) {
  const c = hue(harbourRed)
  for (let i = 0; i < count; i++) {
    const s = node(i)
    if (s < from || s >= to) continue
    const across = sideways(s)
    for (const k of [-1, 1]) {
      // The top chord comes down to the deck at both ends.
      const [p, q] = [i ? crown(i, k) : joint(0, k, 0), i + 1 < count ? crown(i + 1, k) : joint(count, k, 0)]
      bar(b.steel, p, q, across, 0.34, 0.3, c, { name: 'plate', start: k })
      if (i && i + 1 < count) {
        const falls = i < middle
        bar(b.steel, falls ? p : joint(i, k, 0), falls ? joint(i + 1, k, 0) : q, across, 0.09, 0.17, c)
      }
      // A string of lamps along the chord.
      const n = fine ? 7 : 3
      for (let j = 0; j < n; j++) {
        const e = up(lerp(p, q, (j + 0.5) / n), -0.24)
        if (e[1] - point(s)[1] > -9) bead(b.glow, e[0] - across[0] * k * 0.12, e[1], e[2] - across[2] * k * 0.12, fine ? 0.055 : 0.1, bulbLight)
      }
    }
    if (i && i + 1 < count) for (const k of [-1, 1]) bar(b.steel, crown(i, k), crown(i + 1, -k), upright, 0.09, 0.12, c)
    if (!i) continue
    frame(b, s, rise(i), fine)
    hanging(b, s, rise(i) - 0.66, fine)
  }
  if (node(1) >= from && node(1) < to) name(b)
  if (node(middle) >= from && node(middle) < to) keeper(b, fine)
}
// A lamp on a rod below the middle of a frame.
function hanging(b, s, high, fine) {
  const p = point(s, 0, high)
  const end = up(p, -0.5)
  b.solid.tube([p, end], 0.02, hue(iron), fine ? 4 : 3)
  b.solid.tube([up(end, 0.12), up(end, 0.05), up(end, -0.08)], [0.05, 0.14, 0.34], hue(0x2e4a42), fine ? 12 : 5)
  bulb(b.glow, up(end, -0.08), 0.11, warm, fine)
  if (fine) cone(b, up(end, -0.12), 3, 1.5, warm, 0.09)
}
function name(b) {
  const s = node(1)
  const f = beside(s, 1, -route(s).w)
  panel(b, 'HARBOR GATE', f(-1.6, rise(1) - 0.68, -0.16), f(1.6, rise(1) - 0.68, -0.16), 0.71, 1.1)
}
// The keeper's cabin rides on the middle of the bridge.
function keeper(b, fine) {
  const s = node(middle)
  const { a, w } = route(s)
  const f = beside(s, 1, -w)
  const y = rise(middle) + 0.2
  const x = 1.75,
    z = 2.4,
    wall = 2.5
  b.timber.block(f(0, y, 0), [2 * x + 1.7, 0.14, 2 * z + 1.7], a, hue(0xa88a66, 0.8), 1.6)
  for (const j of [-2.4, 0, 2.4]) bar(b.steel, f(-x - 0.8, y - 0.12, j), f(x + 0.8, y - 0.12, j), upright, 0.24, 0.16, hue(harbourRed, 0.9))
  b.timber.block(f(0, y + 0.14, 0), [2 * x, wall, 2 * z], a, hue(0x6f8f7c, 0.95), 1.6)
  const pane = (p, q, n) => b.panes.face(p, q, up(q, 1.25), up(p, 1.25), [2, 2, 2], 3.7 * (40 + n) + 0.9, 0.9, 3.7 * (40 + n) + 2.5, 2.4)
  const h = y + 0.95
  for (const [n, i] of [-0.85, 0.85].entries()) {
    pane(f(i - 0.6, h, -z - 0.02), f(i + 0.6, h, -z - 0.02), n)
    pane(f(i + 0.6, h, z + 0.02), f(i - 0.6, h, z + 0.02), n + 2)
  }
  for (const [n, j] of [-1.5, 0, 1.5].entries()) {
    pane(f(-x - 0.02, h, j + 0.55), f(-x - 0.02, h, j - 0.55), n + 4)
    pane(f(x + 0.02, h, j - 0.55), f(x + 0.02, h, j + 0.55), n + 7)
  }
  const eaves = y + wall + 0.14
  const corner = (i, j) => f(i * (x + 0.45), eaves, j * (z + 0.45))
  const [front, back] = [f(0, eaves + 1.5, -z + 1.6), f(0, eaves + 1.5, z - 1.6)]
  const tin = hue(0x5f8f80, 0.8)
  b.solid.face(corner(-1, -1), corner(1, -1), front, front, tin)
  b.solid.face(corner(1, 1), corner(-1, 1), back, back, tin)
  b.solid.face(corner(1, -1), corner(1, 1), back, front, tin)
  b.solid.face(corner(-1, 1), corner(-1, -1), front, back, tin)
  b.solid.tube([front, up(front, 1.8)], 0.035, hue(iron), 4)
  globe(b.glow, ...up(front, 1.9), 0.2, redLight)
  if (!fine) return
  const rail = [f(-x - 0.8, y, -z - 0.8), f(x + 0.8, y, -z - 0.8), f(x + 0.8, y, z + 0.8), f(-x - 0.8, y, z + 0.8), f(-x - 0.8, y, -z - 0.8)]
  for (const d of [0.55, 1.05]) b.gloss.tube(rail.map((p) => up(p, d)), 0.03, hue(harbourRed), 4)
  for (const [p, q] of pairs(rail)) for (let i = 0; i < 4; i++) b.gloss.tube([lerp(p, q, i / 4), up(lerp(p, q, i / 4), 1.05)], 0.025, hue(harbourRed), 4)
}

// A riveted kerb with a line of light and an open railing of crossed irons above
// it, through which the water shows.
export function railing(b, from, to, k, { fine = true, foot = 2, paint = harbourRed } = {}) {
  const kit = b.steel
  const strip = (s, t, low, high, f, place) => run(kit, s, t, k, low, high, hue(paint, f * (0.88 + 0.26 * rnd(Math.floor(s / 4), k, 75))), place)
  for (const [s, t] of pairs(bays(from, to, fine ? 2 : 8))) {
    strip(s, t, [0, -foot], [0, -0.02], 0.7, on('plate', s, t))
    strip(s, t, [0.16, 0.33], [0.16, -foot], 0.8, on('plate', s, t, 1, 0))
    strip(s, t, [0, -0.02], [0, 0.14], 1, on('rivets', s, t))
    strip(s, t, [0, 0.14], [0, 0.33], 1, on('plate', s, t, 0.3, 0.5))
    strip(s, t, [-0.012, 0.33], [0.22, 0.34], 1.15, on('flange', s, t))
    // The handrail is worn bright.
    strip(s, t, [0, 0.9], [0, 0.97], 1.1, on('flange', s, t, 0, 0.35))
    strip(s, t, [0, 0.97], [0.13, 0.97], 1.35, on('flange', s, t, 0.2, 0.9))
    strip(s, t, [0.13, 0.97], [0.13, 0.9], 0.8, on('flange', s, t, 0, 0.35))
    strip(s, t, [0.13, 0.9], [0, 0.9], 0.5, on('flange', s, t, 0.3, 0.7))
    run(b.glow, s, t, k, [-0.02, 0.36], [-0.02, 0.405], k < 0 ? amberLight : blueLight, [0, 0, 1, 1])
    if (s > from + 0.01) bar(kit, edge(s, k, 0.065, 0.33), edge(s, k, 0.065, 0.92), sideways(s), 0.1, 0.1, hue(paint))
  }
  if (!fine) return
  const [low, high] = [0.42, 0.9]
  const gap = 0.27,
    wide = 0.036
  const c = hue(paint, 0.95)
  for (let s = Math.ceil(from / gap) * gap; s < to - 0.5; s += gap)
    for (const lean of [0, 0.46]) {
      const n = lean ? 0.05 : 0.075
      const [p, q] = [s + lean, s + 0.46 - lean]
      const face = [edge(p, k, n, low), edge(p + wide, k, n, low), edge(q + wide, k, n, high), edge(q, k, n, high)]
      kit.face(...(k < 0 ? face : [face[1], face[0], face[3], face[2]]), c, ...on('flange', s, s + 0.05, 0.3, 0.6))
    }
}
