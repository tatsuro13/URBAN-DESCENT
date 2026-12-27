export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

// 0 before a, 1 after b, eased in between. Also runs backwards when b < a.
export function smooth(a, b, x) {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

// Repeatable random numbers. `rnd` takes any few integers, so an object looks
// the same however often and in whatever order its block is built.
export function rnd(a, b = 0, c = 0) {
  let n = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1440662683)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
// Smooth gradient noise, about -1 to 1, one bump per unit.
const slopes = Array.from({ length: 16 }, (_, i) => [
  Math.cos((i * Math.PI) / 8),
  Math.sin((i * Math.PI) / 8),
])
export function noise(x, z, seed = 0) {
  const i = Math.floor(x),
    j = Math.floor(z)
  const u = x - i,
    v = z - j
  const p = u * u * u * (u * (u * 6 - 15) + 10),
    q = v * v * v * (v * (v * 6 - 15) + 10)
  const dot = (di, dj) => {
    const g = slopes[(rnd(i + di, j + dj, seed) * 16) | 0]
    return g[0] * (u - di) + g[1] * (v - dj)
  }
  const a = dot(0, 0),
    b = dot(1, 0),
    c = dot(0, 1),
    d = dot(1, 1)
  return (a + (b - a) * p + (c - a) * q + (a - b - c + d) * p * q) * 1.5
}

// Values given at a few places along the course, eased in between.
export function profile(rows) {
  return (s) => {
    let i = 1
    while (i < rows.length && s > rows[i][0]) i++
    if (i === rows.length) return rows.at(-1)[1]
    const [a, x] = rows[i - 1],
      [b, y] = rows[i]
    return x + (y - x) * smooth(a, b, s)
  }
}

// Long work gives way to the page between its steps, so that a tap or a key is
// answered while a place is being built. `pause(true)` does so in any case: what a
// canvas was told to paint takes its time only once the script lets go. `signal`
// calls the work off, and `pause.at(share)` says how much of it is done.
export function pacer(signal, report = () => {}, slice = 20) {
  let since = performance.now()
  const pause = async (now = false) => {
    signal?.throwIfAborted()
    // Nobody is waiting for an answer in a hidden tab, where timers are slowed down.
    if (document.hidden || (!now && performance.now() - since < slice)) return
    await (globalThis.scheduler?.yield ? scheduler.yield() : new Promise((done) => setTimeout(done)))
    signal?.throwIfAborted()
    since = performance.now()
  }
  pause.at = report
  return pause
}

// ?renderer=webgl skips WebGPU and draws with the WebGL 2 backend.
export const forceWebGL = () => new URLSearchParams(location.search).get('renderer') === 'webgl'
