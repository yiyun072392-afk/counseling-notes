// 網站的互動：頁首下拉選單、搜尋、隨機抽一篇、小測驗

// ── 頁首下拉選單：滑鼠停在上面就展開；手機上點一下展開、再點一下收起 ──
;(() => {
  const menus = [...document.querySelectorAll(".k-menu")]
  const closeAll = (except) =>
    menus.forEach((m) => {
      if (m === except) return
      m.classList.remove("open")
      m.querySelector(".k-menu-btn")?.setAttribute("aria-expanded", "false")
    })
  for (const m of menus) {
    const btn = m.querySelector(".k-menu-btn")
    btn?.addEventListener("click", (e) => {
      e.stopPropagation()
      const open = !m.classList.contains("open")
      closeAll(m)
      m.classList.toggle("open", open)
      btn.setAttribute("aria-expanded", String(open))
    })
  }
  document.addEventListener("click", () => closeAll(null))
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeAll(null))
})()

// ── 搜尋：用 Pagefind，第一次打開時才載入 ──
;(() => {
  const dialog = document.querySelector(".k-search")
  if (!dialog) return
  let ready = false
  const open = async () => {
    dialog.showModal()
    if (!ready) {
      ready = true
      const css = document.createElement("link")
      css.rel = "stylesheet"
      css.href = "/pagefind/pagefind-ui.css"
      document.head.appendChild(css)
      await new Promise((res) => {
        const s = document.createElement("script")
        s.src = "/pagefind/pagefind-ui.js"
        s.onload = res
        document.head.appendChild(s)
      })
      new window.PagefindUI({
        element: "#search",
        showSubResults: true,
        showImages: false,
        resetStyles: false,
        translations: { placeholder: "搜尋筆記", zero_results: "找不到「[SEARCH_TERM]」", many_results: "找到 [COUNT] 篇", one_result: "找到 1 篇", clear_search: "清除", load_more: "顯示更多" },
      })
    }
    setTimeout(() => dialog.querySelector("input")?.focus(), 50)
  }
  document.querySelectorAll("[data-search-open]").forEach((b) => b.addEventListener("click", open))
  dialog.querySelector("[data-search-close]")?.addEventListener("click", () => dialog.close())
  dialog.addEventListener("click", (e) => e.target === dialog && dialog.close())
  document.addEventListener("keydown", (e) => {
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName))) {
      e.preventDefault()
      open()
    }
  })
})()

// ── 隨機抽一篇筆記 ──
;(() => {
  let list = null
  document.querySelectorAll(".random-note").forEach((b) =>
    b.addEventListener("click", async () => {
      list ??= await fetch("/static/contentIndex.json").then((r) => r.json())
      const pool = list.filter((h) => h !== location.pathname)
      if (pool.length) location.href = pool[Math.floor(Math.random() * pool.length)]
    }),
  )
})()

