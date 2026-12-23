import { readFileSync } from 'node:fs'
import { siteMeta } from './scripts/site-meta.mjs'

// The public address: SITE_URL if the deployment sets it, else "homepage" in package.json.
const { homepage } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const site = process.env.SITE_URL || homepage

export default {
  plugins: [
    {
      name: 'site-meta',
      transformIndexHtml: { order: 'post', handler: (html) => siteMeta(html, site) },
      buildStart() {
        if (!site) this.warn('No public URL set, so shared links will show no picture. See "Sharing" in README.md.')
      },
    },
  ],
}
