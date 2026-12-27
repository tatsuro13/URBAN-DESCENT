import { against, apart, clock, goalOf, goalTime, local, seconds, text, treatOf, within } from './words.js'

// The page after the finish: the time, what it is worth, and the way once more with a
// name, a time and a goal for every section.
const $ = (id) => document.getElementById(id)

export function finishPage() {
  const list = $('sectionList')

  // How the ride compares with the best one so far.
  function worth({ race, from, previous, record }) {
    if (from) return '練習の記録は残りません'
    const { basket, time, course } = race
    const best = basket ? previous.basket : previous.time
    if (record) {
      const gain = !basket && best && apart(time, best)
      return (best ? '自己ベスト更新' : '初めての記録') + (gain ? `　${gain} 秒` : '')
    }
    if (basket) return `自己ベスト ${best.boxes}箱、${best.count}${treatOf(course).unit}`
    const behind = apart(time, best)
    return `自己ベスト ${clock(best)}` + (behind ? `　${behind} 秒` : 'と同タイム')
  }

  // The start screen has asked for a time, and here is the answer. Those who did not ride
  // the whole course, or did not ride for time, were not asked.
  function answer({ race: { basket, time, course }, from }) {
    const goal = goalOf(course),
      won = within(time, goal),
      words = won ? `目標 ${goalTime(goal)} 達成` : `目標まで ${apart(time, goal).slice(1)} 秒`
    $('aim').className = won ? 'won' : ''
    // Nothing is left in it either, because the page is read out with its hidden parts.
    $('aim').hidden = !!(from || basket)
    $('aim').textContent = from || basket ? '' : words
  }

  function write(run) {
    const { race, from, record } = run
    const { course, basket, sections, time } = race
    // In the second mode the boxes come first, and the time is one of the things to know.
    const lead = basket
      ? [text('b', '', basket.boxes), text('small', '', ` / ${course.natas.length / 6}箱`)]
      : [text('b', '', clock(time))]
    $('final').replaceChildren(...lead)
    $('extra').replaceChildren(
      ...(basket ? [basket.count + treatOf(course).unit, clock(time)] : []).map((fact) => text('span', '', fact)),
    )
    $('recordText').textContent = worth(run)
    answer(run)
    // The tape at the finish. It takes the result along on its way across the screen.
    $('results').classList.toggle('best', record)
    $('ribbon').hidden = !record
    $('ribbon').replaceChildren(
      text('span', '', ''),
      text('strong', '', run.previous.time || run.previous.basket ? '自己ベスト更新' : '初めての記録'),
    )
    $('ribbon').firstChild.append(...lead.map((part) => part.cloneNode(true)))

    list.replaceChildren(
      ...course.sections.map(({ name, target }, i) => {
        // On a practice run some sections were never ridden, or only in part.
        const ridden = sections[i]?.time ? sections[i] : null
        const item = text('li', ridden ? (ridden.hit ? 'won' : '') : 'skipped', '')
        item.style.setProperty('--i', i)
        const shown = ridden && against(ridden, target)
        const goal = text('small', '', '')
        // Where there is little room the word for a goal that was reached is enough.
        goal.append(text('span', 'aim', '目標 '), target.toFixed(1) + (ridden?.hit ? ' 達成' : ''))
        if (shown?.late) goal.append(text('span', 'unseen', `、${shown.late}秒届かず`))
        item.append(local(course, 'span', '', name), text('b', '', shown ? shown.time : ''), goal)
        return item
      }),
    )
    $('topSpeed').textContent = (race.maxSpeed * 3.6).toFixed(1) + ' km/h'
    $('jumps').textContent = race.jumps + ' 回'
    $('longest').textContent = seconds(race.longestAir) + ' 秒'
    $('closeCalls').textContent = race.closeCalls + ' 回'
  }

  // Every label hangs on a thread from its tick on the line. Where sections are short the
  // labels move apart, and the thread goes round the corner to the tick. On an upright
  // screen they are a plain list.
  function hang({ box: [x0, y0, x1, y1], shape, marks }) {
    const items = [...list.children],
      threads = $('threads')
    const spread = getComputedStyle(list).display !== 'grid'
    threads.replaceChildren()
    for (const item of items) item.style.translate = ''
    if (!spread) return
    const { left, top, bottom } = list.getBoundingClientRect(),
      own = threads.getBoundingClientRect()
    const ticks = items.map((_, i) => x0 + (x1 - x0) * marks[i])
    const wide = items.map((item) => item.offsetWidth)
    const at = [...ticks]
    for (let i = 1; i < at.length; i++) at[i] = Math.max(at[i], at[i - 1] + wide[i - 1])
    let end = Math.max(x1, x0 + wide.reduce((sum, w) => sum + w))
    for (let i = at.length - 1; i >= 0; i--) end = at[i] = Math.min(at[i], end - wide[i])
    const from = ticks.map((_, i) => y0 + (y1 - y0) * shape[Math.round(marks[i] * (shape.length - 1))])
    // They all turn at one angle, which gets flatter where there is little room below the ticks.
    const aside = at.map((x, i) => Math.abs(x - ticks[i]))
    const steep = Math.min(1, ...aside.map((far, i) => (top - from[i] - 8) / Math.max(1, far)))
    for (const [i, item] of items.entries()) {
      item.style.translate = `${at[i] - left}px`
      const thread = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      const y = (v) => (v - own.top).toFixed(1),
        x = (v) => (v - own.left).toFixed(1)
      const turn = top - steep * aside[i]
      thread.setAttribute('d', `M${x(ticks[i])} ${y(from[i])}V${y(turn)}L${x(at[i])} ${y(top)}V${y(bottom)}`)
      thread.style.setProperty('--i', i)
      thread.setAttribute('pathLength', 1)
      threads.append(thread)
    }
  }

  return { write, hang }
}
