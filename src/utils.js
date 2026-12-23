export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

// ?renderer=webgl skips WebGPU and draws with the WebGL 2 backend.
export const forceWebGL = () => new URLSearchParams(location.search).get('renderer') === 'webgl'

export const formatTime = (secs) => {
  const ms = Math.round(secs * 1000)
  const pad = (n, w = 2) => String(n).padStart(w, '0')
  return pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60) + '.' + pad(ms % 1000, 3)
}
