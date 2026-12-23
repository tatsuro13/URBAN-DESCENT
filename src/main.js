import { instruments } from './instruments.js'
import { coursePicker, icon, portuguese, text, tile } from './menu.js'
import { courses } from './courses/index.js'
import { bestOf, saveRun } from './records.js'
import { Descent } from './descent.js'
import { formatTime, forceWebGL } from './utils.js'
import { Sound } from './audio.js'

const $ = (id) => document.getElementById(id)
const panel = $('panel'),
  game = $('game')
const sound = new Sound()
let drawInstruments
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const settings = {
  course: 'porto',
  natas: false,
  assist: true,
  showHud: true,
  quality: 'auto',
  shake: !motion.matches,
  volume: true,
}
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('ud-settings-1') || '{}'))
  delete settings.music
} catch {}
if (!courses.some(({ id }) => id === settings.course)) settings.course = 'porto'
if (motion.matches) settings.shake = false
motion.addEventListener('change', () => {
  if (motion.matches) {
    settings.shake = false
    refresh()
  }
})
function save() {
  try {
    localStorage.setItem('ud-settings-1', JSON.stringify(settings))
  } catch {}
}
function relabel(id, name, label) {
  $(id)
    .querySelector('use')
    .setAttribute('href', '#' + name)
  $(id).title = label
  $(id).setAttribute('aria-label', label)
}
// Shown in settings. WebGPU needs an adapter as well as the API, and the
// renderer confirms the backend once a race starts.
$('engine').textContent = 'WebGL 2'
if (!forceWebGL())
  navigator.gpu?.requestAdapter({ powerPreference: 'high-performance', featureLevel: 'compatibility' }).then(
    (adapter) => {
      if (adapter && !render) $('engine').textContent = 'WebGPU'
    },
    () => {},
  )
const picked = () => courses.find(({ id }) => id === settings.course)
const mode = () => ({ assist: settings.assist, natas: settings.natas })
// The page has asked for the first course's picture before this script ran. The
// other one loads when somebody reaches for its card.
function cover(id) {
  if (!covers.has(id)) covers.set(id, Object.assign(new Image(), { alt: '', src: pictures[id] }))
  return covers.get(id)
}
function showCover(id) {
  const image = cover(id)
  if (!image.isConnected) $('covers').append(image)
  const fade = () => covers.forEach((other, key) => other.classList.toggle('on', key === picked().id))
  image.decode().then(fade, fade)
}
document.querySelector('.blanks').lastElementChild.onanimationend = (e) => e.target.parentNode.remove()
const refreshPicker = coursePicker($('courses'), settings, () => {
  save()
  refresh()
})
for (const card of $('courses').querySelectorAll('label')) {
  card.onpointerenter = () => cover(card.querySelector('input').value)
}
for (const radio of document.querySelectorAll('input[name=mode]')) {
  radio.onchange = () => {
    settings.natas = radio.value === 'natas'
    save()
    refresh()
  }
}
function refresh() {
  refreshPicker()
  for (const radio of document.querySelectorAll('input[name=mode]')) {
    radio.checked = (radio.value === 'natas') === settings.natas
  }
  game.dataset.course = picked().id
  showCover(picked().id)
  game.dataset.mode = settings.natas ? 'natas' : 'time'
  $('assist').checked = settings.assist
  $('showHud').checked = settings.showHud
  game.classList.toggle('clean', !settings.showHud)
  $('view').setAttribute('aria-pressed', settings.shake)
  $('assist').disabled = game.dataset.state === 'paused'
  $('quality').value = settings.quality
  $('volume').checked = settings.volume
  $('shake').checked = settings.shake
  sound.set(settings.volume)
  relabel('sound', settings.volume ? 'audio' : 'mute', '効果音')
  $('sound').setAttribute('aria-pressed', settings.volume)
}
refresh()
for (const id of ['quality', 'volume', 'shake', 'assist', 'showHud']) {
  $(id).onchange = () => {
    settings[id] = $(id).type === 'checkbox' ? $(id).checked : $(id).value
    refresh()
    save()
    sound.unlock()
    sound.tone(600)
    if (state === 'paused' && render) render(race, settings)
  }
}
$('sound').onclick = () => {
  settings.volume = !settings.volume
  refresh()
  save()
  sound.unlock()
  sound.tone(710)
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('full').hidden = true
  }
}
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) relabel('full', 'shrink', '全画面を終了')
  else relabel('full', 'expand', '全画面表示')
})
const held = new Set(),
  touches = new Map()
