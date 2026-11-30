// 給搜尋引擎的網站地圖；Search Console 登記的網址不變
import { loadSite } from "../lib/notes.js"
import { SITE } from "../lib/site.js"

export async function GET() {
  const { notes } = await loadSite()
  const esc = (s) => s.replace(/&/g, "&amp;")
  const urls = notes
    .map((n) => `<url><loc>${esc(new URL(n.href, SITE.url).href)}</loc><lastmod>${n.date.toISOString()}</lastmod></url>`)
    .join("")
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, {
    headers: { "Content-Type": "application/xml" },
  })
}
