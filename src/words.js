// Small helpers for what the page says.
export const text = (tag, className, content) =>
  Object.assign(document.createElement(tag), { className, textContent: content })
// Names of sections are in the language of the place.
export const local = ({ lang }, tag, className, content) => Object.assign(text(tag, className, content), { lang })

// Times are cut off behind the hundredths, here and nowhere else. What is said about two
// times is worked out from what can be read of them, so that they never contradict it.
const cut = (secs) => Math.floor(secs * 100 + 1e-6)
const written = (n) => (n / 100).toFixed(2)
const pad = (n) => String(n).padStart(2, '0')
// As a timekeeper writes it, 2:10.35.
export const clock = (secs) => {
  const n = cut(secs)
  return Math.floor(n / 6000) + ':' + pad(Math.floor(n / 100) % 60) + '.' + pad(n % 100)
}
export const seconds = (secs) => written(cut(secs))
// What a whole course has to be ridden in, the goals of its sections together: 2:13.5.
export const goalOf = ({ sections }) => sections.reduce((sum, { target }) => sum + target, 0)
export const goalTime = (secs) => Math.floor(secs / 60) + ':' + (secs % 60).toFixed(1).padStart(4, '0')
// −0.42 is faster than the other time, +0.42 slower. Nothing if both read the same.
export function apart(time, other) {
  const n = cut(time) - cut(other)
  return n ? (n < 0 ? '−' : '+') + written(Math.abs(n)) : ''
}
// Whether a time is as good as the other, as far as anybody can read.
export const within = (time, other) => cut(time) <= cut(other)
// The time of a section and what it lacks to its goal. A goal that was missed by less than
// a hundredth counts as missed by one.
export function against({ time, hit }, target) {
  const goal = cut(target),
    n = hit ? cut(time) : Math.max(cut(time), goal + 1)
  return { time: written(n), late: hit ? '' : written(n - goal) }
}
export const metres = (n) => Math.ceil(n).toLocaleString('ja-JP') + ' m'
export const kilometres = ({ finishLine }) => (finishLine / 1000).toFixed(1) + ' km'

// What lies on a course for the second mode, how it is counted, and what it is
// called where the name alone does not say what it is.
export const treatOf = ({ treat: { id, name } }) => ({
  icon: id,
  // Skewers stand upright in their box.
  packed: id === 'dango' ? 'dango-packed' : id,
  name,
  unit: id === 'dango' ? '本' : '個',
  meaning: id === 'nata' ? 'ナタはエッグタルト。' : '',
})
