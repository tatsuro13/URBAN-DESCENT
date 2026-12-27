import { clamp } from './utils.js'

// The side view of a course, as the road book of every bike race has it: one line from
// the start down to the finish. The same line lives through the whole game and only
// changes its place, see `screens.js`.

// Pieces the line is made of, and metres between the heights that shape it.
const steps = 240,
  every = 4
const known = new WeakMap()
function heightOf(course) {
  if (!known.has(course)) {
    const list = []
    for (let s = 0; s <= course.finishLine; s += every) list.push(course.route(s).y)
    known.set(course, list)
  }
  const list = known.get(course)
  return (s) => {
    const k = clamp(s / every, 0, list.length - 1)
    const i = Math.min(Math.floor(k), list.length - 2)
    return list[i] + (list[i + 1] - list[i]) * (k - i)
  }
}

// How much of its height a course has lost after each piece: 0 at the start, 1 at the
// finish. Drawn to scale every course is the same straight slope, so what is steep and
// what is flat is set off against each other. A line that is only `width` pixels wide
// leaves out what nobody could see, as a small map does.
export function profileOf(course, width) {
  const height = heightOf(course),
    length = course.finishLine
  const reach = Math.max(12, (7.5 * length) / Math.max(1, width))
  const lost = [0]
  for (let i = 0; i < steps; i++) {
    let steep = 0
    for (let k = 0.5; k < 6; k++) {
      const s = ((i + k / 6) / steps) * length
      steep += Math.max(0, height(s - reach) - height(s + reach)) ** 3
    }
    lost.push(lost[i] + steep)
  }
  return lost.map((sum) => sum / lost[steps])
}

// Where the sections begin, from 0 to 1, and the finish. Always eight marks: a course with
// fewer sections has the rest of them at its finish, and there they wait when it bends.
export const marksOf = ({ sections, finishLine }) =>
  Array.from({ length: 8 }, (_, i) => (sections[i] ? sections[i].at / finishLine : 1))
// The section a place on the line belongs to.
export const sectionAt = (marks, u) => Math.max(0, marks.findLastIndex((at) => at <= u && at < 1))

// Drawn a little further than its end, so that the finish stands up after the line has come.
export const whole = 1.06

export const eases = {
  even: (k) => k,
  // Rolls off and comes to rest.
  ride: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2),
  // Is on its way at once.
  brake: (k) => 1 - (1 - k) ** 3,
  // Slower and slower, and never quite there.
  creep: (k) => 1 - Math.exp(-5 * k),
}

// Numbers on their way from one state to the next.
function journey(now) {
  let from = now,
    to = now,
    begin = 0,
    ms = 0,
    ease = eases.even,
    led = false
  return {
    now,
    aim(next, time, how, wait) {
      from = this.now
      to = next
      begin = performance.now() + wait
      ms = time
      ease = how
      led = false
    },
    // From here on somebody else says how far it has come.
    lead(next) {
      this.aim(next, 0, eases.even, 0)
      led = true
    },
    // Both tell whether something has changed.
    step(clock) {
      return !led && set(this, ms ? ease(clamp((clock - begin) / ms, 0, 1)) : 1)
    },
    follow(k) {
      return led && set(this, k)
    },
  }
  function set(self, k) {
    if (self.now === to || (k >= 1 && to.every((v, i) => v === self.now[i]))) return false
    self.now = k < 1 ? to.map((v, i) => from[i] + (v - from[i]) * k) : to
    return true
  }
}

