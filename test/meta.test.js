import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { siteMeta } from '../scripts/site-meta.mjs'

const page = await readFile('index.html', 'utf8')
const meta = (html, key) => html.match(new RegExp(`<meta\\s+(?:property|name)="${key}"\\s+content="([^"]*)"`))?.[1]
const link = (html, rel) => html.match(new RegExp(`<link\\s+rel="${rel}"[^>]*href="([^"]*)"`))?.[1]
const data = (html) => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
// Width and height from the first frame header of a JPEG.
const jpegSize = (file) => {
  for (let i = 2; i < file.length; i += 2 + file.readUInt16BE(i + 2)) {
    if (file[i + 1] >= 0xc0 && file[i + 1] <= 0xc2) return [file.readUInt16BE(i + 7), file.readUInt16BE(i + 5)]
  }
}

test('a published page gives crawlers absolute addresses', () => {
  for (const site of ['https://example.com/ride', 'https://example.com/ride/']) {
    const html = siteMeta(page, site)
    assert.equal(meta(html, 'og:url'), 'https://example.com/ride/')
    assert.equal(link(html, 'canonical'), 'https://example.com/ride/')
    assert.equal(meta(html, 'og:image'), 'https://example.com/ride/og.jpg')
    assert.equal(data(html).url, 'https://example.com/ride/')
    assert.equal(data(html).image, 'https://example.com/ride/og.jpg')
  }
})

test('without a known address nothing false is claimed', () => {
  for (const site of [undefined, '']) {
    const html = siteMeta(page, site)
    assert.equal(meta(html, 'og:url'), undefined)
    assert.equal(link(html, 'canonical'), undefined)
    assert.equal(data(html).url, undefined)
  }
  assert.throws(() => siteMeta(page, 'example.com'), /SITE_URL/)
})

test('the card has a title, text and picture that fit the common previews', async () => {
  assert.equal(meta(page, 'twitter:card'), 'summary_large_image')
  assert.equal(meta(page, 'og:type'), 'website')
  assert.equal(meta(page, 'og:locale'), 'ja_JP')
  assert.ok(meta(page, 'og:title').length <= 40)
  const description = meta(page, 'description')
  assert.ok(description.length >= 60 && description.length <= 120, `${description.length} characters`)
  const card = await readFile('public/og.jpg')
  assert.deepEqual(jpegSize(card), [1200, 630])
  assert.deepEqual([meta(page, 'og:image:width'), meta(page, 'og:image:height')], ['1200', '630'])
  assert.ok(card.length < 300_000 && meta(page, 'og:image:alt').length > 10)
})

test('every icon named in the page and the manifest exists', async () => {
  const manifest = JSON.parse(await readFile('public/site.webmanifest', 'utf8'))
  const files = [link(page, 'icon'), link(page, 'apple-touch-icon'), link(page, 'manifest')]
  for (const file of [...files, ...manifest.icons.map(({ src }) => src)]) {
    assert.ok((await readFile('public/' + file.replace('./', ''))).length > 0, file)
  }
  assert.ok(manifest.icons.some(({ purpose, sizes }) => purpose === 'maskable' && sizes === '512x512'))
})