const control = {}
const mappings = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'pedal',
  KeyW: 'pedal',
  ArrowDown: 'brake',
  KeyS: 'brake',
  Space: 'brake',
}
function input() {
  for (const k of Object.values(mappings)) control[k] = false
  for (const key of held) control[mappings[key]] = true
  for (const el of touches.values()) control[el.dataset.hold] = true
}
const dragZone = $('dragZone')
let finger = null
dragZone.onpointerdown = (e) => {
  if (state !== 'race' || e.button !== 0 || finger) return
  dragZone.setPointerCapture(e.pointerId)
  finger = { id: e.pointerId, x: e.clientX }
}
dragZone.onpointermove = (e) => {
  if (finger?.id === e.pointerId) control.drag = Math.max(-1, Math.min(1, (e.clientX - finger.x) / 60))
}
dragZone.onlostpointercapture = (e) => {
  if (finger?.id === e.pointerId) {
    control.drag = 0
    finger = null
  }
}
function release() {
  control.drag = 0
  finger = null
  held.clear()
  touches.forEach((el) => el.classList.remove('down'))
  touches.clear()
  input()
}
for (const el of document.querySelectorAll('[data-hold]')) {
  el.onpointerdown = (e) => {
    if (state !== 'race') return
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, el)
    el.classList.add('down')
    input()
  }
  el.onlostpointercapture = (e) => {
    touches.delete(e.pointerId)
    el.classList.remove('down')
    input()
  }
  el.oncontextmenu = (e) => e.preventDefault()
}
let state = 'home',
  from = 0,
  race,
  render,
  dialogName = '',
  last = 0,
  elapsed = 0,
  readyAt = 0,
  previousCount = 0,
  noticeUntil = 0,
  splitUntil = 0,
  impactUntil = 0
const hitArt = $('hitArt')
let showFailureTimer = 0
hitArt.onanimationend = () => hitArt.classList.remove('pop')
function screen(next) {
  clearTimeout(showFailureTimer)
  if (next !== 'crashed') hitArt.classList.remove('pop')
  state = next
  const home = next === 'home' || next === 'loading'
  game.dataset.state = next
  $('home').hidden = !home
  $('hud').hidden = $('world').hidden = $('vignette').hidden = home
  $('loading').hidden = next !== 'loading'
  $('home').inert = document.querySelector('header').inert = next === 'loading'
  $('full').hidden = !home || !document.fullscreenEnabled
  $('settings').hidden = !home
  $('assist').disabled = next === 'paused'
  $('view').hidden = $('stop').hidden = home
  if (next !== 'race') {
    release()
    sound.update(null)
    if (next !== 'crashed') render?.loop(null)
  }
}
screen('home')

