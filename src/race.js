// Course station s runs downhill in metres. Lateral coordinates are relative
// to the centreline. Up is +Y and the city extends toward -Z.
export const length = 1800
export const edge = 5.35
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const tau = 2 * Math.PI
export const elevation = (s) => -0.15 * s - 3.4 * Math.sin((tau * s) / 225) - 0.44 * Math.sin((tau * s) / 90)
export const grade = (s) => (elevation(s - 0.2) - elevation(s + 0.2)) / 0.4
export const center = (s) => 13 * Math.sin((s - 72) / 60) + 7 * Math.sin((s + 4) / 35) + 3 * Math.cos(s / 21)
export const bearing = (s) => (center(s + 0.2) - center(s - 0.2)) / 0.4
export const curvature = (s) => (bearing(s + 0.5) - bearing(s - 0.5)) / (1 + bearing(s) ** 2)
export const ramps = [
  [106, 0],
  [274, -2.55],
  [443, 2.65],
  [609, 0],
  [771, 2.6],
  [962, -2.65],
  [1135, 0],
  [1316, 2.6],
  [1480, -2.6],
  [1661, 0],
].map(([s, x]) => ({ s, x, width: 2.75 }))
export const rampLength = 5
export const barricades = [
  [115, 0],
  [184, -3.5, 3.9],
  [231, 1.2, 4.4],
  [283, -2.55],
  [350, 3.25, 4.5],
  [395, -2, 4.6],
  [452, 2.65],
  [516, 0, 3.5],
  [574, 3, 4.7],
  [618, 0],
  [685, -3, 4.8],
  [728, 0.8, 4],
  [780, 2.6],
  [855, 2, 5],
  [908, -0.2, 3.6],
  [971, -2.65],
  [1038, -3, 5],
  [1081, 2.9, 5],
  [1144, 0],
  [1211, 3.1, 4.8],
  [1265, -1.6, 4],
  [1325, 2.6],
  [1386, 2.7, 5.3],
  [1433, 0.2, 4.3],
  [1489, -2.6],
  [1555, -2.8, 5],
  [1607, 3, 4.9],
  [1670, 0],
  [1730, -3.4, 4],
  [1730, 3.4, 4],
].map(([s, x, width = 2.7]) => ({ s, x, width }))
const lines = [3.7, -3.7, 1.9, -1.9, 0]
export const kits = [0x03bdd2, 0xe6e4de, 0x246dff, 0xfcb512, 0xdb2447]
const startRider = (s, x, id) => ({
  s,
  x,
  id,
  v: 0,
  vx: 0,
  air: 0,
  vy: 0,
  lean: 0,
  phase: id,
  pitch: 0,
  pedal: false,
  travel: 0,
  finish: 0,
  contact: 0,
  bounce: 0,
  hopTimer: 0,
})
export const formatTime = (secs) => {
  const ms = Math.round(secs * 1000)
  const pad = (n, w = 2) => String(n).padStart(w, '0')
  return pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60) + '.' + pad(ms % 1000, 3)
}

