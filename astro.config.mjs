// Kuripsy 故事心理學：Astro 設定
import { defineConfig } from "astro/config"
import fs from "node:fs"
import path from "node:path"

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

export default defineConfig({
  site: "https://kuripsy.space",
  // 輸出 a/b.html，Cloudflare Pages 會用 /a/b 提供，網址和 Quartz 時期一致
  build: { format: "file" },
  trailingSlash: "ignore",
  integrations: [copyContentAssets()],
})
