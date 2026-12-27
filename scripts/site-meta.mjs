// Social networks and search engines need absolute addresses, and only the deployment
// knows its own. The build fills them in, wherever the pages have a path with "./".

function folder(url) {
  if (!/^https?:\/\/[^/]/.test(url)) throw new Error('SITE_URL must start with https://, got ' + url)
  return new URL(url.replace(/\/*$/, '/')).href
}
const fill = (text, base) => text.replaceAll('"./', () => '"' + base)

// `site` is the address the game is meant to be found at, `files` one that has its pictures.
// Cloudflare Pages tells a build only where this one deployment will be, at
// https://<id>.<project>.pages.dev. The project itself is there without the <id>. It always
// has the pictures, but the game may have a domain of its own, so it is not named as `site`.
export function addresses({ SITE_URL, CF_PAGES_URL }, homepage) {
  const site = SITE_URL || homepage
  const files = site || CF_PAGES_URL?.replace(/^https:\/\/[^.]+\.(?=[^.]+\.pages\.dev)/, 'https://')
  return { site: site ? folder(site) : undefined, files: files ? folder(files) : undefined }
}

export function siteMeta(html, { site, files }) {
  if (files) html = html.replace(/<meta property="og:image" [^>]*>/, (tag) => fill(tag, files))
  if (!site) return html
  return html
    .replace(/<script type="application\/ld\+json">.*?<\/script>/s, (data) => fill(data, site))
    .replace('<meta property="og:type"', (tag) => `<meta property="og:url" content="${site}" />\n    ${tag}`)
    .replace('</title>', (tag) => `${tag}\n    <link rel="canonical" href="${site}" />`)
}

// The page for addresses that lead nowhere. It is sent for all of them, however deep, so it
// has to name its files from the root of the site. The name of the game comes from the game.
export function lostPage(html, game, site) {
  const root = site ? new URL(site).pathname : '/'
  return fill(html, root).replace('<h1></h1>', () => game.match(/<h1>.*?<\/h1>/s)[0])
}

export function siteFiles(site) {
  const robots = 'User-agent: *\nAllow: /\n'
  if (!site) return { 'robots.txt': robots }
  return {
    'robots.txt': `${robots}\nSitemap: ${site}sitemap.xml\n`,
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}</loc></url>
</urlset>
`,
  }
}
