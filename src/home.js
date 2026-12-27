import { courses } from './courses/index.js'
import { bestOf } from './records.js'
import { clock, goalOf, goalTime, kilometres, text, treatOf, within } from './words.js'

// The start screen: the photograph of a place, the names to choose from, the mode, and
// what there is to beat at the finish of the line. The line itself belongs to `screens.js`.
const $ = (id) => document.getElementById(id)

// What there is to beat, as two small lines and what stands large beside them: the goal, then
// one's own best ride, with the goal above it for as long as it is not reached, or the boxes
// that lie on the way.
export function toBeat(course, { time, basket }, natas) {
  if (natas) return { above: '', word: '', value: `${basket?.boxes ?? 0} / ${course.natas.length / 6}箱`, won: false }
  const goal = goalOf(course),
    far = kilometres(course)
  if (!time) return { above: far, word: '目標', value: goalTime(goal), won: false }
  const won = within(time, goal)
  return { above: won ? far : '目標 ' + goalTime(goal), word: 'ベスト', value: clock(time), won }
}

export function startScreen({ settings, act }) {
  const stack = $('covers'),
    finish = $('finish')
  const radios = [...document.querySelectorAll('input[name=course]')],
    modes = [...document.querySelectorAll('input[name=mode]')]
  const picked = () => courses.find(({ id }) => id === settings.course)

  // -------------------------------------------------------------- photographs
  // The same rule as for the camera in `title.js`.
  const addressOf = (id) => pictures[id][innerWidth >= innerHeight ? 0 : 1]
  const photographs = new Map([[cover.getAttribute('src'), cover]])
  // One that did not arrive is asked for again the next time.
  const broken = (image) => image.complete && !image.naturalWidth
  function ask(id) {
    const src = addressOf(id),
      had = photographs.get(src)
    if (!had || broken(had)) photographs.set(src, Object.assign(new Image(), { alt: '', src }))
    return photographs.get(src)
  }
  function onTop(src) {
    const top = stack.lastElementChild
    return top?.getAttribute('src') === src && !broken(top)
  }
  // Lays the photograph of the place over whatever is to be seen, `ms` long.
  function photograph(ms) {
    const { id } = picked(),
      src = addressOf(id)
    if (onTop(src)) return
    // Under the live picture lies the photograph of a place that is left behind now.
    if ($('game').classList.contains('live')) stack.replaceChildren()
    let image = ask(id)
    if (image.isConnected) image = image.cloneNode()
    image.dataset.course = id
    const lay = () => {
      if (src !== addressOf(picked().id) || onTop(src)) return
      stack.append(image)
      image.animate({ opacity: [0, 1] }, { duration: ms, easing: 'ease' }).onfinish = () => {
        while (image.previousSibling) image.previousSibling.remove()
      }
    }
    // A slow connection: the colour of its shadows stands in until the picture is there.
    Promise.race([image.decode(), new Promise((done) => setTimeout(done, 300))]).then(lay, lay)
  }

  // ------------------------------------------------------------------ choices
  for (const radio of radios) {
    radio.onchange = () => act.pick(radio.value)
    const label = radio.parentNode
    for (const sign of ['pointerenter', 'pointerdown', 'focusin']) {
      label.addEventListener(sign, () => ask(radio.value), { passive: true })
    }
  }
  for (const radio of modes) radio.onchange = () => act.change('natas', radio.value === 'natas')
  // The next place in the row, or the one before it. After the last comes the first.
  function turn(by) {
    const i = courses.indexOf(picked())
    act.pick(courses.at((i + by) % courses.length).id)
  }
  // A finger across the picture turns the page.
  let touch = null
  const area = $('home')
  area.onpointerdown = (e) => (touch = e.pointerType !== 'mouse' && e.isPrimary ? e : null)
  area.onpointerup = (e) => {
    const x = touch ? e.clientX - touch.clientX : 0
    if (Math.abs(x) > 48 && Math.abs(x) > 2 * Math.abs(e.clientY - touch.clientY)) turn(x < 0 ? 1 : -1)
    touch = null
  }

  // ------------------------------------------------------------ at the finish
  function lay(course, { above, word, value, won }) {
    const lines = text('span', '', '')
    lines.append(text('span', '', above), text('span', '', word))
    if (!word) {
      lines.lastChild.insertAdjacentHTML(
        'beforeend',
        `<svg class="treat" aria-hidden="true"><use href="#${treatOf(course).icon}" /></svg>`,
      )
    }
    return [lines, text('b', won ? 'won' : '', value)]
  }
  let told = ''
  function tell(course, best, ms) {
    const facts = toBeat(course, best, settings.natas),
      parts = lay(course, facts),
      now = Object.values(facts).join() + treatOf(course).icon
    if (told === now) return
    const write = () => finish.replaceChildren(...parts)
    if (!told || !ms) write()
    else
      finish.animate({ opacity: [1, 0] }, { duration: ms * 0.35, fill: 'forwards' }).onfinish = (e) => {
        write()
        e.target.cancel()
        finish.animate({ opacity: [0, 1] }, { duration: ms * 0.5 })
      }
    told = now
  }

  return {
    turn,
    photograph,
    refresh(ms) {
      const mode = { assist: settings.assist, natas: settings.natas }
      for (const course of courses) {
        const best = bestOf(settings, course, mode),
          { time, basket, tiles } = best
        const record = time ? clock(time) : basket ? basket.boxes + '箱、' + basket.count + treatOf(course).unit : '',
          won = tiles.filter(Boolean).length
        // Read with the name of the course. The eye finds the most of it at the finish.
        $('about-' + course.id).textContent =
          `${course.note}。${kilometres(course)}で${course.drop} m下る。目標 ${goalTime(goalOf(course))}。` +
          (record && `ベスト ${record}。`) +
          (won ? `${tiles.length}区間のうち${won}区間で目標を達成。` : '')
        if (course === picked()) tell(course, best, ms)
      }
      for (const radio of radios) radio.checked = radio.value === settings.course
      for (const radio of modes) radio.checked = (radio.value === 'natas') === settings.natas
    },
  }
}
