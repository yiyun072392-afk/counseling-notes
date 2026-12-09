// 把 Obsidian 風格的 Markdown 轉成 HTML
// 支援：[[雙向連結]]、![[圖片]]、> [!quote] 這類 callout、硬換行、表格、核取方塊（小測驗用）
import { unified } from "unified"
import remarkParse from "remark-parse"
import remarkGfm from "remark-gfm"
import remarkBreaks from "remark-breaks"
import remarkRehype from "remark-rehype"
import rehypeRaw from "rehype-raw"
import rehypeSlug from "rehype-slug"
import rehypeStringify from "rehype-stringify"
import { visit, SKIP } from "unist-util-visit"
import { toString } from "hast-util-to-string"
import GithubSlugger from "github-slugger"
import sharp from "sharp"
import path from "node:path"

const headingId = (text) => new GithubSlugger().slug(text)

// ── [[雙向連結]] 和 ![[圖片]] ──────────────────────────────
// resolve(target) 回傳 { href } 或 null（找不到的頁面只留文字）
function remarkWikiLinks({ resolveNote, resolveAsset, onLink }) {
  const re = /(!?)\[\[([^\]]+?)\]\]/g
  return (tree) => {
    visit(tree, "text", (node, index, parent) => {
      if (!parent || !node.value.includes("[[")) return
      const out = []
      let last = 0
      for (const m of node.value.matchAll(re)) {
        if (m.index > last) out.push({ type: "text", value: node.value.slice(last, m.index) })
        last = m.index + m[0].length
        const embed = m[1] === "!"
        // 表格裡的連結會把 | 寫成 \|
        const inner = m[2].replace(/\\\|/g, "|")
        const pipe = inner.indexOf("|")
        const target = (pipe < 0 ? inner : inner.slice(0, pipe)).trim()
        const alias = pipe < 0 ? null : inner.slice(pipe + 1).trim()
        if (embed) {
          // ![[圖片.png#full]]：整欄寬、不繞圖
          const full = target.endsWith("#full")
          const src = resolveAsset(full ? target.slice(0, -5) : target)
          if (src) out.push({ type: "image", url: full ? `${src}#full` : src, alt: alias ?? "", title: null })
          else out.push({ type: "text", value: m[0] })
          continue
        }
        const hash = target.indexOf("#")
        const page = hash < 0 ? target : target.slice(0, hash)
        const heading = hash < 0 ? "" : target.slice(hash + 1)
        const anchor = heading ? "#" + headingId(heading) : ""
        const label = alias ?? (heading && !page ? heading : (page || heading))
        if (!page) {
          out.push(link(anchor, label))
          continue
        }
        const note = resolveNote(page)
        if (!note) {
          out.push({ type: "text", value: label })
          continue
        }
        onLink?.(note.slug)
        out.push(link(note.href + anchor, label))
      }
      if (!out.length) return
      if (last < node.value.length) out.push({ type: "text", value: node.value.slice(last) })
      parent.children.splice(index, 1, ...out)
      return [SKIP, index + out.length]
    })
  }
}

const link = (url, label) => ({
  type: "link",
  url,
  data: { hProperties: { className: ["internal"] } },
  children: [{ type: "text", value: label }],
})

// ── 內文的 #標籤：變成標籤頁的連結 ─────────────────────────
function remarkInlineTags({ onTag }) {
  const re = /(^|\s)#((?:[\p{L}\p{N}_-]+\/?)*[\p{L}_-][\p{L}\p{N}_-]*)/gu
  return (tree) => {
    visit(tree, "text", (node, index, parent) => {
      if (!parent || parent.type === "link" || !node.value.includes("#")) return
      const out = []
      let last = 0
      for (const m of node.value.matchAll(re)) {
        const start = m.index + m[1].length
        if (start > last) out.push({ type: "text", value: node.value.slice(last, start) })
        last = m.index + m[0].length
        onTag(m[2])
        out.push({ type: "link", url: "/tags/" + m[2].toLowerCase(), data: { hProperties: { className: ["tag-link"] } }, children: [{ type: "text", value: "#" + m[2] }] })
      }
      if (!out.length) return
      if (last < node.value.length) out.push({ type: "text", value: node.value.slice(last) })
      parent.children.splice(index, 1, ...out)
      return [SKIP, index + out.length]
    })
  }
}

