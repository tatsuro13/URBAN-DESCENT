import test from 'node:test'
import assert from 'node:assert/strict'
import { bestOf, saveRun } from '../src/records.js'

const porto = { id: 'porto', sections: [{}, {}, {}] }
const douro = { id: 'douro', sections: [{}, {}] }
const run = (state) => ({ time: 100, splits: [10, 20], sections: [], basket: null, ...state })

test('rides from before bends had to be steered stay saved, but nobody has to beat them', () => {
  const old = { portoRiverAssist: 121.2, portoRiverAssistTiles: [true, true, true], douroManualNatas: {} }
  const settings = { ...old }
  assert.deepEqual(bestOf(settings, porto, { assist: true }), bestOf({}, porto, { assist: true }))
  assert.equal(bestOf(settings, porto, { assist: true }).time, undefined)
  assert.equal(bestOf(settings, douro, { assist: false, natas: true }).basket, undefined)
  assert.equal(saveRun(settings, porto, { assist: true }, run({ time: 131 })), true)
  assert.equal(saveRun(settings, douro, { assist: true }, run({ time: 140 })), true)
  assert.equal(bestOf(settings, porto, { assist: true }).time, 131)
  for (const [key, value] of Object.entries(old)) assert.equal(settings[key], value)
})

test('a faster time replaces the record of its own course and assist setting only', () => {
  const settings = { portoAssist2: 120 }
  assert.equal(saveRun(settings, porto, { assist: true }, run({ time: 121 })), false)
  assert.equal(saveRun(settings, porto, { assist: true }, run({ time: 119 })), true)
  assert.equal(saveRun(settings, douro, { assist: true }, run({ time: 200 })), true)
  assert.equal(settings.portoAssist2, 119)
  assert.equal(bestOf(settings, douro, { assist: true }).time, 200)
  assert.equal(bestOf(settings, porto, { assist: false }).time, undefined)
})

test('section tiles add up over several runs', () => {
  const settings = {}
  const hit = (...list) => list.map((hit) => ({ time: 1, hit }))
  saveRun(settings, porto, { assist: true }, run({ sections: hit(true, false, false) }))
  saveRun(settings, porto, { assist: true }, run({ time: 150, sections: hit(false, false, true) }))
  assert.deepEqual(bestOf(settings, porto, { assist: true }).tiles, [true, false, true])
  assert.deepEqual(bestOf(settings, douro, { assist: true }).tiles, [false, false])
})

test('a nata run is ranked by boxes, then natas, then time, and leaves the time trial alone', () => {
  const settings = {}
  const mode = { assist: true, natas: true }
  const eaten = (boxes, count, time) => run({ time, basket: { boxes, count } })
  assert.equal(saveRun(settings, porto, mode, eaten(5, 60, 140)), true)
  assert.equal(saveRun(settings, porto, mode, eaten(4, 90, 100)), false)
  assert.equal(saveRun(settings, porto, mode, eaten(5, 61, 150)), true)
  assert.equal(saveRun(settings, porto, mode, eaten(5, 61, 149)), true)
  assert.deepEqual(bestOf(settings, porto, mode).basket, { boxes: 5, count: 61, time: 149 })
  assert.equal(bestOf(settings, porto, { assist: true }).time, undefined)
})
