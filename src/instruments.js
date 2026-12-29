import { grip } from './descent.js'
import { clock, metres, seconds, treatOf } from './words.js'

// Every bend that has to be steered has its sign. Gentler ones forgive a loose hand.
const sharp = new WeakMap()
function bendsOf(course) {
  if (!sharp.has(course)) {
    const bends = course.turns.map(([start, end, heading], i) => ({
      start,
      end,
      apex: (start + end) / 2,
      delta: heading - (course.turns[i - 1]?.[2] ?? course.heading ?? 0),
    }))
    sharp.set(
      course,
      bends.filter((turn) => Math.abs(turn.delta) >= 22),
    )
  }
  return sharp.get(course)
}
// The bend that is ridden or comes next. Behind its apex it still counts while it takes more
// than this share of the bars, so that no arrow turns round before the rider may.
const loose = 0.25
const bendAt = ({ s, v, flight }, course) =>
  bendsOf(course).find(
    ({ apex, end }) => apex >= s || (!flight && end > s && Math.abs(course.curve(s)) * v * v > loose * grip),
  )
const jumpAt = (s, { jumps }) => jumps.find(({ lip }) => lip >= s)
// A sign is up a second before a bend and a little more before a jump.
const bendNear = (bend, s, v) => bend.start - s <= Math.max(12, v * 1.05)
const jumpNear = (jump, s, v) => jump.lip - s <= Math.max(24, v * 1.6)

// What has to be done now or next: the kind of the sign, its word, how far it is, and what it
// stands for. `up` is what the last one stood for. A bend keeps its sign once that is up.
export function directions(r, course, up) {
  const { tunnels, finishLine } = course
  const { s, v } = r
  const bend = bendAt(r, course),
    jump = jumpAt(s, course)
  // Nobody can read a word that is gone within half a second. So a flight or a tunnel is not
  // named when the sign of a bend comes so soon: that is up in the air already.
  const soon = bend && bendNear(bend, (r.flight ? r.launch.lip : s) + 0.5 * v, v)
  if (bend && !(jump?.lip < bend.start) && (bend === up || bendNear(bend, s, v) || (r.flight && soon))) {
    const right = bend.delta > 0
    return [right ? 'right' : 'left', right ? '右カーブ' : '左カーブ', bend.start > s ? metres(bend.start - s) : '', bend]
  }
  if (r.flight) return ['air', '滞空', seconds(r.flightTime) + ' 秒', 'jump']
  if (jump && jumpNear(jump, s, v)) return ['jump', jump.big || 'ジャンプ', metres(jump.lip - s), 'jump']
  for (const [entry, , name = 'トンネル'] of tunnels) {
    const ahead = entry - s
    if (ahead > 0 && ahead < 23 && (up === 'tunnel' || (!soon && ahead > 0.5 * v))) {
      return ['tunnel', name, metres(ahead), 'tunnel']
    }
  }
  if (finishLine - s < 52) return ['flag', 'ゴール', metres(finishLine - s), 'flag']
  return null
}
// The jump or bend behind the bend that is being ridden, as soon as it is near. `up` is what
// the last call gave. If this bend is over in a moment nothing new comes up beside it.
export function afterwards(r, course, up) {
  const { s, v } = r
  const bend = bendAt(r, course)
  if (!bend || s < bend.start) return null
  const next = bendsOf(course)[bendsOf(course).indexOf(bend) + 1],
    jump = jumpAt(s, course)
  const jumps = jump && !(next?.start < jump.lip)
  if (jumps ? !jumpNear(jump, s, v) : !next || !bendNear(next, s, v)) return null
  const then = jumps ? jump : next
  return then === up || bendAt({ s: s + 0.4 * v, v }, course) === bend ? then : null
}

// The sign of a bend is the bend: a way that comes up, turns as sharply as the one ahead
// and leaves with a point on it. Drawn on a grid of 24, turning to the right. A gentle one
// turns by 45 degrees, or it would look like the way straight on.
export function bendSign(delta) {
  const turn = (Math.max(45, Math.min(140, Math.abs(delta))) * Math.PI) / 180,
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
    hud = el('hud')
  el('district').lang = course.lang
  const wells = [...el('nataBox').children]
  // The box that is to be seen, and until when if it is one that has been passed.
  let box = 0,
    until = 0,
    called = null,
    then = null,
    fresh = null
  const put = (item, str) => {
    // In place: a new node would set off the rules for everything around it.
    if (item.firstChild?.data === str) return
    if (item.firstChild) item.firstChild.data = str
    else item.textContent = str
  }
  const set = (id, str) => put(el(id), str)
  // A sign that is as sharp as the bend, or the one of a jump, a tunnel or the finish.
  const paint = (icon, path, about) => {
    path.setAttribute('d', about.delta ? bendSign(about.delta) : '')
    icon.setAttribute('href', about.delta ? '' : '#' + (about.lip ? 'jump' : about))
  }
  function call(p, said) {
    if (said) {
      set('cueText', said[1])
      set('cueValue', said[2])
    }
    // While a bend is ridden, what comes next stands small in the place of the distance.
    const next = said?.[3].delta ? afterwards(p, course, then) : null
    if (next !== then) {
      then = next
      const sign = el('cueNext')
      sign.toggleAttribute('hidden', !next)
      if (next) paint(...sign.lastElementChild.children, next)
      sign.classList.toggle('left', next?.delta < 0)
    }
    // Once more for every bend, but a jump goes on in the air.
    const about = said ? said[3] : null
    if (about === called) return
    called = about
    cue.hidden = !said
    if (!said) return
    cue.dataset.kind = said[0]
    paint(el('cueIcon'), el('cueBend'), about)
    const comes = { opacity: [0, 1], ...(!calm.matches && { scale: [1.18, 1] }) }
    cue.animate(comes, { duration: 140, easing: 'ease-out' })
  }
  cue.hidden = true
  return (race) => {
    const p = race.player,
      s = p.s
    set('timer', clock(race.time))
    if (fresh !== s < letters) hud.classList.toggle('fresh', (fresh = s < letters))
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
    call(p, (race.time > 0 && finishLine - s > gate && directions(p, course, called)) || null)
  }
}
