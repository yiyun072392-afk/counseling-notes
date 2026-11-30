// 主線故事的分類：首頁的主線故事和文章頁的側邊選單共用這份清單
// folder 要和 content/知識庫/ 底下的資料夾一致
export const MAIN_LINE = [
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

// 主線的閱讀順序：照首頁故事牆的連結順序，但跳過「從這裡開始」那一區（那裡挑的是入門故事，不是閱讀順序）
export function readingOrder(home, resolveNote) {
  const body = home.body.replace(/###\s*從這裡開始[\s\S]*?(?=\n###?\s)/, "")
  const order = []
  for (const m of body.matchAll(/\[\[([^\]|#]+)/g)) {
    const n = resolveNote(m[1])
    if (n && !order.includes(n.slug)) order.push(n.slug)
  }
  return order
}

// 某個學科底下的文章，依主線的閱讀順序排；首頁沒列到的排在後面
export function notesIn(folder, notes, order = []) {
  const rank = (n) => {
    const i = order.indexOf(n.slug)
    return i < 0 ? order.length : i
  }
  return notes
    .filter((n) => !n.isFolderIndex && n.rel.startsWith(`知識庫/${folder}/`))
    .sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title, "zh-Hant", { numeric: true }))
}

// 資料夾在主線上的名稱，例如「生物心理學」→「身體與大腦」
export function mainLineName(path) {
  for (const t of MAIN_LINE) for (const it of t.items) if (path === `知識庫/${it.folder}`) return it.name
  return null
}
