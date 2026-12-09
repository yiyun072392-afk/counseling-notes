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

// ── 朗讀：用瀏覽器內建的語音，一段一段念文章，念到哪段就標亮哪段 ──
// 朗讀中點任何一段，就從那段開始念；不支援語音的瀏覽器不顯示按鈕
;(() => {
  const box = document.querySelector(".tts")
  const article = document.querySelector("article.markdown-rendered")
  const synth = window.speechSynthesis
  if (!box || !article || !synth || !window.SpeechSynthesisUtterance) return

  const playBtn = box.querySelector(".tts-play")
  const stopBtn = box.querySelector(".tts-stop")
  const rateBtn = box.querySelector(".tts-rate")
  const label = playBtn.querySelector("span")
  const RATES = [1, 1.25, 1.5, 0.8]
  let rate = Number(localStorage.getItem("tts-rate")) || 1
  rateBtn.textContent = rate + "x"

  // 要念的段落：故事、標題、內文和清單；跳過目錄、測驗、圖片來源、程式碼
  const SKIP = ".story-toc, .quiz, .callout[data-callout='quiz'], .cover-credit, pre, figure, .k-extras"
  // 「待補」是寫給自己的待辦，念到那裡就停
  const blocks = () => {
    const all = [...article.querySelectorAll("h2, h3, h4, p, li, blockquote > .callout-title")]
    const end = all.findIndex((el) => el.tagName === "H2" && el.textContent.trim() === "待補")
    return (end < 0 ? all : all.slice(0, end)).filter(
      (el) =>
        !el.closest(SKIP) &&
        !(el.tagName === "P" && el.closest("li")) &&
        !el.querySelector(":scope > p, :scope > ul, :scope > ol") &&
        clean(el).length > 0,
    )
  }
  // 只念這一層的文字；清單項目裡的子清單會各自另外念
  const clean = (el) => {
    const c = el.cloneNode(true)
    c.querySelectorAll("ul, ol, sup, .footnote-ref").forEach((n) => n.remove())
    return c.textContent.replace(/^[←→\s]+/, "").replace(/\s+/g, " ").trim()
  }

  // 挑中文語音：優先台灣華語，其次任何中文
  let voice = null
  const pickVoice = () => {
    const vs = synth.getVoices()
    voice =
      vs.find((v) => /zh[-_]TW/i.test(v.lang)) ||
      vs.find((v) => /zh[-_](HK|Hant)/i.test(v.lang)) ||
      vs.find((v) => /^zh/i.test(v.lang)) ||
      null
  }
  pickVoice()
  synth.addEventListener?.("voiceschanged", pickVoice)

  let list = []
  let idx = 0
  let state = "idle" // idle | playing | paused
  let run = 0 // 每次重新開始都換一個號碼，舊的念完事件就不會干擾

  const mark = () => {
    article.querySelectorAll(".tts-current").forEach((n) => n.classList.remove("tts-current"))
    const el = list[idx]
    if (!el) return
    el.classList.add("tts-current")
    const r = el.getBoundingClientRect()
    if (r.top < 80 || r.bottom > innerHeight - 40) el.scrollIntoView({ behavior: "smooth", block: "center" })
  }

  // 太長的段落切成句子，避免某些瀏覽器念到一半自己停掉
  const chunks = (text) => {
    const parts = text.match(/[^。！？!?；;]+[。！？!?；;]*/g) || [text]
    const out = []
    let buf = ""
    for (const p of parts) {
      if ((buf + p).length > 120 && buf) {
        out.push(buf)
        buf = p
      } else buf += p
    }
    if (buf) out.push(buf)
    return out
  }

  const speakFrom = (i) => {
    const my = ++run
    synth.cancel()
    idx = i
    if (idx >= list.length) return stop()
    mark()
    const pieces = chunks(clean(list[idx]))
    let k = 0
    const next = () => {
      if (my !== run) return
      if (k >= pieces.length) return speakFrom(idx + 1)
      const u = new SpeechSynthesisUtterance(pieces[k++])
      u.lang = voice?.lang || "zh-TW"
      if (voice) u.voice = voice
      u.rate = rate
      u.onend = next
      u.onerror = (e) => {
        if (my === run && e.error !== "interrupted" && e.error !== "canceled") next()
      }
      synth.speak(u)
    }
    next()
  }

  const setUI = () => {
    const playing = state === "playing"
    label.textContent = playing ? "暫停" : state === "paused" ? "繼續" : "朗讀"
    playBtn.setAttribute("aria-label", playing ? "暫停朗讀" : "朗讀這篇文章")
    playBtn.querySelector("svg").innerHTML = playing
      ? '<rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect>'
      : '<path d="M8 5v14l11-7z"></path>'
    stopBtn.hidden = state === "idle"
    article.classList.toggle("tts-on", state !== "idle")
  }

  const stop = () => {
    run++
    synth.cancel()
    state = "idle"
    idx = 0
    article.querySelectorAll(".tts-current").forEach((n) => n.classList.remove("tts-current"))
    setUI()
  }

  playBtn.addEventListener("click", () => {
    if (state === "playing") {
      // 暫停：直接停掉，記住念到哪一段，繼續時從這段開頭重念（手機上 pause() 不可靠）
      run++
      synth.cancel()
      state = "paused"
    } else {
      if (state === "idle") list = blocks()
      state = "playing"
      speakFrom(idx)
    }
    setUI()
  })
  stopBtn.addEventListener("click", stop)
  rateBtn.addEventListener("click", () => {
    rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]
    rateBtn.textContent = rate + "x"
    try {
      localStorage.setItem("tts-rate", rate)
    } catch {}
    if (state === "playing") speakFrom(idx)
  })

  // 朗讀中點某一段（不是點連結），就從那段開始念
  article.addEventListener("click", (e) => {
    if (state === "idle" || e.target.closest("a, button, summary, input")) return
    const i = list.findIndex((el) => el.contains(e.target))
    if (i < 0) return
    state = "playing"
    setUI()
    speakFrom(i)
  })

  addEventListener("pagehide", () => synth.cancel())
  box.hidden = false
})()

