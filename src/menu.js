import { courses } from './courses/index.js'
import { bestOf } from './records.js'
import { formatTime } from './utils.js'

const svg = (name, attributes, ...children) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', name)
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value)
  el.append(...children)
  return el
}
export const icon = (id) => svg('svg', { 'aria-hidden': 'true' }, svg('use', { href: '#' + id }))
export const text = (tag, className, content) =>
  Object.assign(document.createElement(tag), { className, textContent: content })
export const portuguese = (tag, className, content) => Object.assign(text(tag, className, content), { lang: 'pt' })

// The tile of a section: 'Ponte de Ferro' is painted by the symbol #tile-ponte-de-ferro.
const figureOf = (name) =>
  'tile-' +
  name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\W+/g, '-')
export function tile(name, className = '') {
  const id = figureOf(name)
  const el = text('i', 'tile ' + className, '')
  const paint = svg('svg', { viewBox: '0 0 48 48', 'aria-hidden': 'true' }, svg('use', { href: '#corners' }))
  if (name) paint.append(svg('use', { href: document.getElementById(id) ? '#' + id : '#tile-roda' }))
  el.append(paint)
  return el
}

// The sections as a flight of tiled steps. Each step starts at the height the
// course has there, so the stairs are its profile.
function stairs({ route, sections, drop }, won) {
  return sections.map(({ name, at }, i) => {
    const step = document.createElement('span')
    step.style.setProperty('--fall', (-route(at).y / drop).toFixed(3))
    step.append(tile(name, won[i] ? 'won' : ''))
    return step
  })
}

// One radio card per course. Returns a function that refreshes the records.
export function coursePicker(root, settings, changed) {
  const cards = courses.map((course) => {
    const { id } = course
    const label = document.createElement('label')
    label.className = 'card plate'
    const radio = Object.assign(document.createElement('input'), { type: 'radio', name: 'course', value: id })
    radio.setAttribute('aria-labelledby', 'name-' + id)
    radio.setAttribute('aria-describedby', 'about-' + id)
    radio.onchange = () => {
      settings.course = id
      changed()
    }
    const name = portuguese('b', 'card-name', course.name)
    name.id = 'name-' + id
    const check = text('span', 'check', '')
    check.append(icon('check'))
    const stats = text('span', 'card-stats', '')
    stats.append(text('span', '', course.finishLine / 1000 + ' km'), ' ', text('span', '', '−' + course.drop + ' m'))
    const best = text('span', 'card-best', '')
    const steps = text('span', 'stairs', '')
    steps.setAttribute('role', 'img')
    const about = text('span', 'card-about', '')
    about.id = 'about-' + id
    about.append(text('span', 'card-note', course.note), stats, steps, best)
    label.append(radio, name, check, about)
    root.append(label)
    return { course, radio, best, steps }
  })
  return () => {
    const mode = { assist: settings.assist, natas: settings.natas }
    for (const { course, radio, best, steps } of cards) {
      radio.checked = course.id === settings.course
      const { time, basket, tiles: won } = bestOf(settings, course, mode)
      const result = text('span', '', time ? formatTime(time) : basket ? basket.boxes + ' 箱' : '')
      result.prepend(text('small', '', time || basket ? 'ベスト' : '記録なし'), ' ')
      best.replaceChildren(result)
      if (basket) best.append(' ', text('span', '', basket.count + ' 個'))
      steps.replaceChildren(...stairs(course, won))
      steps.setAttribute('aria-label', '獲得したタイル ' + won.filter(Boolean).length + ' / ' + won.length)
    }
  }
}
