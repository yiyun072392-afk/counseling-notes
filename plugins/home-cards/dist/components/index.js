import { h } from "preact"

// 首頁「主線故事」：三大區塊，從心理學的基礎走到諮商室
// 資料夾名稱要和 content/知識庫/ 底下的一致；#track-1～3 給頁首選單（plugins/kuripsy-nav）用
const groups = [
  {
    title: "心理學的基礎",
    items: [
      { folder: "諮商的心理學基礎/普通心理學", name: "普通心理學" },
      { folder: "諮商的心理學基礎/生物心理學", name: "身體與大腦" },
      { folder: "諮商的心理學基礎/認知心理學", name: "認知心理學" },
      { folder: "心理學方法/心理統計", name: "心理統計" },
      { folder: "心理學方法/心理實驗", name: "心理實驗" },
      { folder: "心理學方法/心理測驗", name: "心理測驗" },
    ],
  },
  {
    title: "個體與社會",
    items: [
      { folder: "諮商的心理學基礎/發展心理學", name: "發展心理" },
      { folder: "諮商的心理學基礎/性格心理學", name: "人格心理" },
      { folder: "諮商的心理學基礎/社會心理學", name: "社會心理" },
      { folder: "心理健康與變態心理學", name: "變態心理" },
    ],
  },
  {
    title: "諮商與心理治療",
    items: [
      { folder: "個案評估與心理衡鑑", name: "診斷與衡鑑" },
      { folder: "諮商與心理治療理論", name: "諮商與心理治療理論" },
      { folder: "團體諮商與心理治療", name: "團體諮商" },
      { folder: "諮商與心理治療實務與專業倫理", name: "實務與倫理" },
    ],
  },
]

// 把主線故事移到「故事牆」前面；沒有 JavaScript 時就留在頁面最下面
const script = `
document.addEventListener("nav", () => {
  const section = document.querySelector(".home-cards")
  const article = document.querySelector(".markdown-rendered")
  if (!section || !article) return
  const target = article.querySelector(":scope > h2#故事牆")
  target ? article.insertBefore(section, target) : article.prepend(section)
})
`

const HomeCards = ({ fileData, allFiles }) => {
  if (fileData.slug !== "index") return null

  const countIn = (folder) =>
    allFiles.filter((f) => {
      const slug = f.slug ?? ""
      return slug.startsWith(`知識庫/${folder}/`) && !slug.endsWith("/index")
    }).length

  const card = ({ folder, name }) => {
    const count = countIn(folder)
    const body = [
      h("span", { class: "home-card-title" }, name),
      h("span", { class: "home-card-count" }, count > 0 ? `${count} 篇` : "未開墾"),
    ]
    return count > 0
      ? h("a", { class: "home-card internal", href: `/知識庫/${folder}` }, body)
      : h("div", { class: "home-card is-empty" }, body)
  }

  const group = ({ title, items }, i) =>
    h("div", { class: "home-group", id: `track-${i + 1}` }, [
      h("div", { class: "home-group-head" }, [
        h("span", { class: "home-group-step" }, String(i + 1).padStart(2, "0")),
        h("h3", { class: "home-group-title" }, title),
      ]),
      h("div", { class: "home-cards-grid" }, items.map(card)),
    ])

  return h("section", { class: "home-cards", id: "main-line" }, [
    h("h2", { class: "home-cards-heading" }, "主線故事"),
    ...groups.map(group),
  ])
}

HomeCards.afterDOMLoaded = script

const HomeCards_default = () => HomeCards

export { HomeCards_default as HomeCards }
