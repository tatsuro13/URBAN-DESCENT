// Short sounds that belong to a place: a cab's horn, a train on the viaduct, a
// temple bell. Each is built from noise and a few oscillators when the rider comes by.

// Lets a value follow [seconds, value] points, counted from t.
const follow = (param, t, [[from, first], ...rest]) => {
  param.setValueAtTime(first, t + from)
  for (const [at, value] of rest) param.exponentialRampToValueAtTime(value, t + at)
}
// Silence, up to a level, held until it fades out.
const swell = (from, rise, level, fall, end) => [
  [from, 0.0001],
  [from + rise, level],
  [from + fall, level * 0.86],
  [from + end, 0.0001],
]
// A knock: at once at its level, then it dies away.
const knock = (from, level, end) => [
  [from, 0.0001],
  [from + 0.004, level],
  [from + end, 0.0001],
]
const every = (count, step, f) => Array.from({ length: count }, (_, i) => f(i * step, i))

export function callsOf(a, noise, out) {
  const voice = (to, type, hz, level) => {
    const source = a.createOscillator()
    source.type = type
    follow(source.frequency, a.currentTime, hz)
    play(source, level, to)
  }
  const air = (to, type, q, hz, level) => {
    const source = a.createBufferSource(),
      filter = a.createBiquadFilter()
    source.buffer = noise
    source.loop = true
    filter.type = type
    filter.Q.value = q
    follow(filter.frequency, a.currentTime, hz)
    play(source, level, filter, filter, to)
  }
  function play(source, level, input, output, to = input) {
    const gain = a.createGain()
    follow(gain.gain, a.currentTime, level)
    if (output) source.connect(input).connect(gain).connect(to)
    else source.connect(gain).connect(to)
    source.start(a.currentTime + level[0][0])
    source.stop(a.currentTime + level.at(-1)[0])
  }
  // Walls and distance take the edge off.
  const dull = (to, hz) => {
    const filter = a.createBiquadFilter()
    filter.frequency.value = hz
    filter.connect(to)
    return filter
  }

  const kinds = {
    // New York
    horn(to) {
      const street = dull(to, 1900)
      for (const hz of [415, 523]) {
        voice(street, 'sawtooth', [[0, hz]], swell(0, 0.014, 0.17, 0.1, 0.15))
        voice(street, 'sawtooth', [[0, hz]], swell(0.21, 0.014, 0.17, 0.3, 0.37))
      }
    },
    train(to) {
      air(to, 'lowpass', 1, [[0, 90], [1.7, 230], [3.6, 80]], swell(0, 1.5, 1.5, 2.1, 3.6))
      air(to, 'bandpass', 1.6, [[0, 700], [1.7, 1250], [3.4, 620]], swell(0.2, 1.3, 0.26, 1.9, 3.2))
      // Two axles over every joint of the rails, loudest when the cars are abreast.
      every(9, 0.33, (at) => {
        for (const pair of [0.3, 0.39]) {
          const x = at + pair
          voice(to, 'triangle', [[x, 205], [x + 0.08, 78]], knock(x, 0.6 * Math.exp(-((x - 1.7) ** 2) / 1.6), 0.1))
        }
      })
    },
    steam(to) {
      air(to, 'bandpass', 0.8, [[0, 4600], [1.3, 2500]], swell(0, 0.06, 0.46, 0.4, 1.3))
    },
    siren(to) {
      const far = dull(to, 1300)
      const wail = [[0, 610], [0.6, 1180], [1.2, 640], [1.8, 1180], [2.6, 560]]
      voice(far, 'triangle', wail, swell(0, 0.5, 0.11, 1.7, 2.6))
    },
    ship(to) {
      const mist = dull(to, 460)
      for (const hz of [82, 110, 165]) voice(mist, 'sawtooth', [[0, hz * 0.97], [0.3, hz]], swell(0, 0.28, 0.18, 1.5, 2.2))
    },
    wings(to) {
      every(11, 0.074, (x, i) =>
        air(to, 'bandpass', 1.3, [[x, 1500], [x + 0.05, 760]], knock(x, 1.2 * 0.88 ** i, 0.062)),
      )
    },
    // Kyoto
    bell(to) {
      // The low hum beats slowly, the strike tones are gone within a second.
      for (const [part, level, end] of [
        [0.5, 0.2, 5],
        [1, 0.15, 4.2],
        [1.007, 0.12, 4.2],
        [2.03, 0.08, 2.4],
        [2.74, 0.06, 1.5],
        [3.77, 0.035, 0.9],
      ])
        voice(to, 'sine', [[0, 136 * part]], knock(0, level, end))
      air(to, 'lowpass', 1, [[0, 520]], knock(0, 0.3, 0.07))
    },
    bamboo(to) {
      voice(to, 'sine', [[0, 690], [0.05, 590]], knock(0, 0.5, 0.15))
      voice(to, 'triangle', [[0, 1540]], knock(0, 0.15, 0.05))
      air(to, 'bandpass', 2, [[0, 1900]], knock(0, 0.4, 0.035))
    },
    drum(to) {
      for (const x of [0, 0.46, 0.69]) {
        voice(to, 'sine', [[x, 112], [x + 0.18, 66]], knock(x, 0.46, 0.5))
        air(to, 'lowpass', 1, [[x, 620]], knock(x, 0.34, 0.06))
      }
    },
    // The night watch strikes two sticks together.
    clappers(to) {
      for (const x of [0, 0.38])
        for (const [hz, level] of [[1290, 0.3], [2070, 0.17], [3350, 0.08]]) voice(to, 'sine', [[x, hz]], knock(x, level, 0.13))
    },
    // One voice whose loudness trembles, three calls in a row.
    crickets(to) {
      const tremble = every(3, 0.78, (at) =>
        every(13, 0.043, (x, i) => {
          const level = 0.15 * Math.sin(((i + 1) / 14) * Math.PI)
          return [[at + x, 0.0001], [at + x + 0.014, level], [at + x + 0.036, 0.0001]]
        }),
      ).flat(2)
      voice(to, 'sine', [[0, 4120]], tremble)
    },
    // The little round bells on a rope in front of a shrine.
    jingle(to) {
      every(12, 0.058, (x, i) => {
        const at = x + Math.random() * 0.03
        voice(to, 'sine', [[at, 2300 + Math.random() * 2700]], knock(at, 0.13 * 0.93 ** i, 0.2))
      })
    },
    leaves(to) {
      air(to, 'highpass', 0.4, [[0, 3400], [0.9, 2300], [2.2, 3900]], swell(0, 0.8, 0.22, 1.2, 2.2))
    },
    stream(to) {
      air(to, 'bandpass', 0.6, [[0, 720], [1.4, 1700], [3, 820]], swell(0, 1.1, 0.52, 1.9, 3))
    },
  }
  // It comes from ahead and falls behind on its own side.
  return (kind, side = 0) => {
    const pan = a.createStereoPanner()
    pan.pan.setValueAtTime(side * 0.25, a.currentTime)
    pan.pan.linearRampToValueAtTime(side * 0.85, a.currentTime + 0.9)
    pan.connect(out)
    kinds[kind](pan)
  }
}
