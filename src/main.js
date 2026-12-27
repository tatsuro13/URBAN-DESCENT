import { backstage } from './backstage.js'
import { controls } from './controls.js'
import { courses } from './courses/index.js'
import { Descent } from './descent.js'
import { bestOf, saveRun } from './records.js'
import { screens } from './screens.js'
import { Sound } from './audio.js'
import { clamp, forceWebGL } from './utils.js'

// The run of the game. What is on the screen besides the picture is up to
// `screens.js`, setting up a place to `backstage.js`.
const canvas = () => document.getElementById('world')
const sound = new Sound()
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const thumbs = matchMedia('(pointer: coarse)')
const settings = {
  course: 'newyork',
  natas: false,
  assist: true,
  showHud: true,
  quality: 'auto',
  shake: !calm.matches,
  volume: true,
}
// These are choices. Whatever else is saved beside them are records.
const choices = Object.keys(settings)
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('ud-settings-1') || '{}'))
  delete settings.music
} catch {}
// The page shows what was chosen last time, and somebody may have chosen again while this
// was still on its way.
const shown = (name) => document.querySelector(`[name=${name}]:checked`).value
const early = { course: shown('course'), natas: shown('mode') === 'natas' }
if (early.course !== settings.course || early.natas !== settings.natas) {
  Object.assign(settings, early)
  save()
}
// A ride in another tab counts here too, and is not written over.
addEventListener('storage', ({ key, newValue }) => {
  if (key !== 'ud-settings-1' || !newValue) return
  for (const [name, value] of Object.entries(JSON.parse(newValue))) if (!choices.includes(name)) settings[name] = value
  if (state === 'home') ui.refresh()
})
if (calm.matches) settings.shake = false
calm.addEventListener('change', () => {
  if (calm.matches) change('shake', false)
  if (state === 'home') setTheStage()
})
const picked = () => courses.find(({ id }) => id === settings.course)
const mode = () => ({ assist: settings.assist, natas: settings.natas })
function save() {
  try {
    localStorage.setItem('ud-settings-1', JSON.stringify(settings))
  } catch {}
}

let state = 'home',
  race = null,
  from = 0,
  last = 0,
  // Seconds on the clock of the race. The bike may go at `readyAt`.
  elapsed = 0,
  readyAt = 0,
  counted = 0,
  impactUntil = 0,
  // The way back onto the bike after a fall.
  rejoining = 0
// A fall is part of the ride. Thumbs and keys that stay down through it still count.
const riding = () => state === 'race' || state === 'crashed'
// Whoever takes hold of the bars on the way to the line has them when the count ends.
const ready = () => riding() || state === 'flight'
const bars = controls(ready)
const stage = backstage({ canvas, lost, report: (share) => ui.progress(share) })

// ---------------------------------------------------------------- the screens

const act = {
  start,
  again: () => start(from),
  pause: askPause,
  resume,
  home,
  pick(id) {
    if (id === settings.course) return
    settings.course = id
    save()
    ui.refresh()
    sound.unlock()
    sound.tone(600)
    setTheStage(450)
  },
  change(key, value) {
    change(key, value)
    sound.unlock()
    sound.tone(key === 'volume' ? 710 : 600)
    if (state === 'home' && ['natas', 'quality'].includes(key)) setTheStage(150)
    if (state === 'paused') stage.render?.(race, settings)
  },
}
function change(key, value) {
  settings[key] = value
  sound.set(settings.volume)
  save()
  ui.refresh()
}
const ui = screens({ settings, act })
sound.set(settings.volume)

function enter(next) {
  clearTimeout(rejoining)
  state = next
  ui.show(next)
  if (!riding()) bars.release()
  // Behind the results the bike still rolls.
  if (next === 'finished') return
  if (next !== 'race') sound.update(null)
  if (!riding()) stage.render?.loop(null)
}

// ---------------------------------------------------- behind the start screen

// The opening picture is a photograph at first. The place itself takes over when it
// stands, unless somebody would rather see nothing move, or the machine is too weak.
const lively = () => !calm.matches && settings.quality !== 'low' && strain < 40
let wish = 0,
  touched = 0,
  strain = 0
