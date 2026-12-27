import { readFileSync } from 'node:fs'
import { addresses, lostPage, siteFiles, siteMeta } from './scripts/site-meta.mjs'

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')
// The public address: SITE_URL if the deployment sets it, else "homepage" in package.json.
const known = addresses(process.env, JSON.parse(read('./package.json')).homepage)

export default {
  build: {
    rolldownOptions: { input: ['index.html', '404.html'] },
    modulePreload: {
      // A place asks for the files it shares with the others in advance. Two of them run
      // already, and Safari complains about what is asked for and never used.
      resolveDependencies: (_, files, { hostId, hostType }) =>
        hostType === 'js' ? files.filter((file) => file !== hostId && !file.includes('/index-')) : files,
    },
  },
  plugins: [
    {
      name: 'site-meta',
      transformIndexHtml: {
        order: 'post',
        handler: (html, { path }) =>
          path === '/404.html' ? lostPage(html, read('./index.html'), known.site) : siteMeta(html, known),
      },
      buildStart() {
        if (known.site) return
        const lacking = known.files ? 'names no address of its own' : 'shows no picture when it is shared'
        this.warn(`No public URL set, so the page ${lacking}. See "Search and sharing" in README.md.`)
      },
      generateBundle() {
        for (const [fileName, source] of Object.entries(siteFiles(known.site))) {
          this.emitFile({ type: 'asset', fileName, source })
        }
      },
    },
  ],
}
