import { clamp, smooth } from './utils.js'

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
