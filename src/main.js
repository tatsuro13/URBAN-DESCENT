import { Descent, finishLine, drop } from './descent.js'
import { Race, length, formatTime } from './race.js'
import { Sound } from './audio.js'

const $ = (id) => document.getElementById(id)
const panel = $('panel'),
  game = $('game')
const sound = new Sound()
const motion = matchMedia('(prefers-reduced-motion: reduce)')
let porto = true
const settings = {
  assist: true,
  showHud: true,
  cameraMode: 'follow',
  quality: 'auto',
  shake: !motion.matches,
  volume: true,
  best: 0,
}
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('ud-settings-1') || '{}'))
  settings.bestSplits ??= settings.splits
} catch {}
function save() {
  try {
    localStorage.setItem('ud-settings-1', JSON.stringify(settings))
  } catch {}
}
function icon(id, name, label) {
  $(id)
    .querySelector('use')
    .setAttribute('href', '#' + name)
  $(id).title = label
  $(id).setAttribute('aria-label', label)
}
// Keep records from each route revision separate.
const recordKey = () => (porto ? (settings.assist ? 'portoLanesAssist' : 'portoLanesManual') : 'best')
function refresh() {
  const best = settings[recordKey()]
  $('best').textContent = best ? formatTime(best) : '--:--.---'
  $('assist').checked = settings.assist
  $('showHud').checked = settings.showHud
  game.classList.toggle('clean', porto && !settings.showHud)
  $('assist').disabled = game.dataset.state === 'paused'
  $('solo').setAttribute('aria-pressed', porto)
  $('pack').setAttribute('aria-pressed', !porto)
  game.dataset.course = porto ? 'porto' : 'classic'
  const cover = $('cover')
  const image = cover.dataset[game.dataset.course]
  if (cover.getAttribute('src') !== image) cover.setAttribute('src', image)
  $('locationName').textContent = porto ? 'PORTO' : 'SAN FRANCISCO'
  $('distance').textContent = porto ? finishLine / 1000 + ' km' : '1.8 km'
  $('elevation').textContent = porto ? '−' + drop + ' m' : '−270 m'
  icon('view', 'camera', porto ? 'カメラの揺れ (C)' : '視点切替 (C)')
  $('cameraMode').value = settings.cameraMode
  $('quality').value = settings.quality
  $('volume').checked = settings.volume
  $('shake').checked = settings.shake
  sound.set(settings.volume)
  icon('sound', settings.volume ? 'audio' : 'mute', settings.volume ? 'サウンドをオフ' : 'サウンドをオン')
  $('sound').setAttribute('aria-pressed', settings.volume)
}
refresh()
$('solo').onclick = () => {
  porto = true
  refresh()
}
$('pack').onclick = () => {
  porto = false
  refresh()
}
for (const id of ['cameraMode', 'quality', 'volume', 'shake', 'assist', 'showHud']) {
  $(id).onchange = () => {
    settings[id] = $(id).type === 'checkbox' ? $(id).checked : $(id).value
    refresh()
    save()
    sound.unlock()
    sound.tone(600)
    if (state === 'paused') render(race, settings)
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
  if (document.fullscreenElement) icon('full', 'shrink', '全画面を終了')
  else icon('full', 'expand', '全画面表示')
})
const held = new Set(),
  touches = new Map()