function closePanel() {
  dialogName = ''
  panel.close()
}
// Actions are [label, function] pairs, the main one first. Focus goes to the
// main one, or back to `focus` when a sub-panel returns to its menu.
function dialog(name, caption, title, actions, focus = 0) {
  panel.dataset.name = dialogName = name
  $('caption').textContent = caption
  $('heading').textContent = title
  for (const key of ['options', 'training', 'instructions', 'results', 'problem'])
    $(key).hidden = key !== name
  const buttons = actions.map(([label, action], i) => {
    const button = text('button', 'button plate', '')
    if (i === actions.length - 1 && i) button.className = 'button quiet'
    else if (!i && name !== 'training') button.classList.add('primary')
    button.append(...[label].flat())
    button.onclick = action
    return button
  })
  $('choices').replaceChildren(...buttons)
  if (!panel.open) panel.showModal()
  // Whatever is too long for the screen can be scrolled with the keyboard too.
  const body = panel.querySelector('.body')
  body.scrollTop = 0
  if (body.scrollHeight > body.clientHeight) body.tabIndex = 0
  else body.removeAttribute('tabindex')
  buttons[focus].focus()
}
const home = () => {
  from = 0
  closePanel()
  screen('home')
  refresh()
  // After a ride there is no earlier focus to return to.
  if (document.activeElement === document.body) $('start').focus()
}
const back = () => {
  if (state !== 'paused') home()
  else if (dialogName === 'pause') resume()
  else pauseMenu({ instructions: 2, options: 3 }[dialogName])
}
const help = () => dialog('instructions', '', '操作方法', [['戻る', back]])
const options = () => dialog('options', '', '設定', [['完了', back]])
function pauseMenu(focus) {
  dialog(
    'pause',
    race.course.name,
    '一時停止',
    [
      ['レース再開', resume],
      ['リトライ', start],
      ['操作方法', help],
      ['設定', options],
      ['タイトルに戻る', home],
    ],
    focus,
  )
}
function pause() {
  if (state !== 'race') return
  screen('paused')
  pauseMenu()
}
function resume() {
  closePanel()
  // Keys belong to the bike now, not to the button that was pressed last.
  document.activeElement.blur()
  sound.unlock()
  screen('race')
  last = performance.now()
  render.loop(frame)
}
const seconds = (n) => n.toFixed(2) + ' 秒'
const signed = (n) => (n > 0 ? '+' : '−') + Math.abs(n).toFixed(2)
function finish() {
  screen('finished')
  const { course, basket, sections, time } = race
  const previous = bestOf(settings, course, mode())
  const record = !from && saveRun(settings, course, mode(), race)
  if (!from) save()
  $('finalTime').textContent = formatTime(time)
  $('basketResult').hidden = !basket
  if (basket) {
    const count = `${basket.count} / ${course.natas.length} 個`
    $('basketResult').replaceChildren(text('b', '', basket.boxes), '箱', text('span', '', count))
  }
  $('recordText').className = record ? 'best' : ''
  $('recordText').textContent = from
    ? '練習の記録は残りません'
    : record
      ? '自己ベスト更新' + (previous.time ? '　' + signed(time - previous.time) + ' 秒' : '')
      : basket
        ? `自己ベスト　${previous.basket.boxes} 箱　${previous.basket.count} 個`
        : '自己ベスト　' + formatTime(previous.time)
  // A practice run lists only the sections it covered from start to end.
  const ridden = course.sections.map((section, i) => ({ ...section, ...sections[i] })).filter(({ time }) => !from || time)
  $('sectionList').hidden = !ridden.length
  $('sectionList').replaceChildren(
    ...ridden.map(({ name, target, time, hit }, i) => {
      const item = document.createElement('li')
      const painted = tile(name, hit ? 'won' : '')
      painted.style.setProperty('--i', i)
      item.append(
        painted,
        portuguese('span', '', name),
        text('b', '', time ? seconds(time) : '--'),
        text('small', '', '目標 ' + target.toFixed(1)),
      )
      if (time) item.append(text('span', 'unseen', hit ? '達成' : '未達成'))
      return item
    }),
  )
  $('topSpeed').textContent = (race.maxSpeed * 3.6).toFixed(1) + ' km/h'
  $('longest').textContent = race.longestAir.toFixed(2) + ' 秒'
  $('jumps').textContent = race.jumps + ' 回'
  $('closeCalls').textContent = race.closeCalls + ' 回'
  dialog('results', course.name, race.falls ? '完走　復帰 ' + race.falls + ' 回' : '完走！', [
    ['もう一度走る', start],
    ['タイトルに戻る', home],
  ])
  sound.tone(1047, 0.35, 0.21)
}
// Screen readers get the news at most every 2.5 seconds, the latest one only.
let spokenAt = -Infinity,
  speech = 0