// ── callout：> [!quote] 故事 ───────────────────────────────
function remarkCallouts() {
  return (tree) => {
    visit(tree, "blockquote", (node) => {
      const first = node.children[0]
      if (first?.type !== "paragraph") return
      const head = first.children[0]
      if (head?.type !== "text") return
      const m = head.value.match(/^\[!([\w-]+)\][+-]?[ \t]*([^\n]*)\n?/)
      if (!m) return
      const type = m[1].toLowerCase()
      const title = m[2].trim() || type
      head.value = head.value.slice(m[0].length)
      const rest = head.value === "" ? first.children.slice(1) : first.children
      const body = []
      if (rest.length) body.push({ type: "paragraph", children: rest })
      body.push(...node.children.slice(1))
      // 人物卡沒有照片時，用姓氏的第一個字做成圓形頭像
      if (type === "person" && !body.some((b) => b.children?.some((c) => c.type === "image"))) {
        body.unshift({
          type: "person-initial",
          data: { hName: "figure", hProperties: { className: ["person-initial"], ariaHidden: "true" } },
          children: [{ type: "text", value: Array.from(title.replace(/（.*）/, "").split("．").pop())[0] }],
        })
      }
      node.data = { hName: "blockquote", hProperties: { className: ["callout"], dataCallout: type } }
      node.children = [
        {
          type: "callout-title",
          data: { hName: "div", hProperties: { className: ["callout-title"] } },
          children: [{ type: "text", value: title }],
        },
        {
          type: "callout-content",
          data: { hName: "div", hProperties: { className: ["callout-content"] } },
          children: body,
        },
      ]
    })
  }
}

// ── 外部連結加上 external，在新分頁以外保持原本行為 ──────────────
function rehypeLinks() {
  return (tree) => {
    visit(tree, "element", (node) => {
      if (node.tagName !== "a") return
      const href = String(node.properties.href ?? "")
      if (/^https?:\/\//.test(href)) {
        node.properties.className = [...(node.properties.className ?? []), "external"]
        node.properties.rel = ["noopener"]
      }
    })
    // 圖片延遲載入
    visit(tree, "element", (node) => {
      if (node.tagName === "img") node.properties.loading ??= "lazy"
    })
  }
}

// ── YouTube 影片：Obsidian 的 ![](YouTube 網址) 寫法轉成播放器；所有 YouTube 播放器都跟著欄寬縮放 ──
function youtubeId(url) {
  try {
    const u = new URL(url)
    const host = u.hostname.replace(/^www\.|^m\./, "")
    let id = null
    if (host === "youtu.be") id = u.pathname.slice(1)
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v")
      else {
        const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)
        if (m) id = m[1]
      }
    }
    if (!id) return null
    // 起始秒數：t=90、t=1m30s 或 start=90
    const t = u.searchParams.get("t") ?? u.searchParams.get("start")
    let start = 0
    if (t) {
      const m = String(t).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/)
      if (m) start = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0)
    }
    return { id, start }
  } catch {
    return null
  }
}

function rehypeYoutube() {
  const frame = ({ id, start }, title) => ({
    type: "element",
    tagName: "iframe",
    properties: {
      src: `https://www.youtube.com/embed/${id}${start ? `?start=${start}` : ""}`,
      title: title || "YouTube 影片",
      loading: "lazy",
      allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
      referrerPolicy: "strict-origin-when-cross-origin",
      allowFullScreen: true,
    },
    children: [],
  })
  const wrap = (child) => ({ type: "element", tagName: "div", properties: { className: ["video-embed"] }, children: [child] })
  return (tree) => {
    visit(tree, "element", (node, index, parent) => {
      if (!parent || index == null) return
      if (node.tagName === "img") {
        const yt = youtubeId(String(node.properties.src ?? ""))
        if (!yt) return
        const v = wrap(frame(yt, node.properties.alt))
        // 圖片單獨成一段時，整段換成播放器，避免 <p> 裡面包 <div>
        if (parent.tagName === "p" && parent.children.filter((c) => !(c.type === "text" && !c.value.trim())).length === 1) {
          Object.assign(parent, v)
        } else parent.children[index] = v
        return
      }
      if (node.tagName === "iframe" && youtubeId(String(node.properties.src ?? ""))) {
        if (parent.properties?.className?.includes?.("video-embed")) return
        delete node.properties.width
        delete node.properties.height
        node.properties.loading ??= "lazy"
        const v = wrap({ ...node })
        if (parent.tagName === "p" && parent.children.filter((c) => !(c.type === "text" && !c.value.trim())).length === 1) {
          Object.assign(parent, v)
        } else parent.children[index] = v
      }
    })
  }
}

