// Decides how much water, sparks and dust each frame throws. The GPU moves the
// particles; this side only hands out slots in their ring-shaped pool.
export const WATER = 0,
  SPARK = 1,
  DUST = 2,
  CRUMB = 3

// Particles for a full-strength hit, and the most one frame may respawn.
const burst = [1300, 180, 170, 34]
const share = [0.45, 0.25, 0.2, 0.05]

export class Spray {
  constructor(size, amount = 1) {
    this.size = size
    this.amount = amount
    this.next = 0
    this.due = [0, 0, 0, 0]
  }
  hit(kind, strength) {
    this.due[kind] += burst[kind] * strength * this.amount
  }
  // Steady sources in particles per second: a wet tyre, a grip dragging along
  // the wall, and grit shaken out of the stairs or thrown by a tyre that slides
  // wide in a bend, as long as there is room for it beside the bike. A crash
  // stops them all.
  step(dt, r, riding = true) {
    const pace = Math.min(r.v / 16, 1.3)
    const rates = r.flight || !riding
      ? [0, 0, 0, 0]
      : [
          (r.wet === 1 ? 3200 : r.wet > 0.5 ? 520 * r.wet : 0) * pace,
          r.clearance < 0.004 ? 480 * pace : 0,
          (r.stairs ? 130 * pace : 0) + 800 * pace * Math.max(0, r.wide - 0.25) * Math.min(1, 2 * r.clearance),
          0,
        ]
    return this.due.map((waiting, kind) => {
      const due = waiting + rates[kind] * dt * this.amount
      const count = Math.min(Math.floor(due), Math.floor(this.size * share[kind]))
      this.due[kind] = Math.min(due - count, this.size)
      const start = this.next
      this.next = (start + count) % this.size
      return { start, count }
    })
  }
}
