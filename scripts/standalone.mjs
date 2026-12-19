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
const mark = await image('mark.svg', 'svg+xml')
const cover = await image('cover.webp', 'webp')
const drop = await image('drop.webp', 'webp')
const html = output
  .find((file) => file.fileName === 'index.html')
  .source.replace(/<meta property="og:image"[^>]*>/, '')
  .replace(/<link rel="preload" as="image"[^>]*>/, '')
  .replaceAll('./mark.svg', mark)
  .replaceAll('./cover.webp', cover)
  .replaceAll('./drop.webp', drop)
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css.source + '</style>')
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () => '<script type="module">' + js[0].code.replaceAll('</script', '<\\/script') + '</script>',
  )
const licenses = await readFile('public/licenses.txt', 'utf8')
await writeFile('Urban-Descent.html', html + '\n<!--\n' + licenses + '\n-->\n')
