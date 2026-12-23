// Rebuild the offline edition without a server, CDN, service worker or file URL fetches.
import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'

const { output } = await build({
  base: './',
  build: {
    write: false,
    assetsInlineLimit: 8 * 1024 * 1024,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const js = output.filter((file) => file.type === 'chunk')
const css = output.find((file) => file.fileName.endsWith('.css'))
if (js.length !== 1 || !css) throw new Error('Expected one script and one stylesheet')
const image = async (name, type) =>
  'data:image/' + type + ';base64,' + (await readFile('public/' + name)).toString('base64')
const icon = await image('favicon.svg', 'svg+xml')
const drop = await image('drop.avif', 'avif')
const valley = await image('valley.avif', 'avif')
const html = output
  .find((file) => file.fileName === 'index.html')
  .source // Cards, install data and search data only serve a page with an address.
  .replace(/\s*<!-- The build adds og:url[^>]*-->/, '')
  .replace(/\s*<meta\s+(?:property="og:|name="(?:twitter:|robots))[^>]*>/g, '')
  .replace(/\s*<link rel="(?:canonical|apple-touch-icon|manifest)"[^>]*>/g, '')
  .replace(/\s*<link rel="icon"[^>]*favicon\.ico[^>]*>/, '')
  .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
  .replace(/<link rel="preload" as="image"[^>]*>/, '')
  .replaceAll('./favicon.svg', icon)
  .replaceAll('./drop.avif', drop)
  .replaceAll('./valley.avif', valley)
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css.source + '</style>')
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () => '<script type="module">' + js[0].code.replaceAll('</script', '<\\/script') + '</script>',
  )
// Anything still pointing at a file would be missing offline.
const missing = html.match(/['"(]\.\/[\w./-]+\.\w+/g)
if (missing) throw new Error('Not embedded: ' + [...new Set(missing)].join(', '))
const licenses = await readFile('public/licenses.txt', 'utf8')
await writeFile('Urban-Descent.html', html + '\n<!--\n' + licenses + '\n-->\n')
