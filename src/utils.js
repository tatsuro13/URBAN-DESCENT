export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

// 0 before a, 1 after b, eased in between. Also runs backwards when b < a.
export function smooth(a, b, x) {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

// ?renderer=webgl skips WebGPU and draws with the WebGL 2 backend.
export const forceWebGL = () => new URLSearchParams(location.search).get('renderer') === 'webgl'

export const formatTime = (secs) => {
  const ms = Math.round(secs * 1000)
  const pad = (n, w = 2) => String(n).padStart(w, '0')
  return pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60) + '.' + pad(ms % 1000, 3)
}
