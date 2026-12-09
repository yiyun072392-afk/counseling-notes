// Kuripsy 故事心理學：Astro 設定
import { defineConfig } from "astro/config"
import fs from "node:fs"
import path from "node:path"
import subsetFont from "subset-font"

// content/ 裡的圖片、ads.txt、robots.txt 原樣複製到網站，網址和以前一樣
const copyContentAssets = () => ({
  name: "copy-content-assets",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const out = new URL(dir).pathname
      const walk = (d, base = "") => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const rel = base ? `${base}/${e.name}` : e.name
          if (/(^|\/)(private|templates|\.obsidian)(\/|$)/.test(rel)) continue
          const src = path.join(d, e.name)
          if (e.isDirectory()) walk(src, rel)
          else if (!e.name.endsWith(".md")) {
            fs.mkdirSync(path.join(out, base), { recursive: true })
            fs.copyFileSync(src, path.join(out, rel))
          }
        }
      }
      walk(path.resolve("content"))
      // 資料夾頁輸出成 a/b.html，搬到 a/b/index.html，網址維持 /a/b/
      const moveFolderPages = (d) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          if (!e.isDirectory()) continue
          const sub = path.join(d, e.name)
          const html = sub + ".html"
          if (fs.existsSync(html) && !fs.existsSync(path.join(sub, "index.html"))) fs.renameSync(html, path.join(sub, "index.html"))
          moveFolderPages(sub)
        }
      }
      moveFolderPages(out)
      // Sveltia CMS 後台
      fs.cpSync(path.resolve("admin"), path.join(out, "admin"), { recursive: true })
    },
  },
})

// 饅頭黑體（只用在首頁分區標題、側邊選單的主線標題）整套有 1.3 MB。
// 建站完成後，把網站上真正用到這個字型的字挑出來，只留這些字，檔案縮到幾 KB。
// 之後改了標題也會自動跟著更新；要換用這個字型的地方，記得也加進 DISPLAY_CLASSES（要和 global.scss 裡用 --k-display 的 class 一致）。
const DISPLAY_CLASSES = ["k-hero-title", "k-brand-name", "home-cards-heading", "home-group-title", "home-group-step", "ml-track-head"]
const DISPLAY_FONT = "static/fonts/MantouSans-Regular.woff2"
const subsetDisplayFont = () => ({
  name: "subset-display-font",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const out = new URL(dir).pathname
      const re = new RegExp(`<(a|h[1-6]|span|div|p)\\b[^>]*class="[^"]*\\b(?:${DISPLAY_CLASSES.join("|")})\\b[^"]*"[^>]*>([\\s\\S]*?)</\\1>`, "g")
      // 先放基本的英數和標點，避免少字
      const chars = new Set(" 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:;!?-–—()『』「」，。、：；！？…・")
      const walk = (d) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const p = path.join(d, e.name)
          if (e.isDirectory()) walk(p)
          else if (e.name.endsWith(".html")) {
            for (const m of fs.readFileSync(p, "utf8").matchAll(re)) {
              const text = m[2].replace(/<[^>]*>/g, "").replace(/&[a-z]+;|&#\d+;/g, "")
              for (const ch of text) chars.add(ch)
            }
          }
        }
      }
      walk(out)
      const file = path.join(out, DISPLAY_FONT)
      const before = fs.statSync(file).size
      const subset = await subsetFont(fs.readFileSync(path.resolve("public", DISPLAY_FONT)), [...chars].join(""), { targetFormat: "woff2" })
      fs.writeFileSync(file, subset)
      console.log(`饅頭黑體子集化：${chars.size} 字，${Math.round(before / 1024)} KB → ${Math.round(subset.length / 1024)} KB`)
    },
  },
})

export default defineConfig({
  site: "https://kuripsy.space",
  // 輸出 a/b.html，Cloudflare Pages 會用 /a/b 提供，網址和 Quartz 時期一致
  build: { format: "file" },
  trailingSlash: "ignore",
  integrations: [copyContentAssets(), subsetDisplayFont()],
})
