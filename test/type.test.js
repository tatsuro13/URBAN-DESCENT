import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { brotliDecompressSync } from 'node:zlib'
import { courses } from '../src/courses/index.js'
import { outline } from '../src/wordmark.js'

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const page = read('index.html')

// The characters a WOFF2 file can draw: its table of tables, unpacked with what Node
// brings along, and in there the character map.
function charactersOf(path) {
  const file = readFileSync(new URL('../' + path, import.meta.url))
  assert.equal(file.toString('latin1', 0, 4), 'wOF2')
  let at = 48
  const number = () => {
    let n = 0,
      byte
    do n = n * 128 + ((byte = file[at++]) & 127)
    while (byte & 128)
    return n
  }
  let start = 0,
    cmap = null
  for (let i = file.readUInt16BE(12); i; i--) {
    const flags = file[at++],
      tag = flags & 63
    if (tag === 63) at += 4
    let size = number()
    // The outlines are packed in a way of their own unless the file says otherwise.
    if (tag === 10 || tag === 11 ? flags >> 6 !== 3 : flags >> 6) size = number()
    if (tag === 0) cmap = [start, start + size]
    start += size
  }
  const map = brotliDecompressSync(file.subarray(at, at + file.readUInt32BE(20))).subarray(...cmap)
  const found = new Set()
  for (let i = 0; i < map.readUInt16BE(2); i++) {
    const t = map.subarray(map.readUInt32BE(8 + 8 * i))
    if (t.readUInt16BE(0) === 12) {
      for (let k = 0; k < t.readUInt32BE(12); k++) {
        const [first, last] = [t.readUInt32BE(16 + 12 * k), t.readUInt32BE(20 + 12 * k)]
        for (let code = first; code <= last; code++) found.add(code)
      }
    }
    if (t.readUInt16BE(0) !== 4) continue
    const n = t.readUInt16BE(6) / 2
    for (let k = 0; k < n; k++) {
      const [last, first] = [t.readUInt16BE(14 + 2 * k), t.readUInt16BE(16 + 2 * (n + k))]
      for (let code = first; code <= last && code < 0xffff; code++) found.add(code)
    }
  }
  return found
}

// What the interface can show: the text of the two pages with the words beside the tools, the
// names of places, what the scripts write in Japanese, and what they make out of numbers.
function shown() {
  const body = [page, read('404.html')]
    .map((html) => html.slice(html.indexOf('<body>')).replace(/<!--.*?-->|<(no)?script.*?<\/\1script>/gs, ''))
    .join('')
  const tools = [...body.matchAll(/class="icon"[^>]*aria-label="([^"]*)"/g)].map(([, label]) => label)
  const names = courses.flatMap(({ ja, treat, sections, practice, jumps, tunnels }) => [
    ja,
    treat.name,
    ...sections.map(({ name }) => name),
    ...practice.map(([place]) => place),
    ...jumps.map(({ big = '' }) => big),
    ...tunnels.map(([, , name = '']) => name),
  ])
  const scripts = ['screens', 'home', 'menu', 'instruments', 'results', 'words', 'descent']
    .flatMap((name) => read(`src/${name}.js`).replace(/^\s*\/\/.*$/gm, '').match(/'(\\.|[^'\\\n])*'|`[^`]*`/g))
    .flatMap((words) => words.match(/[^\0-~]/g) ?? [])
  const numbers = '0123456789.,:+/ m km km/h WebGPU WebGL 2'
  return new Set([body.replace(/<[^>]*>/g, ''), ...tools, ...names, ...scripts, numbers].join('').replace(/\n/g, ''))
}

test('the typeface has every character the interface can show, and no other', () => {
  const [, path] = read('src/style.css').match(/family: 'M PLUS 1'[^}]*url\('\.\/([^']+)'/)
  assert.ok(page.includes(`href="./src/${path}"`), 'the page asks early for the same file')
  const font = new Set([...charactersOf('src/' + path)].map((code) => String.fromCodePoint(code)))
  const missing = shown().difference(font),
    idle = font.difference(shown())
  assert.deepEqual([[...missing].join(''), [...idle].join('')], ['', ''], 'missing, idle: cut the font again')
})

test('names and photographs of the courses stand in the page', () => {
  for (const { id, ja } of courses) {
    // Written out in the page, so that they are there before any script runs.
    assert.match(page, new RegExp(`value="${id}" aria-describedby="about-${id}" /><span>${ja}</span>`))
    // Whole addresses, because the offline edition looks for them.
    for (const shape of ['wide', 'tall']) {
      assert.ok(page.includes(`'./${id}-${shape}.avif'`), `${id}-${shape}`)
      assert.ok(existsSync(new URL(`../public/${id}-${shape}.avif`, import.meta.url)), `${id}-${shape}`)
    }
  }
})

test('the name of the game on the signs in the streets is drawn as on the start screen', () => {
  assert.equal(page.match(/<h1>.*?<path\s+d="([^"]+)"/s)[1], outline)
})
