// Rebuild the offline edition without a server, CDN, service worker or file URL fetches.
import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'

const { output } = await build({
  // The settings of the project are for a site with an address.
  configFile: false,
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
const types = { avif: 'image/avif', svg: 'image/svg+xml', woff2: 'font/woff2' }
// A file as text: one that the build has made, or one that lies in `public`.
async function embedded(name) {
  const made = output.find((file) => basename(file.fileName) === name)
  const bytes = Buffer.from(made ? made.source : await readFile('public/' + name))
  return 'data:' + types[name.split('.').pop()] + ';base64,' + bytes.toString('base64')
}
const icon = await embedded('favicon.svg')
let html = output
  .find((file) => file.fileName === 'index.html')
  .source // Cards, install data and search data only serve a page with an address.
  .replace(/\s*<!-- The build adds og:url[^>]*-->/, '')
  .replace(/\s*<meta\s+(?:property="og:|name="(?:twitter:|robots))[^>]*>/g, '')
  .replace(/\s*<link rel="(?:apple-touch-icon|manifest)"[^>]*>/g, '')
  .replace(/\s*<link rel="icon"[^>]*\.(?:ico|png)"[^>]*>/g, '')
  // The typeface is in the stylesheet already.
  .replace(/\s*<link rel="preload"[^>]*>/g, '')
  .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
  .replaceAll('./favicon.svg', icon)
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css.source + '</style>')
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () => '<script type="module">' + js[0].code.replaceAll('</script', '<\\/script') + '</script>',
  )
// The opening pictures, whose paths stand in the page as plain strings, and the typeface that is asked for ahead,
// which the build therefore keeps as a file.
for (const path of new Set(html.match(/\.\/[\w-]+\.(?:avif|woff2)/g))) {
  html = html.replaceAll(path, await embedded(basename(path)))
}
// Anything still pointing at a file would be missing offline.
const missing = html.match(/['"(]\.\/[\w./-]+\.\w+/g)
if (missing) throw new Error('Not embedded: ' + [...new Set(missing)].join(', '))
const licenses = await readFile('public/licenses.txt', 'utf8')
await writeFile('Urban-Descent.html', html + '\n<!--\n' + licenses + '\n-->\n')
