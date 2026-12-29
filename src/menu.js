import { courses } from './courses/index.js'
import { finishPage } from './results.js'
import { metres, text, treatOf } from './words.js'

// The menus. One dialog lies over the whole screen and turns its pages: a pause, places to
// practise, settings, how to ride, results, trouble. On each of them one line is filled,
// the one that is meant. `turned` hears which page is open, and nothing when it closes.
const $ = (id) => document.getElementById(id)

export function menus({ settings, act, now, turned }) {
  const panel = $('panel'),
    game = $('game')
  const finish = finishPage()
  // The page, and on it the gate that somebody is about to choose.
  let page = '',
    gate = 0
  const picked = () => courses.find(({ id }) => id === settings.course)

  for (const id of ['volume', 'shake', 'assist', 'showHud']) $(id).onchange = () => act.change(id, $(id).checked)
  const qualities = [...panel.querySelectorAll('input[name=quality]')]
  for (const radio of qualities) radio.onchange = () => act.change('quality', radio.value)

  function close() {
    if (!page) return
    page = ''
    delete game.dataset.menu
    if (panel.open) panel.close()
    // The browser gives the keyboard back to the button that opened the menu. On the bike
    // the space bar is the brake and must not press it.
    if (now.state !== 'home') document.activeElement?.blur()
    turned('')
  }
  function refresh() {
    const { unit, meaning, name } = treatOf(picked())
    $('treatRule').textContent = `${name}は6${unit}で1箱。`
    $('treatNote').textContent = `${meaning}${name}集めでは、`
    for (const id of ['assist', 'showHud', 'volume', 'shake']) $(id).checked = settings[id]
    for (const radio of qualities) radio.checked = radio.value === settings.quality
    // The bike keeps the help it started with.
    const busy = now.state === 'paused'
    $('assist').disabled = busy
    $('assistNote').textContent = busy
      ? 'レース中は切り替えられません。'
      : '自動で減速し、切りすぎを抑えます。記録は別々。'
  }
  // `lines` are what one can press: a label, what happens, and what else the button needs.
  function show(next, title, lines, focus = 0, caption = '') {
    page = panel.dataset.page = game.dataset.menu = next
    refresh()
    $('heading').textContent = title
    $('caption').textContent = caption
    // Read out when the page opens, because the keyboard stands on a button at once.
    const about = { pause: 'here', results: 'final recordText aim caption', problem: 'problem' }
    panel.setAttribute('aria-describedby', about[next] ?? 'caption')
    for (const el of panel.querySelectorAll('.page')) el.hidden = el.id !== next
    const buttons = lines.map(([label, action, more]) => {
      const button = text('button', '', '')
      button.append(text('span', '', label))
      button.onclick = action
      more?.(button)
      return button
    })
    $('choices').replaceChildren(...buttons)
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
    ;(stops()[focus] ?? buttons[0]).focus()
    turned(next)
  }
  function open(next, focus) {
    if (next === 'instructions') show(next, '操作方法', [['戻る', back]])
    if (next === 'options') show(next, '設定', [['完了', back]])
    if (next === 'pause') {
      const lines = [
        ['レース再開', act.resume, (button) => (button.dataset.act = 'resume')],
        ['リトライ', act.again],
        ['操作方法', () => open('instructions')],
        ['設定', () => open('options')],
        ['タイトルに戻る', act.home],
      ]
      show(next, '一時停止', lines, focus)
    }
    if (next === 'training') {
      const { practice, finishLine } = picked()
      const places = practice.toSorted(([, a], [, b]) => a - b)
      const lines = places.map(([place, from]) => [
        place,
        () => act.start(from),
        (button) => {
          button.append(text('small', '', '残り ' + metres(finishLine - from)))
          button.onfocus = () => {
            gate = from
            if (page === next) turned(next)
          }
        },
      ])
      show(next, '区間練習', [...lines, ['戻る', back]], 0, '選んだ地点からゴールまで走ります。')
    }
  }
  // One step back, for the last button of a page and for Escape.
  function back() {
    if (page === 'pause') act.resume()
    else if (now.state === 'paused') open('pause', { instructions: 2, options: 3 }[page])
    else if (now.state === 'finished') act.home()
    else close()
  }
  panel.oncancel = (e) => {
    e.preventDefault()
    back()
  }
  // A browser may close it without asking when Escape is pressed again and again.
  panel.onclose = () => {
    if (page && !panel.open) back()
  }

  // ------------------------------------------------- from line to line, as in a game
  // What the keyboard can stand on. Of a choice between several it is the one that is chosen.
  const stop = 'button, input:enabled:not([type=radio]:not(:checked))'
  const stops = () => [...panel.querySelectorAll(stop)].filter((el) => el.checkVisibility())
  // The filled line stays when the window has lost the keyboard, as it does in the pause
  // that follows from that. `:focus` alone would not.
  panel.addEventListener('focusin', (e) => {
    for (const line of panel.querySelectorAll('.meant')) line.classList.remove('meant')
    e.target.closest('.row, #choices button')?.classList.add('meant')
  })
  panel.onkeydown = (e) => {
    const { target, code } = e,
      by = { ArrowUp: -1, ArrowDown: 1 }[code],
      aside = { ArrowLeft: -1, ArrowRight: 1 }[code]
    if (target.type === 'checkbox' && (aside || code === 'Enter')) {
      // On stands to the left of off.
      if (aside ? target.checked !== aside < 0 : !e.repeat) target.click()
    } else if (by || (aside && target.matches('button'))) {
      const all = stops()
      all.at((all.indexOf(target) + (by || aside)) % all.length).focus()
    } else return
    e.preventDefault()
  }
  // The mouse means a line as the keys do, so there is never more than one that is filled.
  panel.onpointerover = (e) => {
    const line = e.pointerType === 'mouse' && e.target.closest('button, .row')
    const found = line && (line.matches(stop) ? line : line.querySelector(stop))
    if (found && found !== document.activeElement) found.focus({ preventScroll: true })
  }

  return {
    open,
    close,
    get busy() {
      return panel.open
    },
    get page() {
      return page
    },
    get gate() {
      return gate
    },
    refresh,
    results(run) {
      const lines = [
        ['もう一度走る', act.again],
        ['タイトルに戻る', act.home],
      ]
      finish.write(run)
      show('results', '完走', lines, 0, run.race.falls ? `転倒 ${run.race.falls} 回、＋${3 * run.race.falls} 秒` : '')
    },
    // Names, times and goals go where the line has its sections.
    hang: finish.hang,
    problem(kind) {
      const [title, words] = {
        gpu: [
          'このブラウザーでは走れません',
          'WebGPU と WebGL 2 のどちらも使えません。ブラウザーの設定でハードウェアアクセラレーションを有効にして、再読み込みしてください。',
        ],
        load: [
          'コースを読み込めませんでした',
          '通信が切れたか、ファイルが見つかりません。接続を確かめて、再読み込みしてください。',
        ],
        lost: [
          '描画が止まりました',
          'グラフィックスの処理が中断されました。再読み込みするか、タイトルに戻ってください。記録と設定は残っています。',
        ],
      }[kind]
      $('problem').textContent = words
      show('problem', title, [
        ['再読み込み', () => location.reload()],
        ['タイトルに戻る', back],
      ])
    },
  }
}
