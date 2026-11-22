// Player page, Elo rating: finds the player in the API by Liquipedia page, loads the
// rating history and draws it. Progressive enhancement: the section ships hidden and
// is revealed only when the API has rated games for this player, so an unknown
// player or an API outage leaves the page unchanged.
;(function () {
  "use strict"
  const section = document.getElementById("player-elo-section")
  if (!section || !window.BwApi) return
  const body = section.querySelector("[data-elo-body]")
  const api = section.dataset.api
  const d = section.dataset
  const esc = BwApi.esc
  const PER_PAGE = 200
  const MAX_PAGES = 25

  function pageTitle(raw) {
    let title = raw || ""
    try { title = decodeURIComponent(title) } catch (e) { /* keep as written */ }
    return title.replace(/_/g, " ").trim()
  }

  async function findPlayer(title) {
    const json = await BwApi.fetchJson(`${api}/api/players?liquipedia_page=${encodeURIComponent(title)}`, {retries: 1})
    const players = json.data || []
    return players.find(p => p.liquipedia_page === title) || players[0] || null
  }

  async function loadHistory(id) {
    let points = []
    let meta = null
    for (let page = 1; page <= MAX_PAGES; page++) {
      const json = await BwApi.fetchJson(`${api}/api/players/${id}/ratings?per_page=${PER_PAGE}&page=${page}`, {retries: 1})
      const chunk = (json.data && json.data.history) || []
      points = points.concat(chunk)
      meta = json.meta || meta
      const total = (json.pagination && json.pagination.total) || 0
      if (chunk.length < PER_PAGE || points.length >= total) break
    }
    return {points, meta}
  }

  function chart(points) {
    const W = 600, H = 160, PAD_X = 6, PAD_Y = 12
    // Start from the rating before the first game so a single game still draws a line.
    const values = [points[0].rating_before].concat(points.map(p => p.rating_after))
    const min = Math.min.apply(null, values)
    const max = Math.max.apply(null, values)
    const span = max - min || 1
    const step = (W - PAD_X * 2) / Math.max(values.length - 1, 1)
    const coords = values.map((v, i) => {
      const x = PAD_X + i * step
      const y = PAD_Y + (1 - (v - min) / span) * (H - PAD_Y * 2)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    const label = (d.tChart || "")
      .replace("{n}", String(points.length))
      .replace("{min}", String(Math.round(min)))
      .replace("{max}", String(Math.round(max)))
    const last = coords[coords.length - 1].split(",")
    return `
      <div class="rounded-box border border-primary/10 p-3">
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-40 text-primary" role="img" aria-label="${esc(label)}" preserveAspectRatio="none">
          <polyline points="${coords.join(" ")}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
          <circle cx="${last[0]}" cy="${last[1]}" r="3" fill="currentColor" />
        </svg>
        <div class="flex justify-between text-[11px] text-base-content/60 font-stats mt-1">
          <span>${esc(dateLabel(points[0].played_at))}</span>
          <span>${Math.round(min)}–${Math.round(max)}</span>
          <span>${esc(dateLabel(points[points.length - 1].played_at))}</span>
        </div>
      </div>`
  }

  function dateLabel(iso) {
    if (!iso) return ""
    const date = new Date(iso)
    if (isNaN(date)) return ""
    return date.toLocaleDateString(d.lang === "ko" ? "ko-KR" : "en-GB", {year: "numeric", month: "short"})
  }

  function tile(label, value) {
    return `
      <div class="glass-card rounded-box px-3 py-2.5 sm:px-4 sm:py-3 min-w-0">
        <dt class="text-[11px] text-base-content/70">${esc(label)}</dt>
        <dd class="font-stats text-lg font-semibold">${esc(value)}</dd>
      </div>`
  }

  function attribution(meta) {
    const src = meta && meta.source
    const method = `<span>${esc(d.tMethod || "")}</span>`
    if (!src) return method
    const url = BwApi.safeUrl(src.url)
    const name = url
      ? `<a href="${esc(url)}" target="_blank" rel="noopener nofollow" class="text-primary hover:underline">${esc(src.name)}</a>`
      : esc(src.name)
    const text = esc(d.tSource || "").replace("{name}", name).replace("{license}", esc(src.license))
    return `${method} <span>${text}</span>`
  }

  async function load() {
    const title = pageTitle(d.lpPage)
    if (!title) return
    const player = await findPlayer(title)
    if (!player || !player.rated_games) return
    const {points, meta} = await loadHistory(player.id)
    if (points.length === 0) return

    const peak = Math.max.apply(null, points.map(p => p.rating_after))
    body.innerHTML = `
      <dl class="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
        ${tile(d.tCurrent, Math.round(player.rating))}
        ${tile(d.tPeak, Math.round(peak))}
        ${tile(d.tGames, player.rated_games)}
      </dl>
      ${chart(points)}
      <p class="text-[11px] text-base-content/60 mt-2">${attribution(meta)}</p>`
    section.hidden = false
  }

  load().catch(function () { /* stay hidden: the page works without the API */ })
})()
