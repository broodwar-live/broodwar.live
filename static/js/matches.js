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

  // /matches: matchup filter (?matchup=TvZ) and "load more" paging. The home page
  // widget shows the five latest series and has neither.
  const PER_PAGE = isHome ? 5 : 50
  const MATCHUPS = ["TvZ", "PvT", "ZvP", "TvT", "PvP", "ZvZ"]
  const filter = document.getElementById("matches-filter")
  const more = document.getElementById("matches-more")
  const params = new URLSearchParams(window.location.search)
  let matchup = MATCHUPS.indexOf(params.get("matchup")) === -1 ? "" : params.get("matchup")
  let page = 1
  let list = null

  function url() {
    const q = `per_page=${PER_PAGE}&page=${page}` + (matchup ? `&matchup=${matchup}` : "")
    return `${api}/api/matches?${q}`
  }

  async function load() {
    mount.setAttribute("aria-busy", "true")
    if (more) more.hidden = true
    try {
      const json = await BwApi.fetchJson(url())
      const matches = json.data || []
      if (page === 1) {
        mount.innerHTML = matches.length === 0
          ? `<p class="text-sm text-base-content/60">${esc(d.tEmpty || "No matches recorded.")}</p>`
          : `<div class="space-y-2" data-match-list></div>`
        list = mount.querySelector("[data-match-list]")
      }
      if (list) list.insertAdjacentHTML("beforeend", matches.map(renderMatch).join(""))
      if (more) more.hidden = matches.length < PER_PAGE
    } catch (e) {
      if (page === 1) BwApi.showError(mount, esc(d.tError || "Could not load matches."), load)
      else if (more) more.hidden = false
    }
    mount.setAttribute("aria-busy", "false")
  }

  if (filter) {
    filter.value = matchup
    filter.addEventListener("change", function () {
      matchup = filter.value
      page = 1
      history.replaceState(null, "", window.location.pathname + (matchup ? "?matchup=" + matchup : ""))
      load()
    })
    filter.closest("form").hidden = false
  }
  if (more) {
    more.addEventListener("click", function () {
      page += 1
      load()
    })
  }

  load()
})()