function say(words) {
  clearTimeout(speech)
  $('announcer').textContent = ''
  speech = setTimeout(
    () => {
      spokenAt = performance.now()
      $('announcer').textContent = words
    },
    Math.max(100, spokenAt + 2500 - performance.now()),
  )
}
// One message at a time, on a small plate under the direction sign.
function notice(parts, duration = 1, words) {
  noticeUntil = race.time + duration
  const note = text('div', 'note plate white', '')
  note.append(...parts)
  $('status').replaceChildren(note)
  say(words || parts.map((part) => part.textContent ?? part).filter(Boolean).join('、'))
}
function strike(side, hard) {
  if (!hard && race.time < impactUntil + 0.27 && impactUntil > 0) return
  impactUntil = race.time + 0.19
  const strength = hard ? 1 : race.player.kick || 0.8
  sound.strike(side, strength, hard)
  $('soundWord').textContent = hard ? 'CRASH!' : strength > 0.88 ? 'KRAK!' : 'BAM!'
  hitArt.classList.toggle('right', side > 0)
  hitArt.classList.toggle('wreck', hard)
  hitArt.classList.toggle('motion', settings.shake)
  if (hitArt.classList.contains('pop')) {
    hitArt.classList.remove('pop')
    void hitArt.getBoundingClientRect()
  }
  hitArt.classList.add('pop')
}
function event(name, side) {
  if (name === 'pass') sound.flyby(side, race.player.near, race.player.v)
  if (name === 'split') {
    const i = race.splits.length - 1
    const delta = race.time - bestOf(settings, race.course, mode()).splits[i]
    if (!from && !race.basket && Number.isFinite(delta)) {
      splitUntil = race.time + 1.5
      $('split').textContent = signed(delta)
      $('split').className = delta > 0 ? '' : 'ahead'
    }
    sound.tone(784)
    sound.tone(1047, 0.21, 0.16, 0.11)
  }
  // `side` carries the index for the next three.
  if (name === 'section') {
    const { time, hit } = race.sections[side]
    const { name, target } = race.course.sections[side]
    if (time) {
      const result = hit ? text('mark', '', '目標達成') : text('span', '', seconds(time - target) + '届かず')
      notice([tile(name, hit ? 'won' : ''), portuguese('span', '', name), text('b', '', seconds(time)), result], 2)
    }
    if (hit) sound.tone(1319, 0.42, 0.14, 0.2)
  }
  if (name === 'nata') sound.nata(side % 6)
  if (name === 'box') sound.box()
  if (name === 'fall') strike(race.player.strikeSide || 1, true)
  if (name === 'land') sound.impact(1.35 * race.player.bounce)
  if (name === 'bump') strike(side, false)
  if (name === 'splash') sound.splash(side, Math.min(1, race.player.v / 18))
  render?.event(name, race.player, side)
}
function toggleShake() {
  settings.shake = !settings.shake
  notice(['カメラの揺れ ' + (settings.shake ? 'オン' : 'オフ')])
  save()
  refresh()
}
async function start() {
  if (state === 'loading') return
  closePanel()
  screen('loading')
  sound.unlock()
  sound.tone(570)
  try {
    if (!render) {
      const { createRenderer } = await import('./render.js')
      // Load the sign typeface before painting the texture atlas.
      await document.fonts.load('italic 900 111px Barlow').catch(() => {})
      await document.fonts.ready
      render = await createRenderer($('world'), { onLost })
      $('engine').textContent = render.backend
    }
    const course = picked()
    await render.setCourse(course)
    race = new Descent(event, settings.assist, from, { course, natas: settings.natas })
    drawInstruments = instruments(course)
    $('basket').hidden = !settings.natas
    $('world').setAttribute('aria-label', course.scene + (settings.natas ? 'ナタを集めながら走ります。' : '最速タイムを目指します。'))
    $('mode').hidden = !from
    elapsed = -3
    readyAt = 0
    previousCount = -1
    noticeUntil = splitUntil = impactUntil = 0
    $('status').replaceChildren()
    screen('race')
    updateHud()
    render(race, settings)
    last = performance.now()
    if (document.hidden) pause()
    else render.loop(frame)
  } catch (e) {
    console.error(e)
    screen('home')
    $('problem').textContent =
      e.message === 'GPU'
        ? 'WebGPU と WebGL 2 のどちらも利用できません。ブラウザーのハードウェアアクセラレーションを有効にしてから、再読み込みしてください。'
        : 'コースの読み込みに失敗しました。ページを再読み込みしてください。'
    dialog('problem', '', '起動できませんでした', [
      ['再読み込み', () => location.reload()],
      ['閉じる', home],
    ])
  }
}
function updateHud() {
  const count = Math.ceil(readyAt - elapsed)
  if (count !== previousCount) {
    previousCount = count
    countdown(count)
  }
  drawInstruments(race, count > 0)
  $('hints').hidden = readyAt > 0 || elapsed > 0.5
  $('vignette').classList.toggle('hit', race.time < impactUntil)
  $('split').hidden = race.time >= splitUntil
  if (race.time >= noticeUntil) $('status').replaceChildren()
}
// Three tiles turn before the start. Back at a gate the view itself is the cue.
function countdown(count) {
  if (count >= 0) sound.tone(count ? 490 : 980, count ? 0.17 : 0.46)
  const face = count ? tile('', 'turn') : text('div', 'go plate', 'スタート')
  if (count) face.append(text('b', '', count))
  $('countdown').replaceChildren(...(readyAt > 0 || count < 0 ? [] : [face]))
}
function frame(now) {
  const dt = Math.max(0, (now - last) * 0.001)
  last = now
  // The clock and the rider stop at a crash. Sparks and dust fly on until the
  // rider is back at the gate.
  if (state === 'crashed') render(race, settings, dt)
  if (state !== 'race') return
  elapsed += Math.min(0.25, dt)
  // Fixed physics step keeps the collision response stable on slow devices.
  while (race.time + 1 / 120 <= elapsed && !race.player.finish && !race.failure) {
    race.tick(1 / 120, control)
  }
  updateHud()
  sound.update(elapsed >= readyAt ? race.player : null, control.brake || race.player.brake)
  render(race, settings, dt)
  if (race.failure) {
    screen('crashed')
    notice([text('span', '', race.failure), text('mark', '', '＋3 秒')], 0, race.failure + '、3秒加算')
    showFailureTimer = setTimeout(rejoin, 950)
  } else if (race.player.finish) finish()
}
// Back on the bike at the last gate. Nothing to press, one short count.
function rejoin() {
  const advice =
    race.failure === '飛距離不足'
      ? '手前から加速してジャンプ台へ'
      : race.failure === '着地コースを外れました'
        ? '踏み切る前にハンドルを正面へ'
        : 'カーブの手前で減速しよう'
  race.recover()
  readyAt = race.time
  elapsed = readyAt - 0.8
  previousCount = -1
  resume()
  $('world').animate(settings.shake ? { opacity: [0, 1], scale: [1.16, 1] } : { opacity: [0, 1] }, {
    duration: 750,
    easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
  })
  notice([advice], 1.8)
  if (document.hidden) pause()
}
$('dismiss').onclick = back
panel.oncancel = (e) => {
  e.preventDefault()
  back()
}
// Browsers may close a dialog on the second Esc without asking.
panel.onclose = () => {
  if (dialogName && !panel.open) back()
}
// Where `closedby` is missing, a press outside the panel closes it from here.
if (!('closedBy' in HTMLDialogElement.prototype))
  panel.onclick = (e) => {
    const b = panel.getBoundingClientRect()
    if (e.target === panel && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) back()
  }
