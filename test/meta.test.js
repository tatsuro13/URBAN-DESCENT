import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { addresses, lostPage, siteFiles, siteMeta } from '../scripts/site-meta.mjs'
import { courses } from '../src/courses/index.js'

const page = await readFile('index.html', 'utf8')
const lost = await readFile('404.html', 'utf8')
const manifest = JSON.parse(await readFile('public/site.webmanifest', 'utf8'))
const tags = (html, name) => (html.match(new RegExp(`<${name}\\s[^>]*>`, 'g')) ?? []).map((tag) => {
  return Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]))
})
const meta = (html, key) => tags(html, 'meta').find(({ name, property }) => name === key || property === key)?.content
const links = (html, rel) => tags(html, 'link').filter((link) => link.rel === rel)
const data = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph']
const kind = (html, type) => data(html).find((node) => [node['@type']].flat().includes(type))
const published = (path) => readFile('public/' + path.replace('./', ''))
// Width and height of a JPEG, from its first frame header, or of a PNG.
function sizeOf(file) {
  if (file.readUInt32BE(0) === 0x89504e47) return [file.readUInt32BE(16), file.readUInt32BE(20)]
  for (let i = 2; i < file.length; i += 2 + file.readUInt16BE(i + 2)) {
    if (file[i + 1] >= 0xc0 && file[i + 1] <= 0xc2) return [file.readUInt16BE(i + 7), file.readUInt16BE(i + 5)]
  }
}

test('the public address comes from the deployment or from package.json', () => {
  const ride = 'https://example.com/ride/'
  assert.deepEqual(addresses({}), { site: undefined, files: undefined })
  assert.deepEqual(addresses({ SITE_URL: 'https://example.com/ride' }, 'https://other.example'), { site: ride, files: ride })
  assert.deepEqual(addresses({ SITE_URL: '' }, ride), { site: ride, files: ride })
  assert.throws(() => addresses({ SITE_URL: 'example.com' }), /SITE_URL/)
  // Cloudflare Pages names the single deployment. The project may have a domain of its own,
  // so its address is only good for fetching the pictures.
  for (const url of ['https://373f31e2.my-game.pages.dev', 'https://my-game.pages.dev']) {
    assert.deepEqual(addresses({ CF_PAGES_URL: url }), { site: undefined, files: 'https://my-game.pages.dev/' })
    assert.deepEqual(addresses({ CF_PAGES_URL: url }, ride), { site: ride, files: ride })
  }
})