// Draws the line into an SVG that covers the game. Its parts: `box` (left, top, right,
// bottom, thickness, height of the ticks and of the finish), `shape` and `marks` as above,
// `won` (0 or 1 per section), `drawn` (how much of it is there, `whole` for all), `lit` (from
// where to where it shines), `rider` (where the dot is) and `dot` (0 or 1, whether there is one).
export function courseLine(svg) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const add = (name, className) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name)
    el.setAttribute('class', className)
    svg.append(el)
    return el
  }
  const halo = [add('path', 'halo'), add('path', 'halo')],
    rest = add('path', 'rest'),
    bright = add('path', 'bright'),
    gold = Array.from({ length: 7 }, () => add('path', 'gold')),
    ticks = add('path', 'bright'),
    ball = add('circle', 'dot')
  const parts = {
    box: journey([0, 0, 0, 0, 0, 0, 0]),
    shape: journey(Array(steps + 1).fill(0)),
    marks: journey([0, 1, 1, 1, 1, 1, 1, 1]),
    won: journey([0, 0, 0, 0, 0, 0, 0]),
    drawn: journey([0]),
    lit: journey([0, 0]),
    rider: journey([0]),
    dot: journey([0]),
  }
  const n = (v) => v.toFixed(1)
  let xs = [],
    ys = []
  const fallen = (u) => {
    const i = Math.min(steps - 1, Math.floor(u * steps))
    return ys[i] + (ys[i + 1] - ys[i]) * (u * steps - i)
  }
  const at = (u) => [xs[0] + (xs[steps] - xs[0]) * u, fallen(u)]
  function piece(a, b) {
    if (b <= a) return ''
    let d = 'M' + at(a).map(n).join(' ')
    for (let i = Math.floor(a * steps) + 1; i < b * steps; i++) d += 'L' + n(xs[i]) + ' ' + n(ys[i])
    return d + 'L' + at(b).map(n).join(' ')
  }

  // The slope below the line is the ground of the start screen and of the menus, and on a
  // phone the start button. The line cuts it into shape as it draws itself; before that it
  // is a plain hillside.
  let hills = []
  function cut({ el, box = parts.box.now }) {
    const [x0, y0, x1, y1] = box,
      edge = []
    for (let i = 0; i <= steps; i += 2) {
      const u = i / steps
      const done = clamp((parts.drawn.now[0] - u) / (whole - 1), 0, 1)
      edge.push(n(x0 + (x1 - x0) * u) + 'px ' + n(y0 + (y1 - y0) * (u + (parts.shape.now[i] - u) * done)) + 'px')
    }
    el.style.clipPath = `polygon(0 ${n(y0)}px,${edge.join()},100% ${n(y1)}px,100% 100%,0 100%)`
  }

  function draw(changed = Object.keys(parts)) {
    const { box, shape, marks, won, drawn, lit, rider, dot } = parts
    const [x0, y0, x1, y1, thick, tick, post] = box.now,
      end = Math.min(1, drawn.now[0])
    const has = (...names) => names.some((name) => changed.includes(name))
    if (has('box', 'shape')) {
      xs = shape.now.map((_, i) => x0 + ((x1 - x0) * i) / steps)
      ys = shape.now.map((v) => y0 + (y1 - y0) * v)
    }
    const bent = has('box', 'shape', 'drawn')
    if (bent) {
      const all = piece(0, end)
      for (const [i, el] of [...halo, rest].entries()) {
        el.setAttribute('d', all)
        el.setAttribute('stroke-width', thick + [10, 5, 0][i])
      }
    }
    if (bent) hills.forEach(cut)
    if (bent || has('lit')) {
      bright.setAttribute('d', piece(lit.now[0], Math.min(end, lit.now[1])))
      bright.setAttribute('stroke-width', thick)
    }
    if (bent || has('won', 'marks')) {
      for (const [i, el] of gold.entries()) {
        el.setAttribute('d', won.now[i] ? piece(marks.now[i], Math.min(end, marks.now[i + 1])) : '')
        el.setAttribute('stroke-opacity', won.now[i])
        el.setAttribute('stroke-width', thick + 1.5)
      }
      // A tick stands up when the line has passed it, and so does the finish.
      let d = ''
      for (const [i, u] of marks.now.entries()) {
        const high = (i === 7 ? post : i && u < 1 ? tick : 0) * clamp((drawn.now[0] - u) / (whole - 1), 0, 1)
        const [x, y] = at(u)
        if (high > 0.1) d += `M${n(x)} ${n(y - high)}V${n(y + high)}`
      }
      ticks.setAttribute('d', d)
      ticks.setAttribute('stroke-width', Math.max(1.5, thick * 0.6))
    }
    if (bent || has('rider', 'dot')) {
      ball.setAttribute('transform', `translate(${at(rider.now[0]).map(n).join(' ')})`)
      ball.setAttribute('r', n(2 * thick * dot.now[0]))
    }
    line.onmove?.()
  }

  let running = 0
  function step(now) {
    const changed = Object.keys(parts).filter((name) => parts[name].step(now))
    draw(changed)
    running = changed.length ? requestAnimationFrame(step) : 0
  }
  const line = {
    // Called after every picture of the line.
    onmove: null,
    at,
    get rider() {
      return parts.rider.now[0]
    },
    // How far it shines.
    get lit() {
      return parts.lit.now[1]
    },
    // Sends the parts that are given on their way. Whoever wants nothing to move gets the
    // new state at once, and a line in another place comes up softly.
    go(next, ms = 0, how = eases.ride, wait = 0) {
      const still = calm.matches || !ms
      for (const [name, value] of Object.entries(next)) parts[name].aim(value, still ? 0 : ms, how, still ? 0 : wait)
      if (!still) {
        running ||= requestAnimationFrame(step)
        return
      }
      draw(Object.keys(next).filter((name) => parts[name].step(0)))
      if (ms && (next.box || next.shape)) svg.animate({ opacity: [0, 1] }, { duration: 220 })
    },
    // The same way, but somebody else says by `follow` how far it has come, from 0 to 1.
    lead(next) {
      for (const [name, value] of Object.entries(next)) parts[name].lead(value)
    },
    follow(k) {
      draw(Object.keys(parts).filter((name) => parts[name].follow(k)))
    },
    // Gives the slope below the line to these elements, until somebody says otherwise. `box`
    // is the place of its edge inside of each. Without one it is wherever the line is.
    carve(...list) {
      hills = list
      hills.forEach(cut)
    },
  }
  return line
}