// ── 內文圖片預設文繞圖：單獨成段的圖片換成 <figure>，靠右浮動，文字繞著走 ──────
// 網址加上 #full 就改成整欄寬、不繞圖（適合圖表）；![替代文字](圖片 "說明") 的說明會變成圖說
function rehypeFigure() {
  return (tree) => {
    visit(tree, "element", (node, index, parent) => {
      if (node.tagName !== "p" || !parent || index == null) return
      const kids = node.children.filter((c) => !(c.type === "text" && !c.value.trim()))
      if (kids.length !== 1 || kids[0].type !== "element" || kids[0].tagName !== "img") return
      const img = kids[0]
      let src = String(img.properties.src ?? "")
      const full = /#(?:.*&)?full\b/.test(src)
      if (full) src = src.replace(/#full$/, "").replace(/&full\b/, "")
      img.properties.src = src
      const caption = img.properties.title
      delete img.properties.title
      const children = [img]
      if (caption) children.push({ type: "element", tagName: "figcaption", properties: {}, children: [{ type: "text", value: String(caption) }] })
      parent.children[index] = {
        type: "element",
        tagName: "figure",
        properties: { className: [full ? "figure-full" : "figure-wrap"] },
        children,
      }
    })
  }
}

// ── 站內圖片加上寬高：瀏覽器先預留位置，圖片載入時版面不會跳動 ────────
const imageSizes = new Map()
async function sizeOf(src) {
  if (!src.startsWith("/")) return null
  const clean = decodeURIComponent(src.split(/[?#]/)[0])
  if (imageSizes.has(clean)) return imageSizes.get(clean)
  let size = null
  for (const dir of ["public", "content"]) {
    try {
      const { width, height } = await sharp(path.join(dir, clean)).metadata()
      if (width && height) size = { width, height }
      break
    } catch {}
  }
  imageSizes.set(clean, size)
  return size
}
function rehypeImageSize() {
  return async (tree) => {
    const imgs = []
    visit(tree, "element", (node) => {
      if (node.tagName === "img" && node.properties.width == null) imgs.push(node)
    })
    for (const node of imgs) {
      const size = await sizeOf(String(node.properties.src ?? ""))
      if (size) Object.assign(node.properties, size)
    }
  }
}

// ── 故事後面自動插入「本文目錄」，並收集小標題給右側目錄用 ───────────
function rehypeStoryToc({ headings }) {
  return (tree) => {
    const top = tree.children
    for (const n of top) {
      if (n.type === "element" && /^h[23]$/.test(n.tagName) && n.properties.id) {
        headings.push({ depth: Number(n.tagName[1]), id: n.properties.id, text: toString(n).trim() })
      }
    }
    if (headings.length < 3) return
    const items = []
    let cur = null
    for (const h of headings) {
      const li = el("li", {}, [el("a", { href: "#" + h.id, className: ["internal"] }, [txt(h.text)])])
      if (h.depth === 2 || !cur) {
        items.push(li)
        cur = li
      } else {
        let sub = cur.children.find((c) => c.tagName === "ol")
        if (!sub) cur.children.push((sub = el("ol", {}, [])))
        sub.children.push(li)
      }
    }
    const toc = el("details", { className: ["story-toc"] }, [el("summary", {}, [txt("本文目錄")]), el("ol", {}, items)])
    const isEl = (n) => n.type === "element"
    const storyIdx = top.findIndex((n) => isEl(n) && n.tagName === "blockquote" && n.properties.dataCallout === "quote")
    if (storyIdx >= 0) {
      // 故事後面緊接的說明段落與影片，一起放在目錄前面
      let i = storyIdx + 1
      while (i < top.length && !(isEl(top[i]) && /^h[1-6]$/.test(top[i].tagName))) i++
      top.splice(i, 0, toc)
    } else {
      const i = top.findIndex((n) => isEl(n) && n.tagName === "h2")
      if (i >= 0) top.splice(i, 0, toc)
    }
  }
}

const el = (tagName, properties, children) => ({ type: "element", tagName, properties, children })
const txt = (value) => ({ type: "text", value })

export async function renderMarkdown(md, { resolveNote, resolveAsset, toc = true }) {
  const links = new Set()
  const headings = []
  const tags = new Set()
  let p = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkCallouts)
    .use(remarkWikiLinks, { resolveNote, resolveAsset, onLink: (s) => links.add(s) })
    .use(remarkInlineTags, { onTag: (t) => tags.add(t) })
    .use(remarkBreaks)
    .use(remarkRehype, {
      allowDangerousHtml: true,
      handlers: {
        "callout-title": (state, node) => ({
          type: "element",
          tagName: "div",
          properties: { className: ["callout-title"] },
          children: [{ type: "element", tagName: "div", properties: { className: ["callout-title-inner"] }, children: state.all(node) }],
        }),
        "callout-content": (state, node) => ({
          type: "element",
          tagName: "div",
          properties: { className: ["callout-content"] },
          children: state.wrap(state.all(node), true),
        }),
      },
    })
    .use(rehypeRaw)
    .use(rehypeYoutube)
    .use(rehypeFigure)
    .use(rehypeSlug)
    .use(rehypeLinks)
    .use(rehypeImageSize)
  if (toc) p = p.use(rehypeStoryToc, { headings })
  const html = String(await p.use(rehypeStringify).process(md))
  return { html, links: [...links], headings, tags: [...tags] }
}
