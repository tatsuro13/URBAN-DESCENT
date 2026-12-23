import { tile } from './menu.js'
import { formatTime } from './utils.js'

// Warn before sharp changes in heading, then keep the turn visible to its apex.
const sharp = new WeakMap()
function bendsOf(course) {
  if (!sharp.has(course)) {
    const bends = course.turns.map(([start, end, heading], i) => ({
      start,
      apex: (start + end) / 2,
      delta: heading - (course.turns[i - 1]?.[2] ?? 0),
    }))
    sharp.set(
      course,
      bends.filter((turn) => Math.abs(turn.delta) >= 36),
    )
  }
  return sharp.get(course)
}
export function directions(r, course) {
  const { jumps, tunnels, finishLine } = course
  if (r.flight) return ['air', '滞空', r.flightTime.toFixed(2) + ' 秒']
  const s = r.s
  const jump = jumps.find((j) => j.lip >= s)
  if (jump && jump.lip - s <= Math.max(24, r.v * 1.6)) {
    return ['jump', jump.big || 'ジャンプ', Math.ceil(jump.lip - s) + ' m']
  }
  for (const [entry] of tunnels)
    if (entry > s && entry - s < 23) return ['tunnel', 'トンネル', Math.ceil(entry - s) + ' m']
  if (finishLine - s < 52) return ['flag', 'ゴール', Math.ceil(finishLine - s) + ' m']
  const bend = bendsOf(course).find((turn) => turn.apex >= s)
  if (bend && bend.start - s <= Math.max(12, r.v * 1.05)) {
    const right = bend.delta > 0
    return [
      right ? 'right' : 'left',
      right ? '右カーブ' : '左カーブ',
      bend.start > s ? Math.ceil(bend.start - s) + ' m' : '',
    ]
  }
  return null
}

// How long a packed box stays in view before the next empty one takes its place.
const packingTime = 0.9
// Builds the riding information for a course and returns the function that keeps
// it current. It only touches what has changed.
export function instruments(course) {
  const el = (id) => document.getElementById(id)
  const { route, finishLine, sections, bridge, natas } = course
  const cue = el('cue')
  const points = []
  for (let s = 0; s <= finishLine; s += 2) {
    const { x, z } = route(s)
    points.push(x.toFixed(1) + ',' + z.toFixed(1))
  }
  el('mapLine').setAttribute('points', points.join(' '))
  const row = sections.map(({ name }) => {
    const item = tile(name)
    item.append(document.createElement('b'))
    return item
  })
  el('tiles').replaceChildren(...row)
  const wells = [...el('nataBox').children]
  const [clock, fraction] = el('timer').children
  const boxed = el('boxCount').firstElementChild
  let packed = 0,
    packedUntil = 0
  const put = (item, str) => {
    if (item.textContent !== str) item.textContent = str
  }
  const set = (id, str) => put(el(id), str)
  return (race, counting) => {
    const p = race.player,
      s = p.s
    const { x, z, a } = route(s)
    const time = formatTime(race.time)
    put(clock, time.slice(0, -4))
    put(fraction, time.slice(-4))
    // One route line. Pan and turn the map around the current heading.
    el('mapWorld').setAttribute(
      'transform',
      'translate(64 84) scale(1.45) rotate(' + (-a * 180) / Math.PI + ') translate(' + -x + ' ' + -z + ')',
    )
    el('pointer').setAttribute(
      'transform',
      'translate(' + (64 + p.x * 1.45) + ' 84) rotate(' + (p.angle * 180) / Math.PI + ')',
    )
    if (race.basket) {
      const { taken, next, count, boxes } = race.basket
      if (boxes > packed) packedUntil = race.time + packingTime
      packed = boxes
      // The box that has just been filled is the one before the next nata.
      const packing = race.time < packedUntil
      const box = natas[Math.min(packing ? next - 1 : next, natas.length - 1)].box
      set('nataCount', count + ' / ' + natas.length)
      put(boxed, String(boxes))
      for (const [i, well] of wells.entries()) well.classList.toggle('full', taken[box * 6 + i] === 1)
      el('basket').classList.toggle('packed', packing)
    }
    const { section, sectionStart } = race
    const { name, at, target } = sections[Math.min(section, sections.length - 1)]
    const left = sectionStart === null ? null : target - (race.time - sectionStart)
    for (const [i, item] of row.entries()) {
      const { time, hit } = race.sections[i] || {}
      item.classList.toggle('won', !!hit)
      item.classList.toggle('missed', !hit && !!time)
      item.classList.toggle('now', i === section)
      item.classList.toggle('late', i === section && left < 0)
    }
    if (row[section]) {
      const end = sections[section + 1]?.at ?? finishLine
      row[section].lastChild.style.transform = 'scaleX(' + ((s - at) / (end - at)).toFixed(3) + ')'
    }
    set('district', name)
    set('goal', left === null || left < 0 ? '' : 'あと ' + Math.ceil(left) + ' 秒')
    set('remaining', '残り ' + Math.ceil(finishLine - s).toLocaleString('ja-JP') + ' m')
    set('speed', String(Math.round(p.v * 3.6)))
    set(
      'stance',
      p.flight
        ? '滞空'
        : p.brake
          ? 'ブレーキ'
          : p.tuck > 0.6
            ? '前傾'
            : p.stairs
              ? '石段'
              : bridge(s)
                ? '橋'
                : p.pedal
                  ? 'ペダル'
                  : p.v < 0.5
                    ? 'スタート'
                    : '惰性',
    )
    const dir = !counting && directions(p, course)
    cue.hidden = !dir
    if (dir) {
      const [kind, title, value] = dir
      if (cue.dataset.kind !== kind) {
        cue.dataset.kind = kind
        el('cueIcon').setAttribute(
          'href',
          '#' + (kind === 'left' || kind === 'right' ? 'bend' : kind === 'air' ? 'jump' : kind),
        )
      }
      set('cueText', title)
      set('cueValue', value)
    }
  }
}
