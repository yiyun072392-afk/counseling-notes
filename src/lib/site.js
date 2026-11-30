// 網站基本資料
export const SITE = {
  name: "Kuripsy 故事心理學",
  suffix: " | Kuripsy 故事心理學",
  url: "https://kuripsy.space",
  description: "每篇心理學筆記都從一段故事開始。",
  // 作者：結構化資料（JSON-LD）裡用，讓 Google 知道誰寫的、去哪裡看介紹
  author: { name: "久里", url: "/about" },
  gtm: process.env.GTM_ID || "GTM-T6LW7MKH",
  adsense: process.env.ADSENSE_CLIENT || "ca-pub-6499066932083014",
}
