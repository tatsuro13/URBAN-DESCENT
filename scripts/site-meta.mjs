// Social networks and search engines need absolute addresses, and only the
// deployment knows its own. Fill them in at build time from the public URL.
export function siteMeta(html, site) {
  if (!site) return html
  if (!/^https?:\/\/[^/]/.test(site)) throw new Error('SITE_URL must start with https://, got ' + site)
  const base = new URL(site.replace(/\/*$/, '/')).href
  const picture = new URL('og.jpg', base).href
  return html
    .replace(/(<meta\s+property="og:image"\s+content=")[^"]*/, (_, tag) => tag + picture)
    .replace(/(<meta\s+property="og:type")/, (tag) => `<meta property="og:url" content="${base}" />\n    ${tag}`)
    .replace('</title>', `</title>\n    <link rel="canonical" href="${base}" />`)
    .replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (_, open, json, close) => {
      return open + JSON.stringify({ ...JSON.parse(json), url: base, image: picture }) + close
    })
}