const pull = { x: 0, y: 0 }
function setTheStage(wait = 0) {
  clearTimeout(wish)
  if (race?.course !== picked()) rest()
  // The picture stands while the shaders of another quality or mode are made.
  else stage.render?.loop(null)
  // Whoever has asked to save data gets a place when they ride there.
  if (navigator.connection?.saveData && stage.course !== picked()) return
  wish = setTimeout(async () => {
    const waiting = new Descent(undefined, settings.assist, 0, { course: picked(), natas: settings.natas })
    try {
      const render = await stage.want(Object.assign(waiting, { approach: 0, pull }), settings)
      ui.engine(render.backend)
    } catch (e) {
      // Nobody has asked for a race yet. The start tries again and says what is wrong.
      if (e.name !== 'AbortError') console.warn(e)
      return
    }
    if (state !== 'home' || waiting.course !== picked()) return
    race = waiting
    if (!lively()) return rest()
    stage.render(race, settings)
    ui.live(true)
    wake()
  }, wait)
}
// The photograph comes back over the picture, and nothing is drawn any more.
function rest() {
  stage.render?.loop(null)
  ui.live(false)
}
function wake() {
  touched = last = performance.now()
  stage.render.loop(film)
}
function film(now) {
  // Thirty pictures a second on a phone, which has better things to do with its battery,
  // and no more than some sixty on a screen that would show twice as many.
  if (now - last < (thumbs.matches ? 30 : 10)) return
  const dt = (now - last) / 1000
  last = now
  stage.render(race, settings, dt)
  // Below 14 pictures a second the page itself would drag. The photograph does it then.
  strain = Math.max(0, strain + (dt > 0.07 ? 1 : -1))
  if (!lively()) rest()
  // Nobody has moved for a while: the picture stands still until somebody does.
  else if (now - touched > 90000) stage.render.loop(null)
}
function stir() {
  const slept = performance.now() - touched > 90000
  touched = performance.now()
  if (slept && state === 'home' && race?.approach === 0 && stage.render && lively()) wake()
}
addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'mouse') {
      pull.x = (e.clientX / innerWidth) * 2 - 1
      pull.y = (e.clientY / innerHeight) * 2 - 1
    }
    stir()
  },
  { passive: true },
)
// Opening the speakers takes a tenth of a second. Done when the button goes down, it is
// over when the click arrives and the flight begins.
for (const sign of ['pointerdown', 'keydown'])
  addEventListener(
    sign,
    () => {
      sound.unlock()
      stir()
    },
    { passive: true },
  )
addEventListener('resize', stir)

// ------------------------------------------------------------------- the race

// Seconds from the opening picture to the line. The count begins on the way.
const flight = 1.5,
  lead = 0.8
