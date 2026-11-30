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

// 主線的閱讀順序（側邊選單、學科頁的排序）
// 首頁故事牆改成依故事類型分區後，閱讀順序就不能再跟著故事牆走，所以固定寫在這裡；
// 新文章加到這個清單裡想要的位置。清單沒列到、但首頁有連到的文章，照首頁出現的順序排在後面
export const READING_ORDER = [
  "about",
  "神經系統",
  "神經元 Neuron",
  "脊髓 Spinal Cord",
  "軀體神經系統 Somatic Nervous System",
  "自律神經系統 Autonomic Nervous System",
  "腦幹 Brainstem",
  "小腦 Cerebellum",
  "間腦 Diencephalon",
  "大腦皮質 Cerebral Cortex",
  "額葉 Frontal Lobe",
  "頂葉 Parietal Lobe",
  "枕葉 Occipital Lobe",
  "顳葉 Temporal Lobe",
  "社會心理學導論",
  "精神分析 Psychoanalysis",
  "伊底帕斯情結 Oedipus Complex",
  "心理社會發展階段",
  "夢的解析 The Interpretation of Dreams",
  "移情與反移情 Transference and Countertransference",
  "分析心理學 Analytical Psychology",
  "精神分析的女性主義批判",
  "荷妮的神經症理論 Karen Horney",
  "自我防衛機制 Ego-defense mechanisms",
  "客體關係理論 Object Relations Theory",
  "自體心理學 Self Psychology",
  "依附理論 Attachment Theory",
  "存在主義治療 Existential Therapy",
  "完形治療 Gestalt Therapy",
  "個人中心治療 Person-Centered Therapy",
  "失語症 Aphasia",
  "性心理發展階段",
  "前伊底帕斯期",
  "《伊底帕斯王》（Oedipus Rex）",
  "衡鑑與診斷的倫理議題",
]

export function readingOrder(home, resolveNote) {
  const order = []
  const add = (name) => {
    const n = resolveNote(name)
    if (n && !order.includes(n.slug)) order.push(n.slug)
  }
  READING_ORDER.forEach(add)
  for (const m of home.body.matchAll(/\[\[([^\]|#]+)/g)) add(m[1])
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
