import { clock, metres, seconds, treatOf } from './words.js'

// Warn before sharp changes in heading, then keep the turn visible to its apex.
const sharp = new WeakMap()
function bendsOf(course) {
  if (!sharp.has(course)) {
    const bends = course.turns.map(([start, end, heading], i) => ({
      start,
      apex: (start + end) / 2,
      delta: heading - (course.turns[i - 1]?.[2] ?? course.heading ?? 0),
    }))
    sharp.set(
      course,
      bends.filter((turn) => Math.abs(turn.delta) >= 36),
    )
  }
  return sharp.get(course)
}
const nextBend = ({ s }, course) => bendsOf(course).find((turn) => turn.apex >= s)
export function directions(r, course) {
  const { jumps, tunnels, finishLine } = course
  if (r.flight) return ['air', '滞空', seconds(r.flightTime) + ' 秒']
  const s = r.s
  const jump = jumps.find((j) => j.lip >= s)
  if (jump && jump.lip - s <= Math.max(24, r.v * 1.6)) {
    return ['jump', jump.big || 'ジャンプ', metres(jump.lip - s)]
  }
  for (const [entry, , name = 'トンネル'] of tunnels)
    if (entry > s && entry - s < 23) return ['tunnel', name, metres(entry - s)]
  if (finishLine - s < 52) return ['flag', 'ゴール', metres(finishLine - s)]
  const bend = nextBend(r, course)
  if (bend && bend.start - s <= Math.max(12, r.v * 1.05)) {
    const right = bend.delta > 0
    return [right ? 'right' : 'left', right ? '右カーブ' : '左カーブ', bend.start > s ? metres(bend.start - s) : '']
  }
  return null
}

// The sign of a bend is the bend: a way that comes up, turns as sharply as the one ahead
// and leaves with a point on it. Drawn on a grid of 24, turning to the right.
export function bendSign(delta) {
  const turn = (Math.min(140, Math.abs(delta)) * Math.PI) / 180,
    round = 4.6,
    way = [Math.sin(turn), -Math.cos(turn)]
  const out = [round - round * Math.cos(turn), -round * Math.sin(turn)]
  const tip = [out[0] + 6.5 * way[0], out[1] + 6.5 * way[1]]
  const wing = (side) => {
    const a = turn + side * 0.76
    return [tip[0] - 6.2 * Math.sin(a), tip[1] + 6.2 * Math.cos(a)]
  }
  const all = [[0, 9], out, tip, wing(1), wing(-1)]
  // In the middle of the grid, whatever its shape.
  const [dx, dy] = [0, 1].map((k) => {
    const list = all.map((p) => p[k])
    return 12 - (Math.min(...list) + Math.max(...list)) / 2
  })
  const at = ([x, y]) => (x + dx).toFixed(1) + ' ' + (y + dy).toFixed(1)
  return (
    `M${at([0, 9])}L${at([0, 0])}A${round} ${round} 0 0 1 ${at(out)}L${at(tip)}` +
    `M${at(wing(1))}L${at(tip)}L${at(wing(-1))}`
  )
}

// The first metres belong to the name of the place, which stands over the start in big
// letters. What is written around the line waits until they are behind the rider.
const letters = 45
// So far before the finish the sign for it goes, because the gate itself says it from there.
const gate = 15
// How long a full box stays in view before the next empty one takes its place, and how long
// one that lacks something.
const packing = 0.9,
  spoiling = 0.8
// What stairs and bridges are called where they differ from the stone and iron of
// Portugal: New York climbs on iron and concrete, 京都 crosses on planks.
const grounds = { newyork: ['階段', '橋'], kyoto: ['石段', '板張り'] }
// Builds the riding information for a course and returns the function that keeps
// it current. It only touches what has changed.
export function instruments(course) {
  const el = (id) => document.getElementById(id)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const { finishLine, sections, bridge, natas } = course
  const [steps, deck] = grounds[course.id] || ['石段', '橋']
  const { unit } = treatOf(course)
  const cue = el('cue'),
    basket = el('basket'),
    ride = el('ride')
  el('district').lang = course.lang
  const wells = [...el('nataBox').children]
  // The box that is to be seen, and until when if it is one that has been passed.
  let box = 0,
    until = 0,
    called = null,
    fresh = null
  const put = (item, str) => {
    // In place: a new node would set off the rules for everything around it.
    if (item.firstChild?.data === str) return
    if (item.firstChild) item.firstChild.data = str
    else item.textContent = str
  }
  const set = (id, str) => put(el(id), str)
  // What is announced: a sign that is as sharp as the bend, a word, and how far it is.
  function call(p, said) {
    const kind = said ? said[0] : null
    // Once more for every bend, but a jump goes on in the air.
    const bend = kind === 'left' || kind === 'right' ? nextBend(p, course) : kind === 'air' ? 'jump' : kind
    if (said) {
      set('cueText', said[1])
      set('cueValue', said[2])
    }
    if (bend === called) return
    called = bend
    cue.hidden = !said
    if (!said) return
    cue.dataset.kind = kind
    el('cueBend').setAttribute('d', bend.delta ? bendSign(bend.delta) : '')
    el('cueIcon').setAttribute('href', bend.delta ? '' : '#' + bend)
    const comes = { opacity: [0, 1], ...(!calm.matches && { scale: [1.18, 1] }) }
    cue.animate(comes, { duration: 140, easing: 'ease-out' })
  }
  cue.hidden = true
  return (race) => {
    const p = race.player,
      s = p.s
    set('timer', clock(race.time))
    if (fresh !== s < letters) ride.classList.toggle('fresh', (fresh = s < letters))
    if (race.basket) {
      const { taken, next, count, boxes } = race.basket
      const ahead = natas[next]?.box ?? natas.length / 6
      const held = (k) => taken.slice(6 * k, 6 * k + 6).reduce((sum, one) => sum + one, 0)
      if (ahead !== box && !until) {
        // The last one is passed: full, or short of something. Nobody was near it when it is
        // empty, and after a fall it goes back to an earlier one.
        const has = ahead > box ? held(box) : 0
        if (has) {
          until = race.time + (has === 6 ? packing : spoiling)
          if (has === 6) set('sealed', boxes + '箱目')
          else set('lacking', `${6 - has}${unit}不足`)
        } else box = ahead
      }
      if (until && race.time >= until) {
        until = 0
        box = ahead
      }
      const full = until && held(box) === 6
      set('boxCount', String(boxes))
      set('nataCount', String(count))
      for (const [k, well] of wells.entries()) well.classList.toggle('full', taken[box * 6 + k] === 1)
      basket.classList.toggle('packed', !!full)
      basket.classList.toggle('spoiled', !!until && !full)
    }
    const { section, sectionStart } = race
    const { name, target } = sections[Math.min(section, sections.length - 1)]
    const left = sectionStart === null ? null : target - (race.time - sectionStart)
    set('district', name)
    set('goal', left === null || left < 0 ? '' : 'あと ' + Math.ceil(left) + ' 秒')
    set('speed', String(Math.round(p.v * 3.6)))
    set(
      'stance',
      p.flight
        ? '滞空'
        : p.brake
          ? '減速'
          : p.tuck > 0.6
            ? '前傾'
            : p.stairs
              ? steps
              : bridge(s)
                ? deck
                : p.pedal
                  ? 'ペダル'
                  : p.v < 0.5
                    ? ''
                    : '惰性',
    )
    // Quiet until the clock runs, and again just before the line, where the finish speaks for itself.
    call(p, race.time > 0 && finishLine - s > gate && directions(p, course))
  }
}