const control = {}
let jumpQueued = false
const mappings = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'pedal',
  KeyW: 'pedal',
  ArrowDown: 'brake',
  KeyS: 'brake',
  Space: 'jump',
}
function input() {
  for (const k of Object.values(mappings)) control[k] = false
  for (const key of held) control[porto && key === 'Space' ? 'brake' : mappings[key]] = true
  for (const el of touches.values()) control[el.dataset.hold] = true
}
const dragZone = $('dragZone')
let finger = null
dragZone.onpointerdown = (e) => {
  if (!porto || state !== 'race' || e.button !== 0 || finger) return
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
  jumpQueued = false
  held.clear()
  touches.forEach((el) => el.classList.remove('down'))
  touches.clear()
  input()
}
for (const el of document.querySelectorAll('[data-hold]')) {
  el.onpointerdown = (e) => {
    if (state !== 'race') return
    e.preventDefault()
    if (el.dataset.hold === 'jump') jumpQueued = true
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
  race,
  prepare,
  render,
  dialogName = '',
  last = 0,
  elapsed = 0,
  readyAt = 0,
  previousCount = 0,
  noticeUntil = 0,
  impactUntil = 0,
  raf = 0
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
  $('full').hidden = !home || !document.fullscreenEnabled
  $('settings').hidden = !home
  $('assist').disabled = next === 'paused'
  $('view').hidden = $('stop').hidden = home
  if (next !== 'race') {
    release()
    sound.update(null)
    cancelAnimationFrame(raf)
  }
}
screen('home')

function closePanel() {
  dialogName = ''
  panel.close()
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}
function dialog(name, caption, title, actions) {
  dialogName = name
  $('caption').textContent = caption
  $('heading').textContent = title
  for (const key of ['options', 'instructions', 'results', 'problem', 'wipeout']) $(key).hidden = key !== name
  $('choices').replaceChildren()
  for (const [i, [label, action]] of actions.entries()) {
    const btn = document.createElement('button')
    btn.className = i === 0 ? 'action primary' : i === 1 ? 'action ghost' : 'text'
    const span = document.createElement('span')
    span.textContent = label
    btn.append(span)
    btn.onclick = action
    $('choices').append(btn)
  }
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
  $('choices').firstChild.focus({ preventScroll: true })
}
const home = () => {
  closePanel()
  screen('home')
  refresh()
}
const back = () => {
  if (state === 'paused') {
    if (dialogName === 'pause') resume()
    else pauseMenu()
  } else home()
}
const help = () => dialog('instructions', 'CONTROLS', '操作方法', [['戻る', back]])
const options = () => dialog('options', 'SETTINGS', '設定', [['完了', back]])
function pauseMenu() {
  dialog('pause', 'PAUSED', '一時停止', [
    ['レース再開', resume],
    ['リトライ', start],
    ['操作方法', help],
    ['設定', options],
    ['タイトルに戻る', home],
  ])
}
function pause() {
  if (state !== 'race') return
  screen('paused')
  pauseMenu()
}
function resume() {
  closePanel()
  sound.unlock()
  screen('race')
  last = performance.now()
  raf = requestAnimationFrame(frame)
}
function finish() {
  screen('finished')
  const key = recordKey()
  const record = !settings[key] || race.time < settings[key]
  if (record) {
    settings[key] = race.time
    settings[key + 'Splits'] = race.splits
    save()
  }
  $('finalTime').textContent = formatTime(race.time)
  $('topSpeed').textContent = (race.maxSpeed * 3.6).toFixed(1) + ' km/h'
  $('jumps').textContent = race.jumps + ' 回'
  if (porto) $('closeCalls').textContent = race.closeCalls + ' 回'
  $('recordText').textContent = record ? '自己ベスト更新！' : 'ベストタイム　' + formatTime(settings[key])
  dialog(
    'results',
    porto ? 'FINISH　/　PORTO' : 'FINISH　/　SAN FRANCISCO',
    porto ? (race.falls ? '完走　復帰 ' + race.falls + ' 回' : '完走！') : race.rank + ' 位　/　6 人',
    [
      ['もう一度走る', start],
      ['タイトルに戻る', home],
    ],
  )
  for (const [i, hz] of [523, 659, 784, 1047].entries()) sound.tone(hz, 0.45, 0.21, i * 0.115)
}
function notice(msg, duration = 0.87) {
  noticeUntil = race.time + duration
  $('status').textContent = msg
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
    const delta = race.time - settings[recordKey() + 'Splits']?.[i]
    const split = Number.isFinite(delta)
      ? (delta > 0 ? '+' : '') + delta.toFixed(2) + ' 秒'
      : formatTime(race.time)
    if (!porto || Number.isFinite(delta)) notice('CP ' + (i + 1) + '　' + split, 1.5)
    sound.tone(784)
    sound.tone(1047, 0.21, 0.16, 0.11)
  }
  if (name === 'jump' && !porto) notice('JUMP')
  if (name === 'fall') strike(race.player.strikeSide || 1, true)
  if (name === 'land') sound.impact(porto ? 1.35 * race.player.bounce : 0.68)
  if (name === 'crash' || name === 'bump') strike(side || Math.sign(race.player.x) || 1, name === 'crash')
}
function switchView() {
  if (porto) {
    settings.shake = !settings.shake
    notice('カメラの揺れ ' + (settings.shake ? 'ON' : 'OFF'))
  } else settings.cameraMode = settings.cameraMode === 'helmet' ? 'follow' : 'helmet'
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
    if (!prepare) {
      const { createRenderer } = await import('./render.js')
      // The title no longer loads the italic face used by the canvas signs.
      await document.fonts.load('italic 900 111px Barlow').catch(() => {})
      await document.fonts.ready
      prepare = await createRenderer($('world'))
    }
    render = await prepare(porto)
    race = porto ? new Descent(event, settings.assist) : new Race(event)
    elapsed = -3
    readyAt = 0
    previousCount = -1
    noticeUntil = impactUntil = 0
    $('status').textContent = ''
    screen('race')
    updateHud()
    render(race, settings)
    last = performance.now()
    if (document.hidden) pause()
    else raf = requestAnimationFrame(frame)
  } catch (e) {
    console.error(e)
    screen('home')
    $('problem').textContent =
      e.message === 'WebGL2'
        ? 'WebGL 2 を利用できません。ブラウザのハードウェアアクセラレーションを有効にしてから、再読み込みしてください。'
        : 'コースの読み込みに失敗しました。ページを再読み込みしてください。'
    dialog('problem', 'URBAN DESCENT', '起動できませんでした', [
      ['再読み込み', () => location.reload()],
      ['閉じる', home],
    ])
  }
}
function updateHud() {
  const count = Math.ceil(readyAt - elapsed)
  if (count !== previousCount) {
    previousCount = count
    $('countdown').textContent = count > 0 ? count : count === 0 ? 'GO!' : ''
    if (count >= 0) sound.tone(count ? 490 : 980, count ? 0.17 : 0.46)
  }
  const p = race.player
  $('timer').textContent = formatTime(race.time)
  const distance = porto ? finishLine : length
  $('remaining').textContent = '残り ' + Math.ceil(distance - p.s).toLocaleString('ja-JP') + ' m'
  $('completed').style.transform = 'scaleX(' + p.s / distance + ')'
  if (!porto) $('place').textContent = race.rank
  $('speed').textContent = Math.round(p.v * 3.6)
  $('rpm').style.transform = 'scaleX(' + p.v / 29.5 + ')'
  $('hints').hidden = elapsed > (porto ? 1 : 7)
  $('vignette').classList.toggle('hit', race.time < impactUntil)
  if (race.time >= noticeUntil) $('status').textContent = ''
}
function frame(now) {
  if (state !== 'race') return
  const dt = Math.max(0, (now - last) * 0.001)
  last = now
  elapsed += Math.min(0.25, dt)
  // Fixed physics step keeps the collision response stable on slow devices.
  while (race.time + 1 / 120 <= elapsed && !race.player.finish && !race.failure) {
    // A short tap can start and end between two animation frames.
    race.tick(1 / 120, jumpQueued ? { ...control, jump: true } : control)
    jumpQueued = false
  }
  updateHud()
  sound.update(race.player, control.brake || race.player.brake)
  render(race, settings, dt)
  if (race.failure) {
    screen('crashed')
    showFailureTimer = setTimeout(showFailure, 530)
  } else if (race.player.finish) finish()
  else raf = requestAnimationFrame(frame)
}
function showFailure() {
  $('wipeout').textContent =
    Math.floor(race.player.s) +
    ' m 地点。' +
    (race.failure === '飛距離不足'
      ? '手前から加速してジャンプ台へ。'
      : race.failure === '着地コースを外れました'
        ? '踏み切る前にハンドルを正面へ戻そう。'
        : 'カーブの手前で減速しよう。')
  dialog('wipeout', 'PORTO　/　' + Math.floor(race.player.s) + ' M', race.failure, [
    [
      '直前のゲートから復帰（＋3秒）',
      () => {
        race.recover()
        readyAt = race.time
        elapsed = readyAt - 2
        previousCount = -1
        resume()
      },
    ],
    ['最初からやり直す', start],
    ['タイトルに戻る', home],
  ])
}
$('dismiss').onclick = back
panel.oncancel = (e) => {
  e.preventDefault()
  back()
}
panel.onclick = (e) => {
  if (e.target !== panel) return
  const b = panel.getBoundingClientRect()
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) back()
}
$('start').onclick = start
$('help').onclick = help
$('settings').onclick = options
$('stop').onclick = pause
$('view').onclick = switchView
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'KeyR' && !e.repeat && ['race', 'finished', 'crashed', 'paused'].includes(state)) {
    e.preventDefault()
    start()
    return
  }
  if (panel.open) return
  if (state === 'home' && e.code === 'Enter' && document.activeElement === document.body) {
    e.preventDefault()
    start()
  } else if (state === 'race') {
    if (!porto && e.code === 'Space' && !e.repeat) jumpQueued = true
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
    if (e.code === 'KeyH' && porto) {
      settings.showHud = !settings.showHud
      save()
      refresh()
    }
    if (e.code === 'KeyC') switchView()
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
$('world').addEventListener('contentvisibilityautostatechange', (e) => {
  if (e.skipped && document.hidden) pause()
})
addEventListener('resize', () => {
  if (state === 'paused' || state === 'finished') render(race, settings)
})
$('world').addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  pause()
})
$('world').addEventListener('webglcontextrestored', () => {
  if (race && state === 'paused') render(race, settings)
})