export class Race {
  constructor(onEvent = () => {}) {
    this.emit = onEvent
    this.player = startRider(0, 0, 0)
    this.rivals = lines.map((x, i) => startRider([3, 3, 6, 6, 9][i], x, i + 1))
    this.time = 0
    this.jumps = 0
    this.splits = []
    this.maxSpeed = 0
    this.hits = 0
    this.jumpHeld = false
  }
  get rank() {
    return (
      1 +
      this.rivals.filter((r) =>
        r.finish ? !this.player.finish || r.finish < this.player.finish : r.s > this.player.s,
      ).length
    )
  }
  tick(dt, control) {
    const p = this.player
    if (p.finish) return
    for (const r of this.rivals) {
      if (r.finish) {
        r.s += r.v * dt
        continue
      }
      const i = r.id - 1
      const lane = lines[i] + Math.sin(r.s * 0.036 + i) * 0.48
      let target = clamp(lane, -4.55, 4.55)
      const danger = barricades.find(
        (b) => b.s > r.s - 1 && b.s < r.s + 34 && Math.abs(target - b.x) < b.width / 2 + 0.7,
      )
      if (danger) {
        const side = danger.x > 1.2 || (danger.x >= -1.2 && lane < danger.x) ? -1 : 1
        target = danger.x + side * (danger.width / 2 + 0.95 + i * 0.21)
      }
      if (Math.abs(r.s - p.s) < 3.5 && Math.abs(target - p.x) < 1) target += r.x > p.x ? 1 : -1
      for (const other of this.rivals) {
        if (other.s > r.s && other.s - r.s < 2 && Math.abs(other.x - target) < 0.85)
          target += r.x > other.x ? 0.91 : -0.91
      }
      const turn = clamp((clamp(target, -4.9, 4.9) - r.x) * 0.86, -1, 1)
      const pace = 0.41 + i * 0.109 + 0.08 * Math.sin(this.time * 0.7 + i)
      this.advance(r, dt, turn, pace, 0, false)
    }
    const steer = Number(!!control.right) - Number(!!control.left)
    this.advance(p, dt, steer, control.pedal ? 1 : 0, control.brake ? 1 : 0, control.jump && !this.jumpHeld)
    this.jumpHeld = !!control.jump
    for (const r of this.rivals) {
      if (Math.abs(r.s - p.s) > 1.25 || Math.abs(r.air - p.air) > 0.83) continue
      const gap = Math.abs(r.x - p.x)
      if (gap < 0.69) {
        const dir = p.x > r.x ? 1 : -1
        p.x = clamp(p.x + dir * (0.69 - gap) * 0.45, -edge, edge)
        r.x -= dir * (0.69 - gap) * 0.55
        p.vx += dir * 0.5
        if (p.v > r.v + 1 && p.contact <= 0) {
          p.v *= 0.93
          p.contact = 0.45
          this.emit('bump')
        }
      }
    }
    this.maxSpeed = Math.max(this.maxSpeed, p.v)
    this.time = p.finish || this.time + dt
    if (this.splits.length < 2 && p.s >= 600 * (this.splits.length + 1)) {
      this.splits.push(this.time)
      this.emit('split')
    }
  }
  advance(r, dt, turn, power, brake, jump) {
    const human = !r.id
    r.contact -= dt
    r.hopTimer -= dt
    const old = r.s
    const slope = grade(old)
    const curve = curvature(old)
    const grounded = r.air <= 0
    const drive = power * (1.07 + 3.9 * Math.exp(-r.v * 0.2))
    const gravity = (9.81 * slope) / Math.sqrt(1 + slope * slope)
    const drag = 0.199 + 0.00435 * r.v * r.v
    const resistance = Math.abs(turn) * 0.37 + Math.abs(curve) * r.v * r.v * (human ? 0.053 : 0.078)
    r.v = clamp(r.v + dt * (gravity - drag + (grounded ? drive - brake * 10 - resistance : 0)), 0, 29.5)
    const steering = Math.min(1, r.v / 5)
    const lateral = turn * steering * (4.4 + r.v * 0.15)
    const drift = human ? curve * r.v * r.v * 0.43 : 0
    r.vx += dt * ((lateral - r.vx) * (grounded ? 4.8 : 1.5) - drift)
    r.x += r.vx * dt
    const tilt = clamp(-turn * steering * 0.43 - curve * r.v * r.v * 0.048, -0.68, 0.68)
    r.lean += (tilt - r.lean) * (1 - Math.exp(-7 * dt))
    if (Math.abs(r.x) > edge) {
      if (human && r.contact <= 0 && Math.abs(r.vx) > 2.5) {
        r.v *= 0.78
        this.emit('bump')
        r.contact = 0.7
      }
      r.vx = -Math.sign(r.x) * 1.4
      r.x = clamp(r.x, -edge, edge)
      r.v *= 1 - 2 * dt
    }
    const ds = (r.v * dt) / Math.sqrt(1 + bearing(old) ** 2 + slope * slope)
    r.s += ds
    r.travel += r.v * dt
    r.pedal = grounded && power > 0 && !brake
    if (r.pedal) r.phase += dt * Math.min(11, 2 + r.v * 0.59)
    r.bounce *= Math.exp(-10 * dt)
    let onRamp = false
    if (grounded && jump && r.hopTimer <= 0) {
      r.vy = 4.6
      r.hopTimer = 1.14
      this.jumps++
      this.emit('jump')
    }
    for (const ramp of ramps) {
      if (Math.abs(r.x - ramp.x) > ramp.width * 0.5 || r.s < ramp.s - rampLength || old > ramp.s) continue
      const t = clamp(1 + (r.s - ramp.s) / rampLength, 0, 1)
      if (r.air > t * 0.95 + 0.12) continue
      onRamp = true
      r.air = t * 0.95
      r.pitch = 0.19
      if (r.s >= ramp.s) {
        r.vy = 3.2 + r.v * 0.095
        if (human) {
          this.jumps++
          this.emit('jump')
        }
      }
    }
    if (!onRamp && (r.air > 0 || r.vy > 0)) {
      r.vy -= 9.81 * dt
      r.air += r.vy * dt
      r.pitch = r.vy * 0.032
      if (r.air <= 0) {
        r.air = r.vy = 0
        r.bounce = 1
        if (human) this.emit('land')
      }
    } else if (!onRamp) r.pitch *= Math.exp(-9 * dt)
    for (const b of barricades) {
      if (old < b.s - 0.45 && r.s >= b.s - 0.45 && Math.abs(r.x - b.x) < b.width / 2 + 0.23 && r.air < 0.84) {
        r.v *= 0.48
        r.contact = 0.56
        r.vx = (r.x > b.x ? 1 : -1) * 3
        r.bounce = 1
        if (human) {
          this.hits++
          this.emit('crash')
        }
      }
    }
    if (r.s >= length) {
      r.finish = this.time + (dt * (length - old)) / ds
      r.s = length
    }
  }
}
