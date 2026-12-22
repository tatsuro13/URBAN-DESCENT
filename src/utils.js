export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

export const formatTime = (secs) => {
  const ms = Math.round(secs * 1000)
  const pad = (n, w = 2) => String(n).padStart(w, '0')
  return pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60) + '.' + pad(ms % 1000, 3)
}
