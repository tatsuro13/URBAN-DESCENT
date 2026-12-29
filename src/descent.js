import { porto } from './courses/porto.js'
import { ease, halfBar, frontWheel } from './course.js'
import { clamp } from './utils.js'

const gaze = (course, s, pitch) =>
  -0.205 + course.pitchAt(s + 1.6, 4) * 0.64 + clamp(pitch, -0.54, 0.115) * 0.28

// Seconds from the line until the bike stands. At 135 km/h that takes 32 m of the run-out.
const rollOut = 1.7

// A bend has to be ridden: it pulls outwards with curve · v², and at this pull (in m/s²) it
// takes the bars turned all the way.
export const grip = 32
// How far the bike turns across the lane, in radians, for all that the bars can give:
// outwards when that is missing in a bend, and to the side of the rider when it is too much.
// The help softens a hand that turns too far, but it turns the bars for nobody.
const wide = 0.3,
  swerve = 0.25,
  helped = 0.15
// Seconds that a rider may scrape along the outside of a bend before turning the bars.
const mercy = 0.45

export class Descent {
  constructor(emit = () => {}, assist = true, start = 0, { course = porto, natas = false } = {}) {
    const { gates, sections } = course
    if (start !== 0 && !gates.includes(start)) throw new RangeError('Unknown start gate')
    this.course = course
    this.firstGate = gates.indexOf(start) + 1
    this.emit = emit
    this.assist = assist
    this.time = this.maxSpeed = this.jumps = this.falls = this.longestAir = 0
    // Seconds since the line, where the clock of the race stands.
    this.after = 0
    this.passedClose = new Set()
    this.splits = []
    // Times per section. One that was joined halfway has no time of its own.
    this.sections = []
    this.section = sections.findLastIndex(({ at }) => start >= at)
    this.sectionStart = sections[this.section].at === start ? 0 : null
    this.basket = natas ? { taken: new Uint8Array(course.natas.length), next: 0, count: 0, boxes: 0 } : null
    this.restartAt(start)
  }
  get closeCalls() {
    return this.passedClose.size
  }
  // Over the line, and the bike has come to a stop.
  get still() {
    return this.player.finish > 0 && !this.player.v
  }
  restartAt(s) {
    const { route, pitchAt, entry } = this.course
    const p = route(s)
    this.player = {
      s,
      x: 0,
      y: p.y,
      v: s > 0 ? entry(s) : 0,
      angle: 0,
      vx: 0,
      vy: 0,
      lean: 0,
      steer: 0,
      // The curve that the bike follows, and the share of the bend that nobody steers.
      arc: 0,
      wide: 0,
      travel: 0,
      pedal: false,
      air: 0,
      flight: false,
      flightTime: 0,
      launch: null,
      tuck: 0,
      shoulder: 0,
      finish: 0,
      pitch: pitchAt(s),
      lookPitch: gaze(this.course, s, pitchAt(s)),
      airborneBlend: 0,
      bounce: 0,
      stairs: false,
      brake: false,
      load: 0,
      rush: 0,
      passage: 0,
      near: 0,
      wet: 0,
      clearance: p.w - halfBar,
      kick: 0,
      strikeSide: 0,
      compression: 0,
      forkRate: 0,
      wallSide: 0,
      enclosed: false,
    }
    this.lastStrike = -1
    this.lastSkim = -1
    this.failure = ''
    // After a fall, what was missed since the gate is there for another try.
    if (this.basket) this.basket.next = Math.max(0, this.course.natas.findIndex((n) => n.s > s))
  }
  finishSection() {
    const { target } = this.course.sections[this.section]
    const time = this.sectionStart === null ? null : this.time - this.sectionStart
    this.sections[this.section] = { time, hit: time !== null && time <= target }
    this.sectionStart = this.time
    this.emit('section', this.section++)
  }
  // The rider eats whatever comes within reach of the bars.
  eat(r) {
    const { natas } = this.course
    const basket = this.basket
    while (basket.next < natas.length && natas[basket.next].s <= r.s + 0.55) {
      const i = basket.next++
      const { x, y, box } = natas[i]
      if (basket.taken[i] || Math.abs(r.x - x) > 0.36 || Math.abs(r.y + 0.9 - y) > 1.1) continue
      basket.taken[i] = 1
      basket.count++
      this.emit('nata', i)
      const first = box * 6
      if (basket.taken.subarray(first, first + 6).every(Boolean)) {
        basket.boxes++
        this.emit('box', box)
      }
    }
  }
  recover() {
    if (!this.failure) return
    // Keep the clock running with a fixed recovery cost, never skip a gate.
    this.time += 3
    this.restartAt(this.course.gates[this.firstGate + this.splits.length - 1] || 0)
  }
  // Why the bike met the wall on this side. On the outside of a bend the bars were turned
  // too late or not at all, unless the bend took more than they have.
  blame(side, need) {
    const { steer } = this.player
    if (need * side > -0.1) return steer * side > 0.1 ? 'ハンドルの切りすぎ' : '壁に衝突'
    return steer * side < -0.3 && Math.abs(need) > 0.95 ? 'スピードの出しすぎ' : 'カーブの外側に衝突'
  }
  fail(reason) {
    this.failure = reason
    this.falls++
    this.emit('fall')
  }
  tick(dt, input) {
    const r = this.player
    if (this.failure || this.still) return
    // Behind the line the rider does nothing but brake, and nothing counts any more.
    const over = r.finish > 0
    if (over) input = { brake: true }
    const { finishLine, gates, puddles, route, curve, pitchAt, gradient, stair, plaza, tunnel, gapAt } = this.course
    const { s, x, v } = r
    const pos = route(s)
    const turn = curve(s)
    const steer = clamp(+!!input.right - +!!input.left + (input.drag || 0), -1, 1)
    const ground = !r.flight
    const dtSpeed = Math.min(v / 3, 1)
    // Look ahead for braking distance. Even with assist enabled the rider has
    // to choose a line and carry speed over the gaps.
    const sprint = this.course.sprint(s)
    const limit = sprint ? 39 : 30
    let safe = limit
    if (this.assist) {
      for (let d = 0; d < 28; d += 2) {
        const radius = 1 / (Math.abs(curve(s + d)) + 0.0001)
        safe = Math.min(safe, Math.sqrt(22 * radius + 20 * d))
      }
    }
    r.steer += (steer - r.steer) * (1 - Math.exp(-dt * 10))
    const braking = input.brake ? 1 : clamp((v - safe) / 1.8, 0, 0.92)
    r.brake = ground && braking > 0.17
    r.load += (Number(r.brake) - r.load) * (1 - Math.exp(-dt * 9))
    r.pedal = ground && !!input.pedal && !r.brake
    r.stairs = ground && stair(s)
    // What the bend takes of the bars, and how much of that the rider gives. Behind the line
    // the bike finds its way alone.
    const need = (turn * v * v) / grip
    const give = over ? need : r.steer
    const share = need ? clamp(give / need, 0, 1) : 0
    const held = need * share
    const drift = (give - held) * (this.assist ? helped : swerve) - (need - held) * wide
    r.arc = turn * share
    r.wide = ground ? Math.abs(need - held) : 0
    const power = r.pedal ? Math.min(8.4, 42 / (v + 1)) : 0
    const rolling = 0.18 + (r.stairs ? 0.35 : 0.02) + 2.5 * Math.abs(drift)
    const slope = gradient(s)
    const accel = (9.81 * slope) / Math.hypot(slope, 1) + power - rolling - braking * 15.5
    const drag = this.course.drag(s)
    r.v = clamp(v + dt * ((ground ? accel : 0) - drag * v * v), 0, limit)
    if (over) r.v = Math.max(0, v - (dt * this.pace) / rollOut)
    if (ground && slope < -0.02 && r.v < 0.15 && !r.brake) return this.fail('飛距離不足')
    // The heading against the direction of the lane. Small inputs in an alley steer in
    // centimetres rather than whole lanes, and airborne steering cannot change the path.
    const tight = clamp((1.42 - pos.w) / 0.83, 0, 1)
    const centre = clamp(x * (0.06 + 0.06 * tight), -0.2, 0.2)
    const desired = drift * (1 - 0.65 * tight) - centre
    if (ground) r.angle += (desired - r.angle) * (1 - Math.exp(-dt * 10))
    const ds =
      (r.v * dt * Math.cos(r.angle)) / (ground ? Math.hypot(slope, 1) : 1) / Math.max(0.72, 1 - x * turn)
    r.s += ds
    const next = route(r.s)
    if (!ground) r.angle -= next.a - pos.a
    r.angle = clamp(r.angle, -0.84, 0.84)
    r.vx = Math.sin(r.angle) * r.v
    r.x += r.vx * dt
    r.travel += r.v * dt
    const lean = clamp(-0.4 * r.steer * dtSpeed - r.arc * v * v * 0.031, -0.61, 0.61)
    r.lean += (lean - r.lean) * (1 - Math.exp(-dt * 8))
    // The torso follows the bike with a delay. Keep this at the physics rate.
    r.shoulder += (r.lean - r.shoulder) * (1 - Math.exp(-dt * 5.4))
    const tuck = ground && !r.brake ? ease((r.v - 8) / 20) : 0
    r.tuck += (tuck - r.tuck) * (1 - Math.exp(-dt * 6))
    r.bounce *= Math.exp(-dt * 13)
    r.kick *= Math.exp(-dt * 13)
    // Damped spring with a finite stroke, driven by normal landing speed.
    r.forkRate += (-570 * r.compression - 26 * r.forkRate) * dt
    r.compression = clamp(r.compression + r.forkRate * dt, -0.04, 0.16)
    r.rush += (clamp((r.v - 3) / 30, 0, 1) - r.rush) * (1 - Math.exp(-dt * 4))
    r.near *= Math.exp(-dt * 5)
    r.enclosed = tunnel(r.s)
    r.passage = plaza(r.s) ? 1 : 0
    const jump = gapAt(r.s)
    if (!r.flight && jump) {
      r.flight = true
      r.launch = jump
      r.flightTime = 0
      const launch = Math.atan(jump.rise / 3)
      r.vy = r.v * Math.sin(launch)
      r.v *= Math.cos(launch)
      // The ramp straightens the bike a little.
      r.angle /= 2
      r.y = route(jump.lip).y
      this.jumps++
      this.emit('jump')
    }
    if (r.flight) {
      const flightStep = ground ? dt * clamp((r.s - jump.lip) / ds, 0, 1) : dt
      r.flightTime += flightStep
      r.y += flightStep * (r.vy - 0.5 * 9.81 * flightStep)
      r.vy -= 9.81 * flightStep
      r.air = Math.max(r.y - next.y, 0.01)
      const crossing = jump || gapAt(s)
      if (crossing && r.y < route(crossing.lip + crossing.gap).y - 0.055) return this.fail('飛距離不足')
      if (!jump && r.y <= next.y) {
        r.flight = false
        const closing = Math.max(0.1, -r.vy - r.v * gradient(r.s))
        r.bounce = clamp(closing / 5, 0.42, 1.35)
        r.forkRate = clamp(closing * 1.06, 1.6, 6.8)
        r.v = Math.min(limit, Math.hypot(r.v, r.vy) * 0.975)
        this.longestAir = Math.max(this.longestAir, r.flightTime)
        r.vy = 0
        this.emit('land')
      }
    }
    if (!r.flight) {
      r.y = next.y
      r.air = 0
    }
    const pitch = r.flight ? Math.atan2(r.vy, r.v) : pitchAt(r.s, 0.8)
    r.pitch += (pitch - r.pitch) * (1 - Math.exp(-dt * (r.flight ? 21 : 14)))
    // Evolve head and wrist motion at the physics rate so neither camera
    // jumps between poses on the frame the tyres meet the landing.
    const aim = r.flight ? -0.19 + clamp(r.pitch, -0.78, 0.28) * 0.63 : gaze(this.course, r.s, r.pitch)
    r.lookPitch += (aim - r.lookPitch) * (1 - Math.exp(-dt * 10))
    r.airborneBlend += (Number(r.flight) - r.airborneBlend) * (1 - Math.exp(-dt * 12))
    const maxX = next.w - halfBar
    r.clearance = Math.max(0, maxX - Math.abs(r.x))
    r.wallSide = Math.sign(r.x)
    if (Math.abs(r.x) > maxX) {
      const side = r.wallSide
      const speed = Math.max(0, side * r.vx + (pos.w - next.w) / dt)
      r.x = side * maxX
      r.strikeSide = side
      if (r.flight) return this.fail('着地コースを外れました')
      const since = this.time - this.lastStrike
      const asleep = -side * need > 0.15 && -side * r.steer < 0.1 && since > mercy && since <= 0.6
      if (!over && (speed > 4.2 || asleep)) return this.fail(this.blame(side, need))
      // One impact throws the bike off the wall. If it comes straight back it slides along,
      // and the wall does no more than hold it back.
      if (since > 0.6) {
        r.angle = -side * Math.min(0.085, 0.023 + speed * 0.012)
        r.x -= side * 0.018
        r.v *= clamp(0.91 - speed * 0.039, 0.74, 0.91)
        r.kick = clamp(0.47 + speed * 0.23, 0.5, 1.2)
        this.lastStrike = this.time
        this.emit('bump', side)
      } else {
        r.angle = 0
        r.v *= Math.exp(-dt / 5)
      }
    } else if (
      r.clearance < 0.14 &&
      r.v > 13 &&
      !r.flight &&
      !over &&
      this.time - this.lastStrike > 0.5 &&
      this.time - this.lastSkim > 0.78
    ) {
      this.lastSkim = this.time
      r.near = 1
      this.passedClose.add(Math.floor(r.s / 20))
      this.emit('pass', r.wallSide)
    }
    // The tyre stays wet for a moment after the water, so it keeps throwing drops.
    const tyre = r.s + frontWheel
    const pool =
      !r.flight && puddles.find((p) => ((tyre - p.s) / p.length) ** 2 + ((r.x - p.x) / p.width) ** 2 < 1)
    if (pool && r.wet < 1) this.emit('splash', pool.x < r.x ? -1 : 1)
    r.wet = pool ? 1 : r.wet * Math.exp(-dt * 2.4)
    if (over) {
      this.after += dt
      return
    }
    if (this.basket) this.eat(r)
    this.time += dt
    this.maxSpeed = Math.max(this.maxSpeed, r.v)
    if (r.s >= gates[this.firstGate + this.splits.length]) {
      this.splits.push(this.time)
      this.emit('split')
    }
    const { sections } = this.course
    if (this.section + 1 < sections.length && r.s >= sections[this.section + 1].at) this.finishSection()
    if (r.s >= finishLine) {
      r.finish = this.time -= (dt * (r.s - finishLine)) / ds
      r.s = finishLine
      this.pace = r.v
      this.finishSection()
      this.emit('finish')
    }
  }
}
