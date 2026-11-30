# Kuripsy 故事心理學

https://kuripsy.space 的原始檔。用 [Astro](https://astro.build) 建站，部署在 Cloudflare Pages。

## 寫筆記

- 筆記放在 `content/`，用 Markdown 寫，支援 Obsidian 的 `[[雙向連結]]`、`![[圖片]]` 和 `#標籤`。
- 故事用 `> [!quote] 故事`，小測驗用 `> [!quiz] 小測驗`，寫法見 `筆記網站文章撰寫.md`。
- 網址由檔案路徑產生：空白換成「-」、英文轉小寫。frontmatter 的 `aliases` 會產生轉址頁。
- 也可以在網站後台 https://kuripsy.space/admin/ 編輯（Sveltia CMS，設定在 `admin/`）。

## 在自己電腦上預覽

```
npm install
npm run dev      # 邊寫邊看，網址 http://localhost:4321
npm run build    # 產生正式網站到 dist/，並建立搜尋索引
```

需要 Node.js 22 以上。

## 程式在哪裡

| 想改的東西 | 檔案 |
| --- | --- |
| 站名、GTM、AdSense | `src/lib/site.js` |
| Markdown 轉 HTML、雙向連結、callout、本文目錄 | `src/lib/markdown.js` |
| 讀取筆記、網址規則、反向連結、側邊選單順序 | `src/lib/notes.js` |
| 頁首選單 | `src/components/Nav.astro` |
| 首頁主視覺、今日故事 | `src/components/Hero.astro` |
| 首頁主線故事 | `src/components/MainLine.astro` |
| 文章頁版面 | `src/layouts/Note.astro` |
| 全站樣式 | `src/styles/global.scss` |
| 下拉選單、搜尋、隨機複習、小測驗的互動 | `public/static/js/site.js` |

## Cloudflare Pages 設定

- 建置指令：`npm run build`
- 輸出資料夾：`dist`
- 環境變數 `NODE_VERSION`：`22`
