// Balance stats widget: matchup winrates from /api/balance, overall and per year.
// Renders into #balance-app. Every figure shows its sample size; mirror matchups
// have no winrate and show only the number of games.
;(function () {
  "use strict"
  const mount = document.getElementById("balance-app")
  if (!mount || !window.BwApi) return
  const api = mount.dataset.api
  const d = mount.dataset
  const esc = BwApi.esc
  const RACE_BG = {T: "bg-race-terran", P: "bg-race-protoss", Z: "bg-race-zerg"}

  function games(n) {
    return esc(d.tGames || "{n}").replace("{n}", esc(n))
  }

  function bar(stat) {
    const name = String(stat.matchup || "")
    if (stat.winrate == null) {
      return `
        <div class="flex items-center justify-between text-xs">
          <span class="font-semibold">${esc(name)}</span>
          <span class="text-base-content/60">${esc(d.tMirror)} · ${games(stat.n)}</span>
        </div>`
    }
    const a = Number(stat.winrate)
    const b = Math.round((100 - a) * 10) / 10
    return `
      <div>
        <div class="flex items-center justify-between text-xs mb-1.5">
          <span class="font-semibold">${esc(name)}</span>
          <span class="font-stats text-base-content/80">${esc(a)}% – ${esc(b)}%</span>
        </div>
        <div class="flex h-1.5 rounded-full overflow-hidden bg-base-content/5" aria-hidden="true">
          <div class="${RACE_BG[name.charAt(0)] || "bg-primary"}" style="width: ${a}%"></div>
          <div class="${RACE_BG[name.charAt(2)] || "bg-secondary"}" style="width: ${b}%"></div>
        </div>
        <div class="flex justify-between text-[11px] text-base-content/60 mt-1 font-stats">
          <span>${esc(stat.wins)}–${esc(stat.losses)}</span>
          <span>${games(stat.n)}</span>
        </div>
      </div>`
  }

  function card(title, n, matchups) {
    return `
      <section class="glass-card rounded-box p-6">
        <div class="flex items-baseline justify-between mb-4">
          <h2 class="text-sm font-semibold">${esc(title)}</h2>
          <span class="text-[11px] text-base-content/60">${games(n)}</span>
        </div>
        <div class="space-y-5">${(matchups || []).map(bar).join("")}</div>
      </section>`
  }

  function source(meta) {
    const src = meta && meta.source
    if (!src) return ""
    const url = BwApi.safeUrl(src.url)
    const name = url
      ? `<a href="${esc(url)}" target="_blank" rel="noopener nofollow" class="text-primary hover:underline">${esc(src.name)}</a>`
      : esc(src.name)
    return `<p class="text-[11px] text-base-content/60 mt-4">${esc(d.tSource || "").replace("{name}", name).replace("{license}", esc(src.license))}</p>`
  }

  async function load() {
    BwApi.showLoading(mount)
    try {
      const json = await BwApi.fetchJson(`${api}/api/balance`)
      const data = json.data || {}
      if (!data.n) {
        mount.innerHTML = `<p class="text-sm text-base-content/60">${esc(d.tEmpty)}</p>`
      } else {
        const years = (data.by_year || []).slice().sort((x, y) => y.year - x.year)
        mount.innerHTML = `
          <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            ${card(d.tOverall, data.n, data.overall)}
            ${years.map(y => card(y.year, y.n, y.matchups)).join("")}
          </div>
          ${source(json.meta)}`
      }
    } catch (e) {
      BwApi.showError(mount, esc(d.tError), load)
    }
    mount.setAttribute("aria-busy", "false")
  }

  load()
})()