let asked = 0
async function start(gate = 0) {
  if (state === 'loading' || state === 'flight') return
  const first = state === 'home' && !gate
  const mine = ++asked
  from = gate
  pauseLater = false
  clearTimeout(wish)
  sound.unlock()
  sound.tone(570)
  const next = new Descent(event, settings.assist, from, { course: picked(), natas: settings.natas })
  if (first) Object.assign(next, { approach: 0, pull })
  enter('loading')
  try {
    const render = await stage.want(next, settings)
    if (mine !== asked) return
    ui.engine(render.backend)
    race = next
    counted = -1
    impactUntil = readyAt = 0
    ui.ride(race, from)
    // Straight to the line for a retry, a practice run and whoever wants no motion.
    const fly = first && !calm.matches
    if (!fly) race.approach = 1
    elapsed = fly ? -3 - lead : -3
    render(race, settings)
    ui.live(true)
    enter(fly ? 'flight' : 'race')
    if (fly) sound.dive(flight)
    last = performance.now()
    if (document.hidden || away) pause()
    else render.loop(frame)
  } catch (e) {
    if (mine !== asked) return
    console.error(e)
    enter('home')
    ui.problem({ GPU: 'gpu', 'Device lost': 'lost' }[e.message] ?? 'load')
    if (e.message === 'Device lost') onceMore()
  }
}
function home() {
  from = 0
  enter('home')
  ui.refresh()
  // The photograph first, then the camera is where it belongs again.
  rest()
  setTheStage(350)
}
function pause() {
  if (state !== 'race' && state !== 'flight') return
  // Over the line there is nothing left to pause.
  if (race.player.finish) finish()
  else enter('paused')
}
// After a fall nothing runs. A pause asked for then follows when the rider is back.
let pauseLater = false
function askPause() {
  if (state === 'crashed') pauseLater = true
  else pause()
}
function resume() {
  // Keys belong to the bike now, not to the button that was pressed last.
  document.activeElement.blur()
  sound.unlock()
  enter(race.approach < 1 ? 'flight' : 'race')
  last = performance.now()
  stage.render.loop(frame)
}
// At the line the clock stands and the run is saved. The bike rolls out in front of the
// people before anybody talks about times, unless somebody cannot wait.
const applause = 1
let outcome = null
function cross() {
  const { course } = race
  const previous = bestOf(settings, course, mode())
  const record = !from && saveRun(settings, course, mode(), race)
  if (!from) save()
  outcome = { race, from, previous, record }
  ui.news('finish')
  sound.horn()
}
function finish() {
  enter('finished')
  ui.results(outcome)
  sound.tone(1047, 0.35, 0.21)
}
// The clock of the race stands behind the line, but not what happens there.
const passed = () => race.time + race.after
function strike(side, hard) {
  if (!hard && passed() < impactUntil + 0.27 && impactUntil > 0) return
  impactUntil = passed() + 0.19
  const strength = hard ? 1 : race.player.kick || 0.8
  sound.strike(side, strength, hard)
  ui.strike(side, strength, hard)
}
// `side` carries the index of a section, a nata or a box.
function event(name, side) {
  const { player } = race
  if (name === 'pass') sound.flyby(side, player.near, player.v)
  if (name === 'split') {
    const delta = race.time - bestOf(settings, race.course, mode()).splits[race.splits.length - 1]
    if (!from && !race.basket && Number.isFinite(delta)) ui.news('split', delta)
    sound.tone(784)
    sound.tone(1047, 0.21, 0.16, 0.11)
  }
  if (name === 'section') {
    const { time, hit } = race.sections[side]
    if (time) ui.news('section', side)
    if (hit) sound.tone(1319, 0.42, 0.14, 0.2)
  }
  if (name === 'nata') sound.nata(side % 6)
  if (name === 'box') sound.box()
  if (name === 'fall') strike(player.strikeSide || 1, true)
  if (name === 'land') sound.impact(1.35 * player.bounce)
  if (name === 'bump') strike(side, false)
  if (name === 'splash') sound.splash(side, Math.min(1, player.v / 18))
  if (name === 'finish') cross()
  stage.render?.event(name, player, side)
}
function toggleShake() {
  change('shake', !settings.shake)
  ui.news('shake', settings.shake)
}
// Whole seconds to go, 0 for the start itself.
function tell() {
  const left = readyAt - elapsed
  const count = Math.ceil(left)
  // Back at a gate the view itself is the cue.
  race.count = readyAt > 0 || left > 3 ? 0 : left
  if (count !== counted && count <= 3) {
    counted = count
    if (count > 0) sound.tone(490, 0.17)
    else if (!count) readyAt ? sound.tone(980, 0.46) : sound.horn()
    if (!readyAt) ui.count(count)
  }
  ui.frame(race, { waiting: left > 0, hit: passed() < impactUntil })
}
function frame(now) {
  const dt = Math.max(0, (now - last) * 0.001)
  last = now
  const { render } = stage
  // The clock and the rider stop at a crash. Sparks and dust fly on until the
  // rider is back at the gate.
  if (state === 'crashed') render(race, settings, dt)
  if (!['flight', 'race', 'finished'].includes(state)) return
  elapsed += Math.min(0.25, dt)
  if (state === 'flight') {
    race.approach = clamp((elapsed + 3 + lead) / flight, 0, 1)
    if (race.approach === 1) enter('race')
  }
  // Fixed physics step keeps the collision response stable on slow devices.
  while (passed() + 1 / 120 <= elapsed && !race.failure && !race.still) {
    race.tick(1 / 120, bars.control)
  }
  if (state !== 'finished') tell()
  sound.update(
    elapsed >= readyAt && !race.still ? race.player : null,
    bars.control.brake || race.player.brake,
    race.course.calls,
  )
  render(race, settings, dt)
  if (race.failure) {
    enter('crashed')
    ui.news('fall', race.failure)
    rejoining = setTimeout(rejoin, 950)
  } else if (state === 'race' && race.after > applause) finish()
  else if (race.still) render.loop(null)
}
// Back on the bike at the last gate. Nothing to press, one short count.
function rejoin() {
  const { failure } = race
  race.recover()
  bars.centre()
  readyAt = race.time
  elapsed = readyAt - 0.8
  counted = -1
  resume()
  ui.news('back', failure)
  if (document.hidden || away || pauseLater) pause()
  pauseLater = false
}