test('a published page gives crawlers absolute addresses', () => {
  const base = 'https://example.com/ride/'
  const html = siteMeta(page, { site: base, files: base })
  assert.equal(meta(html, 'og:url'), base)
  assert.deepEqual(links(html, 'canonical').map(({ href }) => href), [base])
  assert.equal(meta(html, 'og:image'), base + 'og.jpg')
  for (const type of ['WebSite', 'WebPage', 'VideoGame']) assert.equal(kind(html, type).url, base)
  assert.doesNotMatch(JSON.stringify(data(html)), /"\.\//)
  assert.match(siteFiles(base)['sitemap.xml'], /<url><loc>https:\/\/example\.com\/ride\/<\/loc><\/url>/)
  assert.match(siteFiles(base)['robots.txt'], /^Sitemap: https:\/\/example\.com\/ride\/sitemap\.xml$/m)
})

test('without a known address nothing false is claimed', () => {
  assert.equal(siteMeta(page, {}), page)
  const html = siteMeta(page, { files: 'https://my-game.pages.dev/' })
  assert.equal(meta(html, 'og:image'), 'https://my-game.pages.dev/og.jpg')
  for (const text of [page, html]) {
    assert.equal(meta(text, 'og:url'), undefined)
    assert.equal(links(text, 'canonical').length, 0)
  }
  assert.deepEqual(siteFiles(undefined), { 'robots.txt': 'User-agent: *\nAllow: /\n' })
})

test('the card has a title, text and picture that fit the common previews', async () => {
  assert.equal(meta(page, 'twitter:card'), 'summary_large_image')
  assert.equal(meta(page, 'og:type'), 'website')
  assert.equal(meta(page, 'og:locale'), 'ja_JP')
  assert.ok(meta(page, 'og:title').length <= 40)
  const description = meta(page, 'description')
  assert.ok(description.length >= 60 && description.length <= 120, `${description.length} characters`)
  const card = await published('og.jpg')
  assert.deepEqual(sizeOf(card), [1200, 630])
  assert.deepEqual([meta(page, 'og:image:width'), meta(page, 'og:image:height')], ['1200', '630'])
  assert.ok(card.length < 300_000)
  assert.ok(meta(page, 'og:image:alt').length > 10)
  assert.equal(meta(page, 'twitter:image:alt'), meta(page, 'og:image:alt'))
})

test('the data for search engines describes the game as it is', async () => {
  const game = kind(page, 'VideoGame')
  // Google shows no game that is nothing but a VideoGame.
  assert.ok(game['@type'].includes('WebApplication'))
  assert.equal(game.applicationCategory, 'GameApplication')
  assert.equal(game.offers.price, 0)
  assert.deepEqual(game.gameLocation.map(({ name }) => name).sort(), courses.map(({ ja }) => ja).sort())
  for (const { ja } of courses) assert.ok(game.description.includes(ja), ja)
  for (const { name } of [kind(page, 'WebSite'), game]) assert.equal(name, meta(page, 'og:site_name'))
  assert.equal(kind(page, 'WebPage').name, page.match(/<title>(.*?)<\/title>/)[1])
  // Every reference finds its node.
  const ids = data(page).map((node) => node['@id'])
  for (const [, id] of JSON.stringify(data(page)).matchAll(/\{"@id":"([^"]*)"\}/g)) assert.ok(ids.includes(id), id)
  // No opinions or people that do not exist.
  for (const key of ['aggregateRating', 'review', 'author', 'publisher']) assert.ok(!(key in game), key)
  for (const picture of [game.image, ...game.screenshot]) {
    assert.ok(sizeOf(await published(picture))[0] >= 1200, picture)
  }
  const { url, width, height } = kind(page, 'WebPage').primaryImageOfPage
  assert.deepEqual(sizeOf(await published(url)), [width, height])
  assert.equal(game.screenshot.length, courses.length)
})

test('icons have the sizes that the page and the manifest name', async () => {
  for (const { href, sizes } of links(page, 'icon')) {
    const file = await published(href)
    if (href.endsWith('.png')) assert.equal(sizeOf(file).join('x'), sizes)
    if (!href.endsWith('.ico')) continue
    const inside = Array.from({ length: file.readUInt16LE(4) }, (_, i) => `${file[6 + 16 * i]}x${file[7 + 16 * i]}`)
    assert.equal(inside.join(' '), sizes)
    // Search engines ask for 48 pixels or more.
    assert.ok(inside.includes('48x48'))
  }
  assert.deepEqual(links(page, 'icon').map(({ href }) => href.split('.').pop()), ['ico', 'png', 'svg'])
  assert.deepEqual(sizeOf(await published(links(page, 'apple-touch-icon')[0].href)), [180, 180])
  assert.equal(links(page, 'manifest')[0].href, './site.webmanifest')
  for (const { src, sizes } of manifest.icons) assert.equal(sizeOf(await published(src)).join('x'), sizes, src)
  assert.ok(manifest.icons.some(({ purpose, sizes }) => purpose === 'maskable' && sizes === '512x512'))
})

test('browsers can show every screen when they offer to install the game', async () => {
  for (const [form, most] of [['wide', 8], ['narrow', 5]]) {
    const screens = manifest.screenshots.filter(({ form_factor }) => form_factor === form)
    assert.ok(screens.length >= courses.length && screens.length <= most, form)
    assert.equal(new Set(screens.map(({ sizes }) => sizes)).size, 1, 'all of one shape')
    for (const { src, sizes, type, label } of screens) {
      const [width, height] = sizeOf(await published(src))
      assert.equal(`${width}x${height}`, sizes, src)
      assert.equal(width > height, form === 'wide', src)
      assert.ok(Math.min(width, height) >= 320 && Math.max(width, height) <= 3840, src)
      assert.ok(Math.max(width, height) / Math.min(width, height) <= 2.3, src)
      assert.equal(type, 'image/jpeg')
      assert.ok(label.length > 5, src)
    }
  }
  assert.ok(manifest.description.length <= 300)
})

test('an address that leads nowhere shows a page of its own', () => {
  assert.equal(meta(lost, 'robots'), 'noindex')
  assert.doesNotMatch(lost, /<script/)
  // It is sent for addresses of any depth, so nothing in it may depend on where it is.
  for (const [site, root] of [[undefined, '/'], ['https://example.com/', '/'], ['https://example.com/ride/', '/ride/']]) {
    const html = lostPage(lost, page, site)
    const paths = [...html.matchAll(/\s(?:href|src|srcset)="([^"]*)"/g)].map(([, path]) => path)
    assert.ok(paths.length > 5 && paths.every((path) => path.startsWith(root)), paths.join(' '))
    assert.match(html, new RegExp(`<a id="start" href="${root}">`))
    // The name of the game is drawn as in the game.
    assert.ok(html.includes(page.match(/<h1>.*?<\/h1>/s)[0]))
  }
})
