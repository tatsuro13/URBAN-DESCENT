import test from 'node:test'
import assert from 'node:assert/strict'
import { courses } from '../src/courses/index.js'
import { toBeat } from '../src/home.js'
import { bendSign } from '../src/instruments.js'
import { against, apart, clock, goalOf, goalTime } from '../src/words.js'

test('what is said about two times never contradicts what can be read of them', () => {
  assert.equal(clock(130.352), '2:10.35')
  assert.equal(clock(129.12), '2:09.12')
  assert.equal(apart(130.352, 129.12), '+1.23')
  assert.equal(apart(129.12, 130.352), '−1.23')
  // As far apart as before, but between the two that are shown lies a hundredth more.
  assert.equal(clock(129.119), '2:09.11')
  assert.equal(apart(130.351, 129.119), '+1.24')
  // Both read the same.
  assert.equal(apart(130.359, 130.351), '')
  // As a computer adds them up it is a little less than three tenths.
  assert.equal(clock(0.1 + 0.2), '0:00.30')
  assert.equal(clock(59.999), '0:59.99')
})

test('a goal that was missed is missed by a hundredth at least', () => {
  assert.deepEqual(against({ time: 29.451, hit: true }, 30.2), { time: '29.45', late: '' })
  assert.deepEqual(against({ time: 30.62, hit: false }, 30.2), { time: '30.62', late: '0.42' })
  assert.deepEqual(against({ time: 30.204, hit: false }, 30.2), { time: '30.21', late: '0.01' })
})

test('at the finish stands what there is to beat', () => {
  for (const course of courses) {
    const goal = goalOf(course),
      wanted = goalTime(goal)
    assert.match(wanted, /^2:\d\d\.\d$/)
    const none = toBeat(course, {}, false)
    assert.deepEqual([none.word, none.value, none.won], ['目標', wanted, false])
    // The goal stays in sight until it is reached.
    const slower = toBeat(course, { time: goal + 5 }, false)
    assert.deepEqual([slower.above, slower.word, slower.won], ['目標 ' + wanted, 'ベスト', false])
    // A thousandth too late, and nobody could read it.
    assert.equal(toBeat(course, { time: goal + 0.001 }, false).won, true)
    const faster = toBeat(course, { time: goal - 1 }, false)
    assert.deepEqual([faster.value, faster.won], [clock(goal - 1), true])
    assert.ok(!faster.above.includes('目標'))
    assert.equal(toBeat(course, {}, true).value, `0 / ${course.natas.length / 6}箱`)
    assert.equal(toBeat(course, { basket: { boxes: 12 } }, true).value, `12 / ${course.natas.length / 6}箱`)
  }
})

test('the sign of a bend turns as far as the bend and stays on its grid', () => {
  const points = (sign) => [...sign.matchAll(/(-?[\d.]+) (-?[\d.]+)(?=[MLA]|$)/g)].map((m) => [+m[1], +m[2]])
  for (const delta of [22, 45, 60, 90, 120, 180, -90]) {
    for (const [x, y] of points(bendSign(delta))) {
      assert.ok(x > 0 && x < 24 && y > 0 && y < 24, `${delta}: ${x} ${y}`)
    }
  }
  // Left and right are the same sign, turned over in the stylesheet.
  assert.equal(bendSign(-60), bendSign(60))
  const heading = (delta) => {
    const [, , out, tip] = points(bendSign(delta))
    return (Math.atan2(tip[0] - out[0], out[1] - tip[1]) * 180) / Math.PI
  }
  // One can see to which side a gentle one goes.
  assert.equal(bendSign(25), bendSign(45))
  assert.ok(Math.abs(heading(45) - 45) < 2)
  assert.ok(Math.abs(heading(110) - 110) < 2)
})
