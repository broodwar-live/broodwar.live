// Matches listing widget: recent series from /api/matches.
// Renders into #matches-app (/matches) and #recent-matches (home page).
;(function () {
  "use strict"
  const mount = document.getElementById("matches-app") || document.getElementById("recent-matches")
  if (!mount || !window.BwApi) return

  const api = mount.dataset.api
  const d = mount.dataset
  const esc = BwApi.esc
  const isHome = mount.id === "recent-matches"
  const RACE_COLORS = {terran: "text-race-terran", protoss: "text-race-protoss", zerg: "text-race-zerg"}
  const RACE_LETTER = {terran: "T", protoss: "P", zerg: "Z", random: "R"}

  function dateLabel(iso) {
    if (!iso) return ""
    const date = new Date(iso)
    if (isNaN(date)) return ""
    return date.toLocaleDateString(d.lang === "ko" ? "ko-KR" : "en-GB", {year: "numeric", month: "short", day: "numeric"})
  }

  function renderMatch(m) {
    const pa = m.player_a || {}
    const pb = m.player_b || {}
    const winner = m.score_a > m.score_b ? "a" : "b"
    const tournament = m.tournament ? m.tournament.name || m.tournament.short_name : ""
    const srcUrl = BwApi.safeUrl(m.source && (m.source.revision_url || m.source.url))
    const source = srcUrl
      ? `<a href="${esc(srcUrl)}" target="_blank" rel="noopener nofollow" class="text-primary hover:underline">${esc(d.tSource || "Source")}</a>`
      : ""

    return `
      <div class="glass-card rounded-box px-4 py-3 flex items-center gap-4">
        <div class="hidden sm:block w-40 shrink-0 min-w-0">
          <span class="block text-[11px] text-base-content/80 font-medium truncate">${esc(tournament)}</span>
          <span class="block text-[11px] text-base-content/60 truncate">${esc(m.round || m.stage || "")}</span>
        </div>
        <div class="flex-1 flex items-center justify-center gap-3 min-w-0">
          <div class="flex items-center gap-2 flex-1 justify-end min-w-0">
            <span class="font-semibold text-sm truncate ${winner === "a" ? "text-base-content" : "text-base-content/60"}">${esc(pa.name || "?")}</span>
            <span class="text-[10px] font-bold badge-race shrink-0 ${RACE_COLORS[m.race_a] || ""}">${esc(RACE_LETTER[m.race_a] || "?")}</span>
          </div>
          <div class="flex items-center gap-1.5 shrink-0 font-stats text-sm">
            <span class="font-bold ${winner === "a" ? "text-primary" : "text-base-content/60"}">${esc(m.score_a)}</span>
            <span class="text-base-content/40">:</span>
            <span class="font-bold ${winner === "b" ? "text-primary" : "text-base-content/60"}">${esc(m.score_b)}</span>
          </div>
          <div class="flex items-center gap-2 flex-1 min-w-0">
            <span class="text-[10px] font-bold badge-race shrink-0 ${RACE_COLORS[m.race_b] || ""}">${esc(RACE_LETTER[m.race_b] || "?")}</span>
            <span class="font-semibold text-sm truncate ${winner === "b" ? "text-base-content" : "text-base-content/60"}">${esc(pb.name || "?")}</span>
          </div>
        </div>
        <div class="hidden sm:flex items-center gap-4 shrink-0 text-[11px]">
          <span class="text-base-content/60 w-24 text-right whitespace-nowrap">${esc(dateLabel(m.played_at))}</span>
          <span class="w-12 text-right">${source}</span>
        </div>
      </div>`
  }

  async function load() {
    try {
      const limit = isHome ? 5 : 50
      const json = await BwApi.fetchJson(`${api}/api/matches?per_page=${limit}`)
      const matches = json.data || []
      mount.innerHTML = matches.length === 0
        ? `<p class="text-sm text-base-content/60">${esc(d.tEmpty || "No matches recorded.")}</p>`
        : `<div class="space-y-2">${matches.map(renderMatch).join("")}</div>`
    } catch (e) {
      BwApi.showError(mount, esc(d.tError || "Could not load matches."), load)
    }
    mount.setAttribute("aria-busy", "false")
  }

  load()
})()
