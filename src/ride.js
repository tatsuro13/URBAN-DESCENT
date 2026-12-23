import { bridge, plaza, river, tunnels, route } from './descent.js'
import { clamp } from './utils.js'

function smooth(a, b, x) {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

// One exposure for the valley, bike and rider. Blend across each portal,
// including the approach so that the lamp is already on at the entrance.
export function lightAt(s) {
  let tunnel = 0
  for (const [a, b] of tunnels) tunnel = Math.max(tunnel, smooth(a - 4, a + 6, s) * smooth(b + 3, b - 7, s))
  const dusk = smooth(1400, 2180, s)
  const sky = smooth(0.64, 1.65, route(s).w)
  const shade = 1 - (bridge(s) || river(s) || plaza(s) || s < 16 ? 1 : sky)
  return { tunnel, dusk, shade }
}

// Body motion is sampled from physics, never from the draw rate. The rider
// first pulls the bike up, then extends the arms to meet the landing slope.
export function pose(r, motion) {
  const air = r.airborneBlend
  const pull = air * (1 - smooth(0.28, 0.84, r.flightTime))
  const reach = air * smooth(0.38, 1, r.flightTime)
  const spring = clamp(r.compression / 0.14, -0.3, 1)
  const push = r.load * 0.62 + spring + r.kick * 0.25
  const k = motion ? 1 : 0
  return {
    pull: pull * k,
    reach: reach * k,
    push: push * k,
    lean: (0.62 * r.lean + 0.38 * r.shoulder) * k,
    tuck: r.tuck * k,
    bank: (r.shoulder * 0.55 + r.lean * 0.18 - 0.14 * r.strikeSide * r.kick) * k,
    fov: (r.rush * 16 + r.near * 2.4 + air * 3 - push * 5 - r.kick * 3) * k,
  }
}
