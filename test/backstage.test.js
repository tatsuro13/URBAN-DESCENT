import test from 'node:test'
import assert from 'node:assert/strict'
import { backstage } from '../src/backstage.js'

// An engine that builds a place in ten steps, each in a task of its own.
function stand({ fail } = {}) {
  const calls = []
  const engine = {
    async setCourse(course, signal, report) {
      calls.push('build ' + course)
      for (let i = 1; i <= 10; i++) {
        await new Promise((done) => setTimeout(done))
        if (signal.aborted) calls.push('drop ' + course)
        signal.throwIfAborted()
        if (fail?.()) throw Error('no road')
        report(i / 10)
      }
    },
    async prepare({ course }, options, report) {
      calls.push('prepare ' + course)
      report(1)
    },
  }
  return { calls, create: async () => engine }
}
const on = (course) => ({ course })

test('whoever picks another place gets the last one, and the earlier one is dropped half built', async () => {
  const { calls, create } = stand()
  const { want } = backstage({ canvas: () => null, create })
  const first = want(on('Porto'), {})
  await new Promise((done) => setTimeout(done, 5))
  const second = want(on('Douro'), {})
  const third = want(on('Kyoto'), {})
  await assert.rejects(first, { name: 'AbortError' })
  await assert.rejects(second, { name: 'AbortError' })
  await third
  assert.deepEqual(calls, ['build Porto', 'drop Porto', 'build Kyoto', 'prepare Kyoto'])
})

test('the start waits for the work that is going on already', async () => {
  const { calls, create } = stand()
  const { want } = backstage({ canvas: () => null, create })
  const quietly = want(on('Porto'), {})
  await new Promise((done) => setTimeout(done, 5))
  await Promise.all([quietly, want(on('Porto'), {})])
  // Building a place that stands is up to the engine, which sees that at once.
  assert.deepEqual(calls, ['build Porto', 'prepare Porto', 'build Porto', 'prepare Porto'])
})

test('progress runs from nothing to the end and never back', async () => {
  const told = []
  const { want } = backstage({ canvas: () => null, create: stand().create, report: (share) => told.push(share) })
  await want(on('Porto'), {})
  assert.equal(told[0], 0)
  assert.equal(told.at(-1), 1)
  assert.deepEqual(
    told,
    told.toSorted((a, b) => a - b),
  )
})

test('a start pressed while the place is being built does not set the progress back', async () => {
  const told = []
  const { want } = backstage({ canvas: () => null, create: stand().create, report: (share) => told.push(share) })
  const quietly = want(on('Porto'), {})
  await new Promise((done) => setTimeout(done, 5))
  await Promise.all([quietly, want(on('Porto'), {})])
  assert.deepEqual(
    told,
    told.toSorted((a, b) => a - b),
  )
  // A change of the settings later on makes new shaders, and somebody waits for them again.
  told.length = 0
  await want(on('Porto'), {})
  assert.ok(told[0] < 1)
  assert.equal(told.at(-1), 1)
})

test('news of a place that nobody wants any more is not told', async () => {
  const told = []
  let late
  const engine = {
    async setCourse(course, signal, report) {
      if (course === 'Porto') late = report
    },
    async prepare() {},
  }
  const { want } = backstage({ canvas: () => null, create: async () => engine, report: (share) => told.push(share) })
  await want(on('Porto'), {})
  const next = want(on('Douro'), {})
  told.length = 0
  late(1)
  assert.deepEqual(told, [])
  await next
})

test('a place that could not be built can be asked for again', async () => {
  let broken = true
  const { create } = stand({ fail: () => broken })
  const { want } = backstage({ canvas: () => null, create })
  await assert.rejects(want(on('Porto'), {}), /no road/)
  broken = false
  assert.equal(await want(on('Porto'), {}), await create())
})
