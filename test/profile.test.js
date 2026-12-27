import test from 'node:test'
import assert from 'node:assert/strict'
import { courses } from '../src/courses/index.js'
import { marksOf, profileOf, sectionAt } from '../src/profile.js'
import { clock } from '../src/words.js'

for (const course of courses) {
  test(`${course.id}: the profile falls from the start to the finish and never climbs`, () => {
    // A wide screen, a phone and the corner of a race.
    for (const width of [2100, 342, 176]) {
      const line = profileOf(course, width)
      assert.equal(line.length, 241)
      assert.equal(line[0], 0)
      assert.equal(line.at(-1), 1)
      for (let i = 1; i < line.length; i++) {
        const fall = line[i] - line[i - 1]
        assert.ok(fall >= 0 && fall < 0.06, `${width} px, piece ${i}: ${fall}`)
      }
    }
  })

  test(`${course.id}: every section has its mark, and there are always eight`, () => {
    const marks = marksOf(course),
      { sections } = course
    assert.equal(marks.length, 8)
    assert.ok(marks.every((u, i) => u >= 0 && u <= 1 && (!i || u >= marks[i - 1])))
    assert.deepEqual(marks.slice(sections.length), Array(8 - sections.length).fill(1))
    for (const i of sections.keys()) assert.equal(sectionAt(marks, marks[i] + 1e-6), i)
    assert.equal(sectionAt(marks, 0), 0)
    assert.equal(sectionAt(marks, 1), sections.length - 1)
  })
}

test('the clock cuts off what is behind the hundredths', () => {
  for (const [secs, shown] of [[0, '0:00.00'], [59.999, '0:59.99'], [60, '1:00.00'], [130.353, '2:10.35']]) {
    assert.equal(clock(secs), shown)
  }
})
