// 讀進 content/ 裡所有筆記，算好網址、連結、反向連結和資料夾結構
// 網址規則沿用 Quartz：空白換成「-」、英文字母轉小寫，中文不變
import fs from "node:fs"
import path from "node:path"
import { execSync } from "node:child_process"
import matter from "gray-matter"
import { renderMarkdown } from "./markdown.js"
import { noteUrl, folderHref } from "./urls.js"

// 「## 待補」是寫給自己看的清單：原始檔保留，網站上不顯示。
// 從這個標題開始，略過到下一個一級或二級標題、或分隔線「---」為止。
export function stripPending(md) {
  const out = []
  let skipping = false
  for (const line of md.split("\n")) {
    if (/^##\s*待補/.test(line)) { skipping = true; continue }
    if (skipping && (/^#{1,2}\s/.test(line) || /^---\s*$/.test(line))) skipping = false
    if (!skipping) out.push(line)
  }
  return out.join("\n")
}

export const CONTENT = path.resolve("content")

export const slugify = (p) =>
  p
    .replace(/\\/g, "/")
    .replace(/\.md$/, "")
    .split("/")
    .map((seg) => seg.trim().replace(/\s+/g, "-").replace(/&/g, "-and-").replace(/[?#%]/g, "").toLowerCase())
    .join("/")

// 只有一個資料夾不會被收進網站：私人筆記、範本
const IGNORE = /(^|\/)(private|templates|\.obsidian)(\/|$)/

function walk(dir, base = "") {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name
    if (IGNORE.test(rel)) continue
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), rel))
    else out.push(rel)
  }
  return out
}

function gitDate(file) {
  try {
    const d = execSync(`git log -1 --format=%cI -- "${file}"`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()
    if (d) return new Date(d)
  } catch {}
  return fs.statSync(file).mtime
}

let cache = null

export async function loadSite() {
  if (cache) return cache
  const files = walk(CONTENT)
  const mdFiles = files.filter((f) => f.endsWith(".md"))
  const assets = files.filter((f) => !f.endsWith(".md"))

  const notes = mdFiles.map((rel) => {
    const raw = fs.readFileSync(path.join(CONTENT, rel), "utf8")
    const { data, content } = matter(raw)
    const name = path.basename(rel, ".md")
    const isFolderIndex = name === "index"
    const dir = path.dirname(rel) === "." ? "" : path.dirname(rel).replace(/\\/g, "/")
    // slug 是內部用的代號（沿用中文路徑）；url 才是網站上實際的英文網址
    let slug = slugify(rel)
    const url = isFolderIndex ? "" : noteUrl(dir, name, data.slug)
    // 首頁是 index；資料夾裡的 index.md 是那個資料夾的介紹頁
    const href = slug === "index" ? "/" : isFolderIndex ? folderHref(dir) : "/" + url
    return {
      rel,
      name,
      dir,
      slug,
      url,
      href,
      isFolderIndex,
      title: data.title ?? name,
      seoTitle: data.seoTitle,
      description: data.description ?? "",
      tags: [].concat(data.tags ?? []).map(String),
      aliases: [].concat(data.aliases ?? []).map(String),
      draft: data.draft === true || data.draft === "true",
      date: gitDate(path.join(CONTENT, rel)),
      // 文章開頭的封面圖：圖片、重點位置、說明文字、作者和來源連結
      cover: data.cover
        ? { src: data.cover, focus: data.coverFocus ?? "50,50", alt: data.coverAlt ?? "", credit: data.coverCredit ?? "", link: data.coverLink ?? "" }
        : null,
      body: stripPending(content),
    }
  }).filter((n) => !n.draft)

  // 依檔名（不分大小寫）或完整路徑找筆記，對應 Obsidian 的「最短路徑」連結
  const byName = new Map()
  const byPath = new Map()
  for (const n of notes) {
    const k = n.name.toLowerCase()
    if (!byName.has(k)) byName.set(k, n)
    byPath.set(n.rel.replace(/\.md$/, "").toLowerCase(), n)
  }
  const resolveNote = (target) => {
    const t = target.replace(/\.md$/, "").trim().toLowerCase()
    return byPath.get(t) ?? byName.get(t) ?? byName.get(t.split("/").pop()) ?? null
  }
  const assetByName = new Map(assets.map((a) => [path.basename(a).toLowerCase(), a]))
  const resolveAsset = (target) => {
    const a = assetByName.get(target.toLowerCase()) ?? assets.find((x) => x.toLowerCase() === target.toLowerCase())
    return a ? "/" + a.split("/").map(encodeURIComponent).join("/") : null
  }

  for (const n of notes) {
    const r = await renderMarkdown(n.body, { resolveNote, resolveAsset, toc: n.slug !== "index" })
    n.html = r.html
    if (n.cover) {
      // 開頭那行「← 上一篇｜下一篇」移到封面圖上，和標題放在一起
      const m = n.html.match(/^<p>←[\s\S]*?<\/p>\n?/)
      if (m) {
        n.coverNav = m[0]
        n.html = n.html.slice(m[0].length)
      }
      // 故事框最底下標註封面圖片來源：有作者就寫作者，作者名稱連到圖片來源
      const { credit, link } = n.cover
      if (credit) {
        const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;")
        const who = link ? `<a href="${esc(link)}" class="external" rel="noopener">${esc(credit)}</a>` : esc(credit)
        const line = `<p class="cover-credit">封面圖片：${who}</p>\n`
        const start = n.html.indexOf('data-callout="quote"')
        const end = start < 0 ? -1 : n.html.indexOf("</div>\n</blockquote>", start)
        if (end >= 0) n.html = n.html.slice(0, end) + line + n.html.slice(end)
        // 還沒有故事框的文章，來源就放在內文最上面、緊接著封面
        else n.html = line + n.html
      }
    }
    n.links = r.links.filter((s) => s !== n.slug)
    n.headings = r.headings
    n.tags = [...new Set([...n.tags, ...r.tags])]
    n.text = n.body.replace(/<[^>]+>/g, "").replace(/[#>*\[\]|`!-]/g, "")
    // 中文大約每分鐘讀 400 字
    n.minutes = Math.max(1, Math.round(n.text.replace(/\s/g, "").length / 400))
  }

  const bySlug = new Map(notes.map((n) => [n.slug, n]))
  for (const n of notes) n.backlinks = []
  for (const n of notes) for (const s of n.links) bySlug.get(s)?.backlinks.push(n)

  cache = { notes, bySlug, assets, resolveNote, tree: buildTree(notes) }
  return cache
}

// ── 側邊選單的資料夾樹 ─────────────────────────────────
// 分類順序：基礎學科 → 研究方法 → 臨床與諮商的應用（和首頁主線一致）
const ORDER = ["心理學的基礎學科", "普通心理學", "生物心理學", "認知心理學", "發展心理學", "性格心理學", "社會心理學", "心理學方法", "心理統計", "心理實驗", "心理測驗", "心理健康與變態心理學", "諮商與心理治療理論", "個案評估與心理衡鑑", "團體諮商與心理治療", "諮商與心理治療實務與專業倫理"]

// 側邊選單只顯示中文名稱：「依附理論 Attachment Theory」→「依附理論」
export const shortName = (s) => {
  const m = s.match(/^(.*[㐀-鿿《-』].*?)(?:\s+[A-Za-z][\x20-\x7e]*|（[A-Za-z][^）]*）)$/)
  return m ? m[1] : s
}

function buildTree(notes) {
  const root = { name: "", path: "", folders: new Map(), files: [] }
  for (const n of notes) {
    if (n.slug === "index" || n.slug === "about") continue
    let node = root
    if (n.dir) {
      for (const seg of n.dir.split("/")) {
        const p = node.path ? `${node.path}/${seg}` : seg
        if (!node.folders.has(seg)) node.folders.set(seg, { name: seg, path: p, folders: new Map(), files: [], index: null })
        node = node.folders.get(seg)
      }
    }
    if (n.isFolderIndex) node.index = n
    else node.files.push(n)
  }
  const finish = (node) => {
    node.label = node.index?.title ?? node.name
    node.href = folderHref(node.path)
    const rank = (f) => {
      const i = ORDER.indexOf(f.label)
      return i < 0 ? ORDER.length : i
    }
    node.children = [...node.folders.values()].map(finish).sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label, "zh-Hant"))
    node.files.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }))
    node.count = node.files.length + node.children.reduce((s, c) => s + c.count, 0)
    return node
  }
  return finish(root)
}
