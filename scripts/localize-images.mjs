// 把筆記裡從 Wikimedia 直接連結的圖片下載下來、轉成 WebP，存到 public/static/images/，
// 再把筆記裡的連結改成 /static/images/xxx.webp。
// 網址後面的 #f=x,y（故事卡片的裁切重點）會保留。
//
// 也會處理文章開頭 frontmatter 的 cover:（最寬 1200px，存到 public/static/covers/）。
//
// 用法（在網站資料夾）：node scripts/localize-images.mjs
// 已經下載過的圖會略過，可以重複執行。
import fs from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"

const CONTENT = "content"
const OUT_DIR = path.join("public", "static", "images")
const MAX_WIDTH = 800
// 文章開頭的封面（frontmatter 的 cover:）是整個寬度，放大一點，另外存在 covers/
const COVER_DIR = path.join("public", "static", "covers")
const COVER_WIDTH = 1200
const HOSTS = /^https?:\/\/(commons\.wikimedia\.org|upload\.wikimedia\.org)\//
// Wikimedia 規定要帶看得出是誰的 User-Agent
const UA = "kuripsy.space image localizer (https://kuripsy.space)"

// ![說明](<網址>) 或 ![說明](網址)；用 <> 包起來的網址裡可以有括號
const imageRe = /!\[([^\]]*)\]\(\s*(?:<(https?:\/\/[^>]+)>|(https?:\/\/[^)\s]+))\s*\)/g

async function walk(dir) {
  const out = []
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...(await walk(p)))
    else if (e.name.endsWith(".md")) out.push(p)
  }
  return out
}

// Special:FilePath/Phineas_gage_-_1868.jpg → phineas-gage-1868.webp
function nameFor(url) {
  const raw = decodeURIComponent(new URL(url).pathname.split("/").pop() ?? "image")
  const slug = raw
    .replace(/\.[a-z0-9]+$/i, "")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()
  return `${slug || "image"}.webp`
}

async function download(url, maxWidth = MAX_WIDTH) {
  const u = new URL(url)
  u.hash = ""
  const width = Math.min(Number(u.searchParams.get("width")) || maxWidth, maxWidth)
  u.searchParams.set("width", String(width))
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(u, { headers: { "User-Agent": UA }, redirect: "follow" })
    if (res.ok) return { buf: Buffer.from(await res.arrayBuffer()), width }
    if (attempt >= 3) throw new Error(`下載失敗 ${res.status}：${url}`)
    await new Promise((r) => setTimeout(r, 2000 * attempt))
  }
}

await fs.mkdir(OUT_DIR, { recursive: true })
await fs.mkdir(COVER_DIR, { recursive: true })
const coverRe = /^cover:\s*"?(https?:\/\/[^"\s]+)"?\s*$/m
const coversDone = new Map()
const done = new Map()
let changedFiles = 0
let failed = 0

for (const file of await walk(CONTENT)) {
  const text = await fs.readFile(file, "utf8")
  const matches = [...text.matchAll(imageRe)]
    .map((m) => ({ full: m[0], alt: m[1], url: m[2] ?? m[3] }))
    .filter((m) => HOSTS.test(m.url))
  const cover = text.match(coverRe)
  const coverUrl = cover && HOSTS.test(cover[1]) ? cover[1] : null
  if (matches.length === 0 && !coverUrl) continue

  let next = text
  if (coverUrl) {
    if (!coversDone.has(coverUrl)) {
      const name = nameFor(coverUrl)
      const dest = path.join(COVER_DIR, name)
      try {
        await fs.access(dest)
        coversDone.set(coverUrl, `/static/covers/${name}`)
      } catch {
        try {
          const { buf, width } = await download(coverUrl, COVER_WIDTH)
          await sharp(buf).resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toFile(dest)
          console.log(`下載封面 ${name}`)
          coversDone.set(coverUrl, `/static/covers/${name}`)
          await new Promise((r) => setTimeout(r, 500))
        } catch (err) {
          console.error(err.message)
          failed++
        }
      }
    }
    if (coversDone.has(coverUrl)) next = next.replace(cover[0], `cover: "${coversDone.get(coverUrl)}"`)
  }
  for (const m of matches) {
    const hash = m.url.includes("#") ? m.url.slice(m.url.indexOf("#")) : ""
    const base = hash ? m.url.slice(0, m.url.indexOf("#")) : m.url
    if (!done.has(base)) {
      const name = nameFor(base)
      const dest = path.join(OUT_DIR, name)
      try {
        await fs.access(dest)
      } catch {
        try {
          const { buf, width } = await download(base)
          await sharp(buf).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(dest)
          console.log(`下載 ${name}`)
          await new Promise((r) => setTimeout(r, 500))
        } catch (err) {
          console.error(err.message)
          failed++
          continue
        }
      }
      done.set(base, `/static/images/${name}`)
    }
    next = next.replace(m.full, `![${m.alt}](${done.get(base)}${hash})`)
  }
  if (next !== text) {
    await fs.writeFile(file, next)
    changedFiles++
    console.log(`改寫 ${file}`)
  }
}
console.log(`完成：${done.size} 張圖、${coversDone.size} 張封面、改了 ${changedFiles} 個檔案${failed ? `，${failed} 張失敗（原連結保留，可以再跑一次）` : ""}`)
