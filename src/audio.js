import { callsOf } from './calls.js'

// Wind, tread, brake rub and a freewheel ratchet synthesized at runtime.
export class Sound {
  constructor() {
    this.enabled = true
    this.passed = 0
  }
  unlock() {
    if (!this.enabled || !window.AudioContext) return
    if (this.ctx) {
      this.ctx.resume().catch(() => {})
      return
    }
    const a = (this.ctx = new AudioContext())
    this.out = a.createGain()
    this.out.gain.value = 0.6
    this.out.connect(a.destination)
    const sample = a.createBuffer(1, 2 * a.sampleRate, a.sampleRate)
    const data = sample.getChannelData(0)
    for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1
    const noise = (type, hz, output = this.out) => {
      const source = a.createBufferSource(),
        filter = a.createBiquadFilter(),
        level = a.createGain()
      source.loop = true
      source.buffer = sample
      filter.type = type
      filter.frequency.value = hz
      level.gain.value = 0
      source.connect(filter).connect(level).connect(output)
      source.start()
      return { filter, level: level.gain, source }
    }
    this.wind = noise('lowpass', 600)
    this.wheel = noise('bandpass', 135)
    this.skid = noise('bandpass', 2100)
    this.thud = noise('lowpass', 380)
    this.pan = a.createStereoPanner()
    this.pan.connect(this.out)
    this.swoosh = noise('bandpass', 1200, this.pan)
    this.grind = noise('highpass', 2200, this.pan)
    this.grind.filter.Q.value = 0.6
    this.spray = noise('bandpass', 2600, this.pan)
    this.spray.filter.Q.value = 0.5
    this.reflections = noise('bandpass', 315)
    this.crowd = noise('bandpass', 900)
    this.crowd.filter.Q.value = 3.1
    this.swoosh.filter.Q.value = 0.62
    this.ratchet = noise('bandpass', 3900)
    const click = a.createBuffer(1, 2400, a.sampleRate)
    const pulse = click.getChannelData(0)
    for (let i = 0; i < 100; i++) pulse[i] = Math.random() - 0.5
    this.ratchet.source.stop()
    this.chain = a.createBufferSource()
    this.chain.loop = true
    this.chain.buffer = click
    this.chain.connect(this.ratchet.filter)
    this.chain.start()
    // Three stair edges per metre. Loop a damped impact at the wheel rate
    // rather than scheduling individual hits on the animation thread.
    const tread = a.createBuffer(1, Math.round(a.sampleRate / 30), a.sampleRate)
    const step = tread.getChannelData(0)
    for (let i = 0; i < step.length; i++) {
      const t = i / a.sampleRate
      const hit = Math.sin(2 * Math.PI * t * (148 - 1100 * t)) + (Math.random() - 0.5) * 0.38
      step[i] = hit * Math.exp(-t * 160) * Math.min(t * 1200, 1)
    }
    this.stairs = a.createBufferSource()
    this.stairs.buffer = tread
    this.stairs.loop = true
    this.rumble = a.createGain()
    this.rumble.gain.value = 0
    this.stairs.connect(this.rumble).connect(this.out)
    this.stairs.start()
    // What the place itself has to say falls silent with the ride.
    this.around = a.createGain()
    this.around.connect(this.out)
    this.call = callsOf(a, sample, this.around)
    a.resume().catch(() => {})
  }
  set(value) {
    this.enabled = value
    if (this.ctx)
      this.ctx.state !== 'closed' &&
        this.out.gain.setTargetAtTime(value ? 0.6 : 0, this.ctx.currentTime, 0.025)
  }
  tone(freq, duration = 0.12, volume = 0.16, delay = 0) {
    if (!this.ctx || !this.enabled) return
    const a = this.ctx,
      t = a.currentTime + delay
    const o = a.createOscillator(),
      g = a.createGain()
    o.type = 'sine'
    o.frequency.value = freq
    o.connect(g).connect(this.out)
    g.gain.setValueAtTime(0.001, t)
    g.gain.exponentialRampToValueAtTime(volume, t + 0.007)
    g.gain.exponentialRampToValueAtTime(0.001, t + duration)
    o.start(t)
    o.stop(t + duration + 0.01)
  }
  // The air horn at the start of a race: two reeds a third apart, which rise to their note
  // as the air comes and sag as it runs out.
  horn() {
    if (!this.ctx || !this.enabled) return
    const a = this.ctx,
      t = a.currentTime
    const bell = a.createBiquadFilter(),
      level = a.createGain()
    bell.type = 'lowpass'
    bell.frequency.setValueAtTime(700, t)
    bell.frequency.exponentialRampToValueAtTime(3000, t + 0.05)
    bell.frequency.exponentialRampToValueAtTime(600, t + 0.62)
    level.gain.setValueAtTime(0.001, t)
    level.gain.exponentialRampToValueAtTime(0.14, t + 0.02)
    level.gain.setValueAtTime(0.14, t + 0.4)
    level.gain.exponentialRampToValueAtTime(0.001, t + 0.64)
    bell.connect(level).connect(this.out)
    for (const hz of [392, 494]) {
      const reed = a.createOscillator()
      reed.type = 'sawtooth'
      reed.frequency.setValueAtTime(hz * 0.92, t)
      reed.frequency.exponentialRampToValueAtTime(hz, t + 0.035)
      reed.frequency.setValueAtTime(hz, t + 0.4)
      reed.frequency.exponentialRampToValueAtTime(hz * 0.88, t + 0.64)
      reed.connect(bell)
      reed.start(t)
      reed.stop(t + 0.65)
    }
  }
  impact(strength) {
    if (!this.ctx || !this.enabled) return
    const t = this.ctx.currentTime
    this.thud.level.cancelScheduledValues(t)
    this.thud.level.setValueAtTime(strength, t)
    this.thud.level.exponentialRampToValueAtTime(0.001, t + 0.27)
    const bass = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    bass.frequency.setValueAtTime(114, t)
    bass.frequency.exponentialRampToValueAtTime(38, t + 0.21)
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.exponentialRampToValueAtTime(0.21 * strength, t + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35)
    bass.connect(gain).connect(this.out)
    bass.start(t)
    bass.stop(t + 0.36)
  }
  strike(side, strength, hard) {
    if (!this.ctx || !this.enabled) return
    const t = this.ctx.currentTime
    this.impact(hard ? 2.6 : 1.28 + strength * 0.7)
    this.pan.pan.setValueAtTime(side * 0.8, t)
    const { level, filter } = this.grind
    level.cancelScheduledValues(t)
    filter.frequency.cancelScheduledValues(t)
    filter.frequency.setValueAtTime(3800, t)
    filter.frequency.exponentialRampToValueAtTime(860, t + 0.14)
    level.setValueAtTime(0.24 * strength, t)
    level.exponentialRampToValueAtTime(0.042, t + 0.048)
    level.exponentialRampToValueAtTime(0.16 * strength, t + 0.066)
    level.exponentialRampToValueAtTime(0.001, t + (hard ? 0.43 : 0.24))
    this.tone(335, 0.072, 0.18 * strength)
    this.tone(122, 0.14, 0.24 * strength, 0.034)
    if (hard) this.tone(53, 0.38, 0.32, 0.072)
  }
  // Each nata of a box sounds one step higher. The full box closes the phrase.
  nata(step) {
    const hz = 587 * 2 ** ([0, 2, 4, 7, 9, 12][step] / 12)
    this.tone(hz, 0.13, 0.13)
    this.tone(hz * 2, 0.09, 0.05, 0.018)
  }
  box() {
    for (const [i, hz] of [880, 1175, 1480].entries()) this.tone(hz, 0.34, 0.1, 0.07 + i * 0.055)
  }
  // A slap of water, then the hiss of drops thrown off the tyre.
  splash(side, strength) {
    if (!this.ctx || !this.enabled) return
    const t = this.ctx.currentTime
    this.pan.pan.setValueAtTime(side * 0.3, t)
    const { level, filter } = this.spray
    level.cancelScheduledValues(t)
    level.setValueAtTime(0.001, t)
    level.exponentialRampToValueAtTime(0.5 * strength, t + 0.016)
    level.exponentialRampToValueAtTime(0.13 * strength, t + 0.13)
    level.exponentialRampToValueAtTime(0.001, t + 0.5)
    filter.frequency.cancelScheduledValues(t)
    filter.frequency.setValueAtTime(1150, t)
    filter.frequency.exponentialRampToValueAtTime(4600, t + 0.2)
    this.tone(168, 0.09, 0.17 * strength)
  }
  flyby(side, strength, v) {
    if (!this.ctx || !this.enabled) return
    const t = this.ctx.currentTime
    this.pan.pan.setValueAtTime(side * 0.85, t)
    const { level, filter } = this.swoosh
    level.cancelScheduledValues(t)
    level.setValueAtTime(0.001, t)
    level.exponentialRampToValueAtTime(0.025 + 0.48 * strength * Math.min(v / 19, 1), t + 0.019)
    level.exponentialRampToValueAtTime(0.001, t + 0.38)
    filter.frequency.setValueAtTime(1320 + v * 21, t)
    filter.frequency.exponentialRampToValueAtTime(138, t + 0.25)
  }
  // From the opening picture down to the start line: air that rises and lets go.
  dive(length) {
    if (!this.ctx || !this.enabled) return
    const t = this.ctx.currentTime
    this.pan.pan.setValueAtTime(0, t)
    const { level, filter } = this.swoosh
    level.cancelScheduledValues(t)
    level.setValueAtTime(0.001, t)
    level.exponentialRampToValueAtTime(0.4, t + length * 0.6)
    level.exponentialRampToValueAtTime(0.001, t + length * 1.1)
    filter.frequency.cancelScheduledValues(t)
    filter.frequency.setValueAtTime(230, t)
    filter.frequency.exponentialRampToValueAtTime(1450, t + length * 0.6)
    filter.frequency.exponentialRampToValueAtTime(180, t + length * 1.1)
  }
  // `calls` lists the sounds of the course: [distance, kind, side].
  update(r, brake, calls = []) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const speed = r ? Math.min(1.12, r.v / 26) : 0,
      wheels = r?.flight ? 0 : speed
    const set = (p, x) => p.setTargetAtTime(x, t, 0.12)
    const air = r?.flight
    const swell = r ? Math.sin(r.s * 0.35) * 0.07 + Math.sin(r.s * 0.93) * 0.04 : 0
    const wall = r ? Math.max(0, 1 - r.clearance / 0.55) : 0
    set(this.wind.level, speed ** 2 * (0.63 + swell + (air ? 0.05 : 0)))
    set(this.wind.filter.frequency, 180 + speed * (air ? 715 : 1290 + 495 * wall))
    set(this.reflections.level, wheels * (0.33 * wall + (r?.enclosed ? 0.65 : 0)))
    set(this.reflections.filter.frequency, 124 + speed * 295)
    // Behind the line everybody shouts, and they do not fall silent all at once.
    if (r) this.cheering = !!r.finish
    const crowd = this.cheering ? 0.3 : (0.12 + swell) * Math.min(1, speed * 2)
    this.crowd.level.setTargetAtTime(r?.finish || r?.passage ? crowd : 0, t, r || !this.cheering ? 0.12 : 0.8)
    set(this.crowd.filter.frequency, this.cheering ? 1150 : 790 + swell * 980)
    set(this.wheel.level, wheels * 0.72)
    set(this.wheel.filter.frequency, 66 + speed * 215)
    // Under the brake the tyre hisses. Where the bike runs wide in a bend it scrapes.
    const scrape = r ? Math.min(1, Math.max(0, 2 * r.wide - 0.5)) : 0
    set(this.skid.level, wheels * Math.max(brake ? 0.31 : 0, 0.46 * scrape))
    set(this.skid.filter.frequency, 2100 - 1050 * scrape)
    set(this.chain.playbackRate, 0.4 + speed * 4)
    set(this.ratchet.level, r?.pedal ? 0.035 * wheels : 0.28 * wheels)
    set(this.stairs.playbackRate, Math.max(0.48, (r?.v || 0) / 10))
    this.rumble.gain.setTargetAtTime(r?.stairs ? wheels * 0.31 : 0, t, 0.024)
    set(this.around.gain, r ? 1 : 0)
    if (!r) return
    // Only what the rider has just passed, not what a restart jumped over. A
    // context that stands still would save them all up for later.
    if (this.enabled && this.ctx.state === 'running' && r.s - this.passed < 12)
      for (const [at, kind, side] of calls) if (at > this.passed && at <= r.s) this.call(kind, side)
    this.passed = r.s
  }
}
