// Best results per course, assist setting and mode, inside the saved settings. Keys without
// the 2 hold rides from the time when a bike found its way round a bend alone. They stay
// where they are, but nobody has to beat them.
const keyOf = ({ id }, { assist, natas }) => id + (assist ? 'Assist' : 'Manual') + (natas ? 'Natas' : '') + '2'

export function bestOf(settings, course, mode) {
  const key = keyOf(course, mode)
  const tiles = settings[key + 'Tiles'] || []
  return {
    time: mode.natas ? undefined : settings[key],
    splits: settings[key + 'Splits'] || [],
    tiles: course.sections.map((_, i) => tiles[i] === true),
    basket: mode.natas ? settings[key] : undefined,
  }
}

// More boxes win, then more natas, then the shorter ride.
const richer = (a, b) => !b || a.boxes - b.boxes || a.count - b.count || b.time - a.time

// Stores a finished run and tells whether it is a new record.
export function saveRun(settings, course, mode, { time, splits, sections, basket }) {
  const key = keyOf(course, mode)
  const { tiles } = bestOf(settings, course, mode)
  settings[key + 'Tiles'] = tiles.map((had, i) => had || !!sections[i]?.hit)
  if (mode.natas) {
    const result = { boxes: basket.boxes, count: basket.count, time }
    const better = richer(result, settings[key])
    if (better !== true && better <= 0) return false
    settings[key] = result
    return true
  }
  if (settings[key] && time >= settings[key]) return false
  settings[key] = time
  settings[key + 'Splits'] = splits
  return true
}
