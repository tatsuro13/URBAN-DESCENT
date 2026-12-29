import { courses } from './courses/index.js'
import { startScreen } from './home.js'
import { instruments } from './instruments.js'
import { menus } from './menu.js'
import { courseLine, eases, marksOf, profileOf, sectionAt, whole } from './profile.js'
import { bestOf } from './records.js'
import { against, apart, clock, local, metres, text, treatOf } from './words.js'

// Everything that lies over the picture: the start screen, loading, what the rider reads
// on the way, and the menus. It hears from `main.js` what happens and says by `act` what
// was pressed. It knows nothing of the engine.
//
// One line goes through all of it, the profile of the course. On the start screen it falls
// from the start button to the finish, and everything stands on the hill below it. While a
// course is set up the button closes into a dot, the rider, who waits for the line to light
// up. On the way to the start line it shrinks into the corner, and there it tells during a
// race where you are. A pause makes it large again, and at the finish it opens across the
// screen.
const $ = (id) => document.getElementById(id)

export function screens({ settings, act }) {
  const game = $('game'),
    hitArt = $('hitArt')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const now = { state: '', race: null, from: 0 }
  const line = courseLine($('profile'))
  const start = startScreen({ settings, act })
  const menu = menus({ settings, act, now, turned })
  let draw = null,
    noticeUntil = 0,
    splitUntil = 0,
    verdictUntil = 0
  const picked = () => courses.find(({ id }) => id === settings.course)

  // ---------------------------------------------------------------- the line

  // An empty box in the layout of a screen says where the line lies there. How strong it
  // is stands with it in the stylesheet.
  function placed(id, course) {
    const { left, top } = game.getBoundingClientRect(),
      box = $(id).getBoundingClientRect(),
      look = getComputedStyle($(id))
    const sizes = ['--thick', '--tick', '--post'].map((name) => +look.getPropertyValue(name))
    return {
      box: [box.left - left, box.top - top, box.right - left, box.bottom - top, ...sizes],
      shape: profileOf(course, box.width),
      marks: marksOf(course),
    }
  }
  // Sections that shine, out of a list of what was reached.
  const golden = (list = []) => Array.from({ length: 7 }, (_, i) => +!!list[i])
  // How far the chosen place is set up behind the start screen, what was last heard of the
  // work, and since when somebody waits for it. Nothing is set up ahead for people who save
  // data.
  let ready = navigator.connection?.saveData ? 1 : 0,
    share = 0,
    asked = 0

  function atHome(ms) {
    const course = picked()
    const next = placed('way', course)
    const { tiles } = bestOf(settings, course, { assist: settings.assist, natas: settings.natas })
    slope(next.box)
    line.go({ ...next, won: golden(tiles), lit: [0, ready], rider: [0], dot: [0] }, ms)
  }
  // The ground below the line goes where the line goes. On an upright screen the start
  // button is the ground, and the dark hill comes only for a menu.
  const hill = { el: $('hill') }
  function slope([x0, y0, x1, y1]) {
    const button = $('start')
    if (innerWidth >= innerHeight) {
      button.style.clipPath = ''
      return line.carve(hill)
    }
    const all = game.getBoundingClientRect(),
      { left, top } = button.getBoundingClientRect()
    const x = left - all.left,
      y = top - all.top - 9
    line.carve({ el: button, box: [x0 - x, y0 - y, x1 - x, y1 - y] }, hill)
  }
  // Where the race is, in the corner or larger on a page of the menu.
  const riding = () => {
    const { race, from } = now
    const u = Math.min(1, race.player.s / race.course.finishLine)
    return {
      drawn: [whole],
      dot: [1],
      rider: [u],
      lit: [from / race.course.finishLine, u],
      won: golden(race.sections.map((section) => section?.hit)),
    }
  }
  function inCorner(ms) {
    line.carve()
    line.go({ ...placed('strip', now.race.course), ...riding() }, ms)
  }
  // The camera and the line are on the way to the start together. All the work is done now,
  // so all of it lights up.
  function dive() {
    line.carve()
    const next = placed('strip', now.race.course)
    line.lead({ ...next, drawn: [whole], won: golden(), rider: [0] })
    line.go({ lit: [0, 1] }, 200)
  }
  // Out of a race it comes up from below to where the line is about to arrive.
  const rise = ({ box }) => line.carve({ ...hill, box: box.slice(0, 4) })
  // Where the line belongs on the page of the menu that is open, and when it has closed.
  function turned(page, ms = 450) {
    if (page) hush()
    if (page === 'pause') {
      const { course, section, time } = now.race
      mark(course, course.sections[Math.min(section, course.sections.length - 1)], clock(time))
      const next = placed('rest', course)
      rise(next)
      line.go({ ...next, ...riding() }, ms)
    }
    if (page === 'training') {
      const course = picked(),
        u = menu.gate / course.finishLine
      mark(course, course.sections[sectionAt(marksOf(course), u)], '残り ' + metres(course.finishLine - menu.gate))
      // What will be ridden from there shines.
      line.go({ ...placed('rest', course), won: golden(), rider: [u], lit: [u, 1], dot: [1] }, ms && 350)
    }
    if (page === 'results') {
      const next = placed('spread', now.race.course)
      rise(next)
      line.go({ ...next, ...riding() }, ms && 700)
      menu.hang(next)
    }
    if (!page && now.state === 'home') atHome(ms && 350)
  }
  // On the first two it says where the rider is.
  function mark(course, { name }, more) {
    $('here').replaceChildren(local(course, 'b', '', name), text('span', '', more))
  }
  // Type above the line, from a place on it to the right. The line falls away below it.
  // What has to stay clear of the right margin begins earlier, where the line is higher.
  function above(el, u) {
    const [[left], [right]] = [line.at(0), line.at(1)]
    const x = Math.max(left, Math.min(line.at(u)[0], right - el.offsetWidth))
    el.style.translate = `${x}px calc(${line.at((x - left) / (right - left))[1]}px - 100%)`
  }

  // Whoever waits sees the line light up towards the finish: quickly as far as the work is
  // done, and from there it creeps on until there is news, but not much further.
  let creeping = 0
  const crawl = 0.09
  function advance() {
    clearTimeout(creeping)
    const far = now.state === 'home' ? ready : share
    // News that it has crept past already does not pull it back.
    const past = line.lit > far && line.lit <= far + crawl
    if (!past) line.go({ lit: [0, far] }, 280, eases.brake)
    if (!far || far === 1) return
    const creep = () => line.go({ lit: [0, Math.min(0.99, far + crawl)] }, 14000, eases.creep)
    creeping = setTimeout(creep, past ? 0 : 280)
  }
  // There is something to read only for those who have time to read it.
  let slow = 0
  function wait() {
    game.classList.add('slow')
    $('share').hidden = false
    passed = -1
    pass()
    say(picked().ja + 'のコースを準備しています')
  }
  // The names of the sections as the light reaches them, below the line on its ground. On
  // an upright screen there is no ground while it loads, so they stand above.
  let passed = -1
  function pass() {
    const course = picked(),
      marks = marksOf(course)
    const i = sectionAt(marks, line.lit)
    if (i === passed) return
    passed = i
    const name = local(course, 'span', '', course.sections[i].name)
    $('passing').replaceChildren(name)
    if (innerWidth < innerHeight) above(name, marks[i])
    else {
      const [[left], [right]] = [line.at(0), line.at(1)]
      const x = Math.min(line.at(marks[i])[0], right - name.offsetWidth)
      const y = line.at((x + name.offsetWidth - left) / (right - left))[1]
      name.style.translate = `${x}px ${y}px`
    }
  }
  line.onmove = () => {
    if (now.state === 'loading' && game.classList.contains('slow')) pass()
    if (menu.page === 'pause' || menu.page === 'training') above($('here'), line.rider)
  }

  // The window has changed its shape, or the typeface has arrived. A page that opens or
  // closes is no reason to cut the line short on its way.
  const sizes = new Map()
  const watch = new ResizeObserver((entries) => {
    let changed = false
    for (const { target, contentRect } of entries) {
      const size = contentRect.width + ' ' + contentRect.height
      if (!contentRect.width || size === sizes.get(target)) continue
      changed ||= sizes.has(target)
      sizes.set(target, size)
    }
    if (!changed || !now.state) return
    if (['training', 'pause', 'results'].includes(menu.page)) turned(menu.page, 0)
    else if (now.state === 'home' || now.state === 'loading') atHome(0)
    else if (now.state === 'flight') dive()
    else inCorner(0)
    start.photograph(0)
  })
  for (const id of ['game', 'way', 'strip', 'rest', 'spread']) watch.observe($(id))

  // The one thing that moves on its own: the line draws itself as soon as the photograph
  // is there, and what is to be said about the finish waits for it.
  function open() {
    const seen = Promise.race([cover.decode(), new Promise((done) => setTimeout(done, 1500))])
    const begin = () => {
      line.go({ drawn: [whole] }, 850)
      setTimeout(() => game.classList.add('drawn'), calm.matches ? 0 : 760)
    }
    seen.then(begin, begin)
  }

  // ---------------------------------------------------------- buttons and keys
  $('start').onclick = () => act.start()
  $('practice').onclick = () => menu.open('training')
  $('help').onclick = () => menu.open('instructions')
  $('settings').onclick = () => menu.open('options')
  $('sound').onclick = () => act.change('volume', !settings.volume)
  $('stop').onclick = () => act.pause()
  $('view').onclick = () => act.change('shake', !settings.shake)
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      $('full').hidden = true
    }
  }
  function relabel(id, name, label) {
    $(id).querySelector('use').setAttribute('href', '#' + name)
    $(id).setAttribute('aria-label', label)
  }
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) relabel('full', 'shrink', '全画面を終了')
    else relabel('full', 'expand', '全画面表示')
  })
  // Up and down go from row to row as they lie on the screen, left and right within a row.
  // At the start button they turn to the next place.
  document.addEventListener('keydown', (e) => {
    const by = { ArrowUp: -1, ArrowDown: 1 }[e.code],
      aside = { ArrowLeft: -1, ArrowRight: 1 }[e.code]
    if ((!by && !aside) || now.state !== 'home' || menu.busy) return
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    e.preventDefault()
    const rows = ['#start', '.more', '#courses', '.tools']
      .map((row) => [...document.querySelectorAll(`${row}:is(button), ${row} :is(input, button)`)])
      .map((row) => row.filter((el) => el.checkVisibility()))
      .sort(([a], [b]) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
    const here = document.activeElement,
      row = rows.find((all) => all.includes(here)) ?? rows.find(([el]) => el === $('start'))
    if (by) {
      const next = rows[rows.indexOf(row) + by] ?? row
      ;(next.find((el) => el.checked) ?? next[0]).focus()
    } else if (row.length > 1) {
      const next = row.at((row.indexOf(here) + aside) % row.length)
      next.focus()
      if (next.type === 'radio') next.click()
    } else {
      start.turn(aside)
      say(picked().ja)
    }
  })

  // --------------------------------------------------------------- on the way
  // What is read out waits until the last words are over. Only the newest is said then, and
  // it is gone before somebody comes across it by looking around.
  let spokenAt = -Infinity,
    speech = 0
  function say(...words) {
    hush()
    const speak = () => {
      spokenAt = performance.now()
      $('announcer').replaceChildren(...words)
      speech = setTimeout(hush, 6000)
    }
    speech = setTimeout(speak, Math.max(100, spokenAt + 2500 - performance.now()))
  }
  // A page of the menu speaks for itself, and nothing behind it can be heard.
  function hush() {
    clearTimeout(speech)
    $('announcer').replaceChildren()
  }
  // A line in the middle of the picture, for `duration` seconds of the race.
  function notice(words, duration = 1) {
    noticeUntil = now.race.time + duration
    $('status').replaceChildren(...words.map((word) => text('span', '', word)))
    say(words.join('、'))
  }
  // What became of a section, where its goal was counting down. A section that was won
  // comes on a strip of the yellow tape, like the part of the line above it.
  function judge(i) {
    const { course, sections } = now.race,
      { name, target } = course.sections[i]
    const { time, late } = against(sections[i], target),
      word = late ? `${late} 秒届かず` : '目標達成'
    verdictUntil = now.race.time + 2.2
    $('verdict').replaceChildren(local(course, 'b', '', name), text('b', '', time + ' 秒'), word)
    $('verdict').className = late ? 'on' : 'on won'
    $('ride').classList.add('judged')
    say(local(course, 'span', '', name), `、${time}秒、${word}`)
  }
  // With the last number before the start the clock sets off, and at the finish it stands.
  function flash() {
    const go = { color: ['#ffd60a', '#ffd60a', '#fff'], transformOrigin: ['0 50%', '0 50%'] }
    if (!calm.matches) go.scale = [1.16, 1.04, 1]
    $('timer').animate(go, { duration: 520, easing: 'ease-out' })
  }
  const advice = {
    飛距離不足: '手前から加速してジャンプ台へ',
    着地コースを外れました: '踏み切る前にハンドルを正面へ',
    カーブの外側に衝突: '早めにカーブの方へハンドルを',
    ハンドルの切りすぎ: 'ハンドルは早めに戻そう',
  }
  // All the keys until the ride is on. Whoever falls in a bend with the bars straight sees
  // once more what turns them, until they turn.
  let hint = '',
    straight = false
  function teach(next) {
    if (next === hint) return
    hint = next
    $('hints').hidden = !next
    game.classList.toggle('straight', next === 'bars')
  }
  hitArt.onanimationend = () => hitArt.classList.remove('pop')

  let shown = ''
  return {
    // True while a menu has the keyboard.
    get busy() {
      return menu.busy
    },
    // The page of the menu that is open.
    get page() {
      return menu.page
    },
    // home, loading, flight, race, crashed, paused, finished
    show(next) {
      const before = now.state
      now.state = game.dataset.state = next
      if (next !== 'crashed') hitArt.classList.remove('pop')
      const home = next === 'home'
      $('home').inert = !home
      $('hud').inert = !['flight', 'race', 'crashed'].includes(next)
      document.querySelector('.tools').inert = next === 'loading'
      // On the way from one to the other nobody sees the tools change.
      if (home || next === 'race') {
        $('full').hidden = !home || !document.fullscreenEnabled
        $('help').hidden = $('settings').hidden = !home
        $('view').hidden = $('stop').hidden = home
      }

      clearTimeout(slow)
      clearTimeout(creeping)
      if (next !== 'loading') {
        game.classList.remove('slow')
        $('share').hidden = true
      }
      if (next !== 'paused' && next !== 'finished') menu.close()
      if (home && before) atHome(500)
      if (next === 'loading') {
        asked = performance.now()
        // From a menu or a race the line comes back to its place if there is a wait.
        if (before !== 'home') {
          line.carve(hill)
          line.go(placed('way', picked()), 350, eases.ride, 150)
        }
        // The dot grows while the button closes around it.
        line.go({ dot: [1] }, 160, eases.brake, 80)
        line.go({ won: golden(), rider: [0] }, 160)
        advance()
        slow = setTimeout(wait, 1200)
      }
      if (next === 'flight') now.race.approach ? inCorner(300) : dive()
      if (next === 'race') inCorner(before === 'flight' || before === 'crashed' ? 0 : 350)
      if (next === 'paused') menu.open('pause')
      // Whoever comes back finds the keyboard at the start button.
      if (home && before) $('start').focus()
    },
    // Settings, records or the chosen course have changed.
    refresh() {
      const course = picked(),
        first = !shown,
        ms = shown === course.id ? 300 : 450
      shown = course.id
      game.dataset.course = course.id
      game.dataset.mode = settings.natas ? 'natas' : 'time'
      game.classList.toggle('clean', !settings.showHud)
      // The frame of the browser takes the colour of the place when it has settled.
      setTimeout(() => {
        document.querySelector('meta[name=theme-color]').content = getComputedStyle(game).getPropertyValue('--deep')
      }, 500)
      const { icon, packed, unit } = treatOf(course)
      $('unit').textContent = unit
      for (const use of document.querySelectorAll('.treat use')) {
        use.setAttribute('href', '#' + (use.closest('#nataBox') ? packed : icon))
      }
      relabel('sound', settings.volume ? 'audio' : 'mute', '効果音')
      $('sound').setAttribute('aria-pressed', settings.volume)
      $('view').setAttribute('aria-pressed', settings.shake)
      menu.refresh()
      start.photograph(450)
      start.refresh(first ? 0 : ms)
      if (now.state === 'home') atHome(first ? 0 : ms)
      if (first) open()
    },
    // Whether the place itself is drawn behind the start screen by now.
    live(on) {
      game.classList.toggle('live', on)
    },
    // How far the place is that somebody has chosen, from 0 to 1. A start goes over it once
    // more, and so does another mode or quality. Most often that is done at once, and only
    // if it takes its time is it work to be shown.
    progress(value) {
      ready = value && Math.max(ready, value)
      share = now.state === 'loading' && performance.now() - asked < 300 ? Math.max(share, value) : value
      $('share').value = share
      if (now.state === 'home' || now.state === 'loading') advance()
    },
    engine(name) {
      $('engine').textContent = name
    },
    // A new run, from the start or from a practice gate.
    ride(race, from) {
      Object.assign(now, { race, from })
      draw = instruments(race.course)
      noticeUntil = splitUntil = verdictUntil = 0
      $('basket').hidden = !race.basket
      $('world').setAttribute(
        'aria-label',
        race.course.scene + (race.basket ? treatOf(race.course).name + 'を集めながら走ります。' : '最速タイムを目指します。'),
      )
      $('mode').hidden = !from
      teach('keys')
      $('split').hidden = true
      $('status').textContent = ''
      $('ride').classList.remove('judged')
      $('verdict').className = ''
    },
    // Every picture. `waiting` for the start, `hit` for a moment after a bump.
    frame(race, { waiting, hit }) {
      const { time, player, sections, course } = race
      draw(race)
      if (now.state === 'flight') line.follow(eases.ride(race.approach))
      else {
        // Beyond the finish the bike rolls out, and the rider on the line has arrived.
        const u = Math.min(1, Math.round((1000 * player.s) / course.finishLine) / 1000)
        const won = golden(sections.map((section) => section?.hit))
        line.go({ rider: [u], lit: [now.from / course.finishLine, u], won })
      }
      if (hint === 'bars' ? Math.abs(player.steer) > 0.3 : !waiting && time > 0.5) teach('')
      $('vignette').classList.toggle('hit', hit)
      if (splitUntil && time >= splitUntil) {
        splitUntil = 0
        $('split').hidden = true
      }
      if (noticeUntil && time >= noticeUntil) {
        noticeUntil = 0
        $('status').textContent = ''
      }
      if (verdictUntil && time >= verdictUntil) {
        verdictUntil = 0
        $('verdict').classList.remove('on')
        $('ride').classList.remove('judged')
      }
    },
    // The numbers before the start stand in the lane, solid. Nothing is printed over them.
    count(n) {
      if (!n) flash()
    },
    news(kind, value) {
      const { time } = now.race
      if (kind === 'split') {
        // Seconds to the best ride at the same gate.
        const off = apart(time, time - value)
        splitUntil = time + 1.8
        $('split').textContent = off || '±0.00'
        $('split').className = value < 0 ? 'ahead' : ''
        $('split').hidden = false
      }
      if (kind === 'section') judge(value)
      if (kind === 'finish') {
        flash()
        // Nothing to be told any more. The result is read out with its own page.
        noticeUntil = 0
        $('status').textContent = ''
        hush()
      }
      if (kind === 'fall') {
        straight = value === 'カーブの外側に衝突' && Math.abs(now.race.player.steer) < 0.1
        notice([value, '+3 秒'], 0)
      }
      if (kind === 'back') {
        teach(straight ? 'bars' : '')
        notice([advice[value] ?? 'カーブの手前で減速しよう'], 1.8)
      }
      if (kind === 'shake') notice(['カメラの揺れ', value ? 'オン' : 'オフ'])
    },
    strike(side, strength, hard) {
      $('soundWord').textContent = hard ? 'CRASH!' : strength > 0.88 ? 'KRAK!' : 'BAM!'
      hitArt.classList.toggle('right', side > 0)
      hitArt.classList.toggle('wreck', hard)
      hitArt.classList.toggle('motion', settings.shake)
      if (hitArt.classList.contains('pop')) {
        hitArt.classList.remove('pop')
        void hitArt.getBoundingClientRect()
      }
      hitArt.classList.add('pop')
    },
    results: (result) => menu.results(result),
    // gpu: nothing to draw with, load: a place could not be set up, lost: the device is gone
    problem: (kind) => menu.problem(kind),
  }
}