// ── 人物卡：照片的直徑跟右邊文字一樣高（存成 --ph），文字換行改變高度時重算 ──
;(() => {
  const cards = [...document.querySelectorAll('.callout[data-callout="person"]')]
  if (!cards.length) return
  const textHeight = (card) => {
    const parts = [...card.querySelectorAll(":scope > .callout-title, :scope > .callout-content > p")]
    if (!parts.length) return 0
    const top = parts[0].getBoundingClientRect().top
    const bottom = Math.max(...parts.map((el) => el.getBoundingClientRect().bottom))
    return bottom - top
  }
  const fit = (card) => {
    // 照片變寬會擠壓文字、讓文字變高，所以重複量幾次直到穩定
    for (let i = 0; i < 4; i++) {
      // 上限：卡片寬度的 28%、最大 140px，免得窄卡片的照片把文字擠成長條
      const cap = Math.min(140, card.clientWidth * 0.28)
      const h = Math.round(Math.max(64, Math.min(textHeight(card), cap)))
      if (card.style.getPropertyValue("--ph") === h + "px") break
      card.style.setProperty("--ph", h + "px")
    }
  }
  const all = () => cards.forEach(fit)
  all()
  if (document.fonts) document.fonts.ready.then(all)
  let t
  addEventListener("resize", () => {
    clearTimeout(t)
    t = setTimeout(all, 100)
  })
})()

// ── 圖片燈箱：點文章裡的圖片，放大顯示在畫面中間；點背景、按 Esc 或關閉鈕收起 ──
;(() => {
  const article = document.querySelector(".markdown-rendered")
  if (!article) return
  const imgs = [...article.querySelectorAll("img")].filter((img) => !img.closest("a") && !img.closest(".callout[data-callout=\"person\"]")) // 人物卡的小頭像不放大
  if (!imgs.length) return
  const box = document.createElement("div")
  box.className = "lightbox"
  box.hidden = true
  box.setAttribute("role", "dialog")
  box.setAttribute("aria-modal", "true")
  box.setAttribute("aria-label", "放大圖片")
  box.innerHTML =
    '<button class="lightbox-close" type="button" aria-label="關閉">×</button>' +
    '<figure class="lightbox-figure"><img alt="" /><figcaption></figcaption></figure>'
  document.body.append(box)
  const big = box.querySelector("img")
  const cap = box.querySelector("figcaption")
  const closeBtn = box.querySelector(".lightbox-close")
  let last = null
  const open = (img) => {
    last = img
    big.src = img.currentSrc || img.src
    big.alt = img.alt
    const fc = img.closest("figure")?.querySelector("figcaption")
    cap.textContent = fc ? fc.textContent : img.alt || ""
    cap.hidden = !cap.textContent
    box.hidden = false
    document.documentElement.classList.add("lightbox-open")
    closeBtn.focus()
  }
  const close = () => {
    box.hidden = true
    big.removeAttribute("src")
    document.documentElement.classList.remove("lightbox-open")
    last?.focus()
  }
  imgs.forEach((img) => {
    img.classList.add("zoomable")
    img.tabIndex = 0
    img.addEventListener("click", (e) => {
      e.stopPropagation()
      open(img)
    })
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        open(img)
      }
    })
  })
  box.addEventListener("click", (e) => {
    if (e.target !== big) close()
  })
  addEventListener("keydown", (e) => {
    if (!box.hidden && e.key === "Escape") close()
  })
})()
