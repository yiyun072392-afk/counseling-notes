import { h } from "preact"

// 首頁故事牆下面的「複習」「測驗」卡片
// 沒有 JavaScript 時留在頁面最下面；有的話移到「其他筆記」前面
const script = `
document.addEventListener("nav", () => {
  const section = document.querySelector(".k-extras")
  const article = document.querySelector(".markdown-rendered")
  if (!section || !article) return
  const target = article.querySelector(":scope > h2#其他筆記")
  target ? article.insertBefore(section, target) : article.appendChild(section)
})
`

const KuripsyExtras = ({ fileData }) => {
  if (fileData.slug !== "index") return null
  return h("section", { class: "k-extras" }, [
    h("div", { class: "k-card k-card-blue" }, [
      h("span", { class: "k-card-title" }, "複習"),
      h("p", {}, "每一節都有小測驗：第一題考這一節的重點，第二題把前面讀過的各節串起來考。"),
      h("button", { class: "random-note k-card-link", type: "button" }, "來一輪測驗 →"),
    ]),
    h("div", { class: "k-card" }, [
      h("span", { class: "k-card-title" }, "測驗"),
      h("p", {}, "回答幾個情境題，看看你跟羅傑斯、榮格還是貝克最像。"),
      h("span", { class: "k-soon" }, "準備中"),
    ]),
  ])
}

KuripsyExtras.afterDOMLoaded = script

const KuripsyExtras_default = () => KuripsyExtras

export { KuripsyExtras_default as KuripsyExtras }