// ── 小測驗：把 > [!quiz] 區塊變成可以點的選擇題 ──
// 選項和解析用全形直線「｜」隔開；[x] 是正確答案
;(() => {
  const SEP = "｜"
  const shuffle = (arr) => {
    const a = arr.slice()
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  document.querySelectorAll('.callout[data-callout="quiz"]').forEach((block) => {
    const content = block.querySelector(".callout-content") || block
    const list = content.querySelector("ol")
    if (!list) return
    const questions = []
    Array.from(list.children).forEach((li) => {
      const optionList = li.querySelector("ul")
      if (!optionList) return
      const stemNode = li.cloneNode(true)
      stemNode.querySelectorAll("ul").forEach((n) => n.remove())
      const stem = stemNode.textContent.trim()
      const options = Array.from(optionList.children).map((opt) => {
        const box = opt.querySelector('input[type="checkbox"]')
        const node = opt.cloneNode(true)
        node.querySelectorAll("input").forEach((n) => n.remove())
        const raw = node.textContent.trim()
        const i = raw.indexOf(SEP)
        return { label: (i < 0 ? raw : raw.slice(0, i)).trim(), why: i < 0 ? "" : raw.slice(i + 1).trim(), correct: !!(box && box.checked) }
      })
      questions.push({ stem, options })
    })
    if (!questions.length) return

    const wrap = document.createElement("div")
    wrap.className = "quiz"
    const score = document.createElement("p")
    score.className = "quiz-score"
    let answered = 0
    let right = 0
    const updateScore = () => {
      score.textContent = answered === questions.length ? `正確 ${right} / ${questions.length} 題` : `已作答 ${answered} / ${questions.length} 題`
    }
    const render = () => {
      wrap.innerHTML = ""
      answered = 0
      right = 0
      questions.forEach((q, qi) => {
        const card = document.createElement("div")
        card.className = "quiz-q"
        const stem = document.createElement("p")
        stem.className = "quiz-stem"
        stem.textContent = `${qi + 1}. ${q.stem}`
        const opts = document.createElement("div")
        opts.className = "quiz-options"
        const feedback = document.createElement("div")
        feedback.className = "quiz-feedback"
        const buttons = []
        shuffle(q.options).forEach((o) => {
          const b = document.createElement("button")
          b.type = "button"
          b.className = "quiz-option"
          b.textContent = o.label
          b.addEventListener("click", () => {
            if (card.dataset.done) return
            card.dataset.done = "1"
            answered++
            if (o.correct) right++
            buttons.forEach(({ btn, opt }) => {
              btn.disabled = true
              if (opt.correct) btn.classList.add("is-correct")
            })
            if (!o.correct) b.classList.add("is-wrong")
            const verdict = document.createElement("p")
            verdict.className = "quiz-verdict " + (o.correct ? "ok" : "ng")
            verdict.textContent = o.correct ? "正確" : "錯誤"
            feedback.appendChild(verdict)
            if (o.why) {
              const p = document.createElement("p")
              p.textContent = (o.correct ? "" : `「${o.label}」：`) + o.why
              feedback.appendChild(p)
            }
            if (!o.correct) {
              const ans = q.options.find((x) => x.correct)
              if (ans) {
                const p = document.createElement("p")
                p.textContent = `正確答案是「${ans.label}」` + (ans.why ? `：${ans.why}` : "。")
                feedback.appendChild(p)
              }
            }
            updateScore()
          })
          buttons.push({ btn: b, opt: o })
          opts.appendChild(b)
        })
        card.append(stem, opts, feedback)
        wrap.appendChild(card)
      })
      const footer = document.createElement("div")
      footer.className = "quiz-footer"
      const reset = document.createElement("button")
      reset.type = "button"
      reset.className = "quiz-reset"
      reset.textContent = "重新作答"
      reset.addEventListener("click", render)
      footer.append(score, reset)
      wrap.appendChild(footer)
      updateScore()
    }
    list.replaceWith(wrap)
    render()
  })
})()

// 故事卡片的照片：依 data-focus="x,y"（重點在圖片的百分比位置）裁切，
// 讓重點盡量落在卡片畫面的正中間；卡片大小變了就重算
;(() => {
  const imgs = [...document.querySelectorAll("img[data-focus]")]
  if (!imgs.length) return
  const place = (img) => {
    const w = img.clientWidth
    const h = img.clientHeight
    const iw = img.naturalWidth
    const ih = img.naturalHeight
    if (!w || !h || !iw || !ih) return
    const [fx, fy] = img.dataset.focus.split(",").map((n) => Number(n) / 100)
    const s = Math.max(w / iw, h / ih)
    const dw = iw * s
    const dh = ih * s
    const x = Math.min(Math.max(fx * dw - w / 2, 0), dw - w)
    const y = Math.min(Math.max(fy * dh - h / 2, 0), dh - h)
    img.style.objectPosition = `${-x}px ${-y}px`
  }
  const all = () => imgs.forEach(place)
  imgs.forEach((img) => (img.complete ? place(img) : img.addEventListener("load", () => place(img))))
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver((es) => es.forEach((e) => place(e.target)))
    imgs.forEach((img) => ro.observe(img))
  } else {
    addEventListener("resize", all)
  }
})()
