import { drop, route, finishLine, jumps, riverJump, gates, tunnels, bridge, turns } from './descent.js'

const sections = [
  [0, 'Sé'],
  [478, 'Ponte de Ferro'],
  [742, 'Galerias'],
  [1118, 'Mercado'],
  [1498, 'Miradouro'],
  [1898, 'Muralha'],
  [2294, 'Rio Douro'],
]

// Warn before sharp changes in heading, then keep the turn visible to its apex.
const bends = turns
  .map(([start, end, heading], i) => ({
    start,
    apex: (start + end) / 2,
    delta: heading - (turns[i - 1]?.[2] ?? 0),
  }))
  .filter((turn) => Math.abs(turn.delta) >= 36)
export function directions(r) {
  if (r.flight) return ['air', '滞空', r.flightTime.toFixed(2) + ' s']
  const s = r.s
  const jump = jumps.find((j) => j.lip >= s)
  if (jump && jump.lip - s <= Math.max(24, r.v * 1.6)) {
    return ['jump', jump === riverJump ? 'ドウロ川越え' : 'ジャンプ', Math.ceil(jump.lip - s) + ' m']
  }
  for (const [entry] of tunnels)
    if (entry > s && entry - s < 23) return ['tunnel', 'トンネル', Math.ceil(entry - s) + ' m']
  if (finishLine - s < 52) return ['flag', 'ゴール', Math.ceil(finishLine - s) + ' m']
  const bend = bends.find((turn) => turn.apex >= s)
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

export function instruments() {
  const el = (id) => document.getElementById(id)
  const course = el('mapLine'),
    cue = el('cue'),
    pace = el('pace')
  const points = []
  for (let s = 0; s <= finishLine; s += 2) {
    const { x, z } = route(s)
    points.push(x.toFixed(1) + ',' + z.toFixed(1))
  }
  course.setAttribute('points', points.join(' '))
  const fill = el('progress')
  const set = (id, str) => {
    const item = el(id)
    if (item.textContent !== str) item.textContent = str
  }
  return (race, counting) => {
    const p = race.player,
      s = p.s
    const { x, z, a } = route(s)
    const progress = s / finishLine
    // One route polyline. Pan and rotate the map around the current heading.
    el('mapWorld').setAttribute(
      'transform',
      'translate(64 84) scale(1.45) rotate(' + (-a * 180) / Math.PI + ') translate(' + -x + ' ' + -z + ')',
    )
    el('pointer').setAttribute(
      'transform',
      'translate(' + (64 + p.x * 1.45) + ' 84) rotate(' + (p.angle * 180) / Math.PI + ')',
    )
    const section = sections.findLast(([start]) => s >= start)
    set('district', section[1])
    set('gateCount', race.firstGate + race.splits.length + ' / ' + gates.length)
    set('percent', Math.floor(progress * 100) + '%')
    fill.style.transform = 'scaleX(' + progress + ')'
    set('remaining', '残り ' + Math.ceil(finishLine - s).toLocaleString('ja-JP') + ' m')
    set('speed', String(Math.round(p.v * 3.6)))
    pace.style.transform = 'scaleX(' + Math.min(1, p.v / 39) + ')'
    set(
      'stance',
      p.flight
        ? 'AIR'
        : p.brake
          ? 'BRAKE'
          : p.tuck > 0.6
            ? 'AERO'
            : p.stairs
              ? 'STEPS'
              : bridge(s)
                ? 'BRIDGE'
                : p.pedal
                  ? 'DRIVE'
                  : 'COAST',
    )
    const dir = !counting && directions(p)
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

export function drawProfile() {
  const coord = (s) => [1 + (178 * s) / finishLine, 2 - (route(s).y * 40) / drop]
  let path = 'M' + coord(0)
  for (let s = 10; s <= finishLine; s += 10) path += ' L' + coord(s)
  document.getElementById('profileLine').setAttribute('d', path)
  document.getElementById('profileArea').setAttribute('d', path + ' V46 H1 Z')
  const dots = document.getElementById('profileDots')
  for (const s of gates) {
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    const [x, y] = coord(s)
    marker.setAttribute('cx', x)
    marker.setAttribute('cy', y)
    marker.setAttribute('r', 1.3)
    dots.append(marker)
  }
}
