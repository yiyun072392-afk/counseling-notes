// 「隨機複習」抽籤用的筆記清單（不含首頁、關於、資料夾介紹頁）
import { loadSite } from "../../lib/notes.js"

export async function GET() {
  const { notes } = await loadSite()
  const list = notes.filter((n) => n.slug.startsWith("知識庫/") && !n.isFolderIndex).map((n) => n.href)
  return new Response(JSON.stringify(list), { headers: { "Content-Type": "application/json" } })
}