// ------------------------------------------------------------ the world outside

// A key that is held down when another page opens means nothing there until it is pressed
// anew. On the bike it does.
const page = () => state + ui.page
const pressed = new Map()
addEventListener(
  'keydown',
  (e) => {
    if (!e.repeat) pressed.set(e.code, page())
    else if (!ready() && pressed.get(e.code) !== page()) {
      e.preventDefault()
      e.stopPropagation()
    }
  },
  true,
)
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'KeyR' && !e.repeat && ['race', 'finished', 'crashed', 'paused'].includes(state)) {
    e.preventDefault()
    start(from)
    return
  }
  if (ui.busy) return
  if (state === 'home' && e.code === 'Enter' && !document.activeElement.matches('button, a')) {
    e.preventDefault()
    start()
  } else if (state === 'loading' && e.code === 'Escape') {
    // A file that never comes holds nobody here.
    e.preventDefault()
    asked++
    home()
  } else if (ready()) {
    if (e.code === 'Enter' && race.player.finish) {
      // Not for the button that appears under it.
      e.preventDefault()
      return finish()
    }
    if (bars.press(e.code)) e.preventDefault()
    if (e.repeat) return
    if (['Escape', 'KeyP'].includes(e.code)) {
      e.preventDefault()
      askPause()
    }
    if (e.code === 'KeyH') change('showHud', !settings.showHud)
    if (e.code === 'KeyC') toggleShake()
  }
})
addEventListener('keyup', (e) => bars.lift(e.code))
// Somebody may turn to another window while a course loads or right after a crash.
// Nothing runs then that could be paused, so the next start does it.
let away = false
addEventListener('blur', () => {
  away = true
  // Nobody hears of a key that is let go in another window.
  bars.release()
  pause()
})
for (const sign of ['focus', 'pointerdown', 'keydown']) addEventListener(sign, () => (away = false), true)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return
  pause()
  // Behind the finish the bike rolls on when somebody looks again. Until then it is quiet.
  sound.update(null)
})
function watch(world) {
  world.addEventListener('contentvisibilityautostatechange', (e) => {
    if (e.skipped && document.hidden) pause()
  })
}
watch(canvas())
addEventListener('resize', () => {
  if (stage.render && ['paused', 'finished', 'crashed'].includes(state)) stage.render(race, settings)
})
// A lost GPU device cannot draw again. Replace the canvas so that the next picture
// starts a new renderer, and keep the run's records and settings.
let losses = 0
function lost() {
  const fresh = canvas().cloneNode()
  canvas().replaceWith(fresh)
  watch(fresh)
  ui.live(false)
  // Whoever waits for the start hears of it there.
  if (state === 'loading') return
  if (state !== 'home') {
    from = 0
    enter('home')
    ui.refresh()
    ui.problem('lost')
  }
  onceMore()
}
// Behind the start screen again, but not for ever.
function onceMore() {
  if (losses++ < 1) setTheStage(1000)
}
// Shown in settings. WebGPU needs an adapter as well as the API, and the renderer
// confirms the backend once it runs.
ui.engine('WebGL 2')
if (!forceWebGL())
  navigator.gpu?.requestAdapter({ powerPreference: 'high-performance', featureLevel: 'compatibility' }).then(
    (adapter) => adapter && ui.engine('WebGPU'),
    () => {},
  )

// Whoever was faster than this file has pressed the start button already.
const eager = document.getElementById('game').dataset.state === 'loading'
enter('home')
ui.refresh()
if (eager) start()
// First the page and the line that draws itself on it, then the place.
const settle = () => state === 'home' && setTheStage(1100)
if (document.readyState === 'complete') settle()
else addEventListener('load', settle, { once: true })