$('start').onclick = start
$('practice').onclick = () => {
  const { name, practice } = picked()
  dialog('training', name, '区間練習', [
    ...practice.map(([place, gate]) => [
      [place, ' ', text('b', '', gate.toLocaleString('ja-JP') + ' m')],
      () => {
        from = gate
        start()
      },
    ]),
    ['戻る', back],
  ])
}
$('help').onclick = help
$('settings').onclick = options
$('stop').onclick = pause
$('view').onclick = toggleShake
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'KeyR' && !e.repeat && ['race', 'finished', 'crashed', 'paused'].includes(state)) {
    e.preventDefault()
    start()
    return
  }
  if (panel.open) return
  if (state === 'home' && e.code === 'Enter' && !document.activeElement.matches('button')) {
    e.preventDefault()
    start()
  } else if (state === 'race') {
    if (mappings[e.code]) {
      e.preventDefault()
      held.add(e.code)
      input()
    }
    if (e.repeat) return
    if (['Escape', 'KeyP'].includes(e.code)) {
      e.preventDefault()
      pause()
    }
    if (e.code === 'KeyH') {
      settings.showHud = !settings.showHud
      save()
      refresh()
    }
    if (e.code === 'KeyC') toggleShake()
  }
})
addEventListener('keyup', (e) => {
  held.delete(e.code)
  input()
})
addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
function watchCanvas(canvas) {
  canvas.addEventListener('contentvisibilityautostatechange', (e) => {
    if (e.skipped && document.hidden) pause()
  })
}
watchCanvas($('world'))
addEventListener('resize', () => {
  if (render && ['paused', 'finished', 'crashed'].includes(state)) render(race, settings)
})
// A lost GPU device cannot draw again. Replace the canvas so the next race
// starts a new renderer, and keep the run's records and settings.
function onLost() {
  const fresh = $('world').cloneNode()
  $('world').replaceWith(fresh)
  watchCanvas(fresh)
  render?.dispose()
  render = null
  if (state === 'home' || state === 'loading') return
  from = 0
  screen('home')
  refresh()
  $('problem').textContent =
    'GPUの描画が停止しました。もう一度レースを始めるか、ページを再読み込みしてください。記録と設定は残っています。'
  dialog('problem', '', '描画が中断されました', [
    ['タイトルに戻る', home],
    ['再読み込み', () => location.reload()],
  ])
}
