import { h } from "preact"

// 首頁主視覺：大標、兩顆按鈕、今日故事
// 今日故事依序找下面的文章，用第一篇已經上線的；要換故事，改這個清單就好
const featured = [
  {
    match: "感覺閾限",
    label: "感覺與知覺",
    title: "凝視太陽的心理學家",
    quote: "心理世界和物理世界能不能統一？",
    name: "感覺閾限",
    img: "/static/fechner-blue.webp",
    caption: "古斯塔夫．費希納 Gustav Fechner",
  },
  {
    match: "額葉-frontal-lobe",
    label: "生物心理學",
    title: "一根鐵棍穿過工頭的頭",
    quote: "1848 年，他在工地意外中活了下來，身邊的人卻說他不再是原來的他。",
    name: "額葉",
    img: "https://commons.wikimedia.org/wiki/Special:FilePath/Phineas_gage_-_1868_skull_diagram.jpg?width=900",
    caption: "哈洛畫的蓋吉頭骨，1868",
    tint: true,
  },
]

const KuripsyHero = ({ fileData, allFiles }) => {
  if (fileData.slug !== "index") return null

  const live = (match) =>
    allFiles.find((f) => {
      const slug = f.slug ?? ""
      return slug.startsWith("知識庫/") && slug.toLowerCase().includes(match.toLowerCase())
    })
  let story = null
  let file = null
  for (const s of featured) {
    file = live(s.match)
    if (file) {
      story = s
      break
    }
  }

  return h("section", { class: "k-hero" }, [
    h("p", { class: "k-eyebrow" }, "KURIPSY · STORY PSYCHOLOGY"),
    h("h1", { class: "k-hero-title" }, [
      h("span", { class: "k-hero-big" }, "故事，"),
      "是我們從渾沌的生活中，",
      h("br", {}),
      "萃取意義的途徑。",
    ]),
    h("div", { class: "k-actions" }, [
      h("a", { class: "k-btn k-btn-primary", href: "#main-line" }, "閱讀主線故事"),
      h("button", { class: "random-note k-btn", type: "button" }, "隨機閱讀"),
    ]),
    story &&
      h("a", { class: "k-today internal", href: "/" + encodeURI(file.slug) }, [
        h("div", { class: "k-today-text" }, [
          h("span", { class: "k-today-label" }, `今日故事 · ${story.label}`),
          h("span", { class: "k-today-title" }, story.title),
          h("span", { class: "k-today-quote" }, story.quote),
          h("span", { class: "k-today-link" }, `閱讀「${story.name}」`),
        ]),
        h("figure", { class: "k-today-fig" + (story.tint ? " is-tint" : "") }, [
          h("img", { src: story.img, alt: story.caption, loading: "eager" }),
          h("figcaption", {}, story.caption),
        ]),
      ]),
  ])
}

const KuripsyHero_default = () => KuripsyHero

export { KuripsyHero_default as KuripsyHero }
