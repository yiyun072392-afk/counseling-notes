// RSS：最近更新的筆記
import { loadSite } from "../lib/notes.js"
import { SITE } from "../lib/site.js"

export async function GET() {
  const { notes } = await loadSite()
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  const items = notes
    .filter((n) => n.slug !== "index")
    .sort((a, b) => b.date - a.date)
    .slice(0, 30)
    .map((n) => {
      const url = new URL(n.href, SITE.url).href
      return `<item><title>${esc(n.title)}</title><link>${esc(url)}</link><guid>${esc(url)}</guid><description>${esc(n.description)}</description><pubDate>${n.date.toUTCString()}</pubDate></item>`
    })
    .join("")
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(SITE.name)}</title><link>${SITE.url}</link><description>${esc(SITE.description)}</description>${items}</channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml" } },
  )
}
