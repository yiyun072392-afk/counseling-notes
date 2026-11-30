import { h } from "preact"

// 頁首導覽：左邊是標誌，右邊是「主線故事」「故事牆」「測驗」三個下拉選單和「關於」
// 滑鼠停在選單上就展開；手機上點一下展開、再點一下收起
// 錨點要和首頁一致：#track-1～3 來自 plugins/home-cards，其餘是 content/index.md 的標題
const menus = [
  {
    label: "主線故事",
    items: [
      { text: "心理學的基礎", href: "/#track-1" },
      { text: "個體與社會", href: "/#track-2" },
      { text: "諮商與心理治療", href: "/#track-3" },
    ],
  },
  {
    label: "故事牆",
    items: [
      { text: "從這裡開始", href: "/#從這裡開始" },
      { text: "神經與大腦", href: "/#神經怎麼把命令送到全身" },
      { text: "精神分析和它的後繼者", href: "/#精神分析和它的後繼者" },
      { text: "存在、完形與人本", href: "/#人怎麼面對死亡和意義" },
    ],
  },
  {
    label: "測驗",
    items: [
      { text: "複習：隨機抽一篇", random: true },
      { text: "學派測驗（準備中）", soon: true },
    ],
  },
]

const script = `
document.addEventListener("nav", () => {
  const menus = [...document.querySelectorAll(".k-menu")]
  const closeAll = (except) => menus.forEach((m) => { if (m !== except) { m.classList.remove("open"); m.querySelector(".k-menu-btn")?.setAttribute("aria-expanded", "false") } })
  for (const m of menus) {
    const btn = m.querySelector(".k-menu-btn")
    if (!btn) continue
    const toggle = (e) => {
      e.stopPropagation()
      const open = !m.classList.contains("open")
      closeAll(m)
      m.classList.toggle("open", open)
      btn.setAttribute("aria-expanded", String(open))
    }
    btn.addEventListener("click", toggle)
    window.addCleanup(() => btn.removeEventListener("click", toggle))
  }
  const outside = () => closeAll(null)
  const esc = (e) => { if (e.key === "Escape") closeAll(null) }
  document.addEventListener("click", outside)
  document.addEventListener("keydown", esc)
  window.addCleanup(() => { document.removeEventListener("click", outside); document.removeEventListener("keydown", esc) })
})
`

const chevron = h(
  "svg",
  { "aria-hidden": "true", width: 10, height: 10, viewBox: "0 0 10 10", fill: "none", stroke: "currentColor", "stroke-width": 1.5 },
  h("path", { d: "M2 3.5l3 3 3-3" }),
)

const item = (it) => {
  if (it.random) return h("button", { class: "random-note k-drop-item", type: "button" }, it.text)
  if (it.soon) return h("span", { class: "k-drop-item is-soon" }, it.text)
  return h("a", { class: "k-drop-item", href: it.href }, it.text)
}

const KuripsyNav = () =>
  h("div", { class: "k-nav" }, [
    h("a", { class: "k-brand", href: "/", "aria-label": "Kuripsy 故事心理學首頁" }, [
      h("img", { src: "/static/kuripsy-mark-white.svg", alt: "", width: 26, height: 36 }),
      h("span", { class: "k-brand-name" }, "Kuripsy"),
    ]),
    h("nav", { class: "k-menus", "aria-label": "主選單" }, [
      ...menus.map((m) =>
        h("div", { class: "k-menu" }, [
          h("button", { class: "k-menu-btn", type: "button", "aria-haspopup": "true", "aria-expanded": "false" }, [m.label, chevron]),
          h("div", { class: "k-drop" }, m.items.map(item)),
        ]),
      ),
      h("a", { class: "k-menu-link", href: "/about" }, "關於"),
    ]),
  ])

KuripsyNav.afterDOMLoaded = script

const KuripsyNav_default = () => KuripsyNav

export { KuripsyNav_default as KuripsyNav }
