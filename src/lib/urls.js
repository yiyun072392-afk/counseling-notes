// 網址一律用英文：資料夾查下面的對照表，文章用檔名後面的英文
// 例：知識庫/諮商與心理治療理論/依附理論 Attachment Theory.md → /counseling-theories/attachment-theory
// 舊的中文網址會自動轉址到新網址（見 [...slug].astro）

// 資料夾的英文名稱；新增資料夾時在這裡補一行，沒補的會先用中文
// 「知識庫」這一層不放進網址
export const FOLDER_URL = {
  知識庫: "",
  諮商的心理學基礎: "foundations",
  普通心理學: "general-psychology",
  生物心理學: "biological-psychology",
  神經心理學: "neuropsychology",
  認知心理學: "cognitive-psychology",
  發展心理學: "developmental-psychology",
  性格心理學: "personality-psychology",
  社會心理學: "social-psychology",
  心理學方法: "methods",
  心理統計: "statistics",
  心理實驗: "experimental-psychology",
  心理測驗: "psychological-testing",
  心理健康與變態心理學: "abnormal-psychology",
  個案評估與心理衡鑑: "assessment",
  諮商與心理治療理論: "counseling-theories",
  團體諮商與心理治療: "group-counseling",
  諮商與心理治療實務與專業倫理: "practice-and-ethics",
}

// 檔名沒有英文的文章，在這裡指定英文網址
// 也可以直接在文章開頭的設定寫 slug: english-name，優先用那個
export const NOTE_URL = {
  衡鑑與診斷的倫理議題: "assessment-ethics",
  我的生命科學筆記: "life-science-notes",
  神經心理學導論: "intro-to-neuropsychology",
  神經系統: "nervous-system",
  心理社會發展階段: "psychosocial-stages",
  社會心理學導論: "intro-to-social-psychology",
  助人歷程的基礎: "helping-process-basics",
  前伊底帕斯期: "pre-oedipal-stage",
  性心理發展階段: "psychosexual-stages",
  精神分析的女性主義批判: "feminist-critique-of-psychoanalysis",
  about: "about",
  privacy: "privacy",
  index: "index",
}

export const toSlug = (s) =>
  s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

// 從「依附理論 Attachment Theory」或「《伊底帕斯王》（Oedipus Rex）」取出英文部分
const englishPart = (name) => {
  const m = name.match(/(?:\s|（|\()([A-Za-z][\x20-\x7e]*?)\)?）?\s*$/)
  return m ? toSlug(m[1]) : ""
}

const fallback = (seg) => seg.trim().replace(/\s+/g, "-").replace(/[?#%]/g, "").toLowerCase()

export const folderUrl = (dir) =>
  dir
    .split("/")
    .filter(Boolean)
    .map((seg) => (seg in FOLDER_URL ? FOLDER_URL[seg] : fallback(seg)))
    .filter(Boolean)
    .join("/")

export const folderHref = (dir) => {
  const u = folderUrl(dir)
  return u ? `/${u}/` : "/"
}

// 文章的網址（不含開頭的 /）
export const noteUrl = (dir, name, frontmatterSlug) => {
  const last = frontmatterSlug ? toSlug(String(frontmatterSlug)) : NOTE_URL[name] ?? (englishPart(name) || fallback(name))
  return [folderUrl(dir), last].filter(Boolean).join("/")
}
