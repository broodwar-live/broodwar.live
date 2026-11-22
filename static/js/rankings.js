// Rankings page: current Elo of active players from /api/rankings.
// Ranked players link to their page on this site when the embedded map knows
// their Liquipedia page; otherwise the name is plain text.
;(function () {
  "use strict"
  const mount = document.getElementById("rankings-app")
  if (!mount || !window.BwApi) return
  const api = mount.dataset.api
  const d = mount.dataset
  const esc = BwApi.esc
  const RACE_CLASS = {terran: "text-race-terran", protoss: "text-race-protoss", zerg: "text-race-zerg"}
  const RACE_LETTER = {terran: "T", protoss: "P", zerg: "Z", random: "R"}

  // Scene from ?scene=, default Korea. Marks the active link in the switch.
  const SCENES = ["korea", "international"]
  const requested = new URLSearchParams(window.location.search).get("scene")
  const scene = SCENES.indexOf(requested) === -1 ? "korea" : requested
  Array.prototype.forEach.call(document.querySelectorAll("#rankings-scenes [data-scene]"), function (a) {
    const active = a.dataset.scene === scene
    a.classList.toggle("btn-primary", active)
    if (active) a.setAttribute("aria-current", "true")
  })

  function norm(title) {
    let t = title || ""
    try { t = decodeURIComponent(t) } catch (e) { /* keep as written */ }
    return t.replace(/_/g, " ").trim().toLowerCase()
  }

  const paths = {}
  try {
    const raw = JSON.parse(document.getElementById("rankings-players").textContent)
    Object.keys(raw).forEach(k => { paths[norm(k)] = raw[k] })
  } catch (e) { /* no links, names only */ }

  function dateLabel(iso) {
    if (!iso) return ""
    const date = new Date(iso)
    if (isNaN(date)) return ""
    return date.toLocaleDateString(d.lang === "ko" ? "ko-KR" : "en-GB", {year: "numeric", month: "short", day: "numeric"})
  }

  function row(r) {
    const p = r.player || {}
    const path = paths[norm(p.liquipedia_page)]
    const name = path && path.charAt(0) === "/"
      ? `<a href="${esc(path)}" class="hover:text-primary hover:underline">${esc(p.name)}</a>`
      : esc(p.name)
    return `
      <tr>
        <td class="font-stats text-base-content/70">${esc(r.rank)}</td>
        <th scope="row" class="font-semibold">${name}</th>
        <td class="font-semibold ${RACE_CLASS[p.race] || ""}">${esc(RACE_LETTER[p.race] || "")}</td>
        <td class="text-right font-stats font-semibold">${esc(Math.round(r.rating))}</td>
        <td class="text-right font-stats text-base-content/70 hidden sm:table-cell">${esc(r.n)}</td>
        <td class="text-right text-base-content/70 hidden md:table-cell whitespace-nowrap">${esc(dateLabel(r.last_played_at))}</td>
      </tr>`
  }

  function notes(meta) {
    const c = (meta && meta.criteria) || {}
    const criteria = esc(d.tCriteria || "").replace("{min}", esc(c.min_games)).replace("{days}", esc(c.active_days))
    const src = meta && meta.source
    let source = ""
    if (src) {
      const url = BwApi.safeUrl(src.url)
      const name = url
        ? `<a href="${esc(url)}" target="_blank" rel="noopener nofollow" class="text-primary hover:underline">${esc(src.name)}</a>`
        : esc(src.name)
      source = esc(d.tSource || "").replace("{name}", name).replace("{license}", esc(src.license))
    }
    return `<p class="text-xs text-base-content/70 mb-4">${criteria} ${esc(d.tMethod || "")} ${source}</p>`
  }

  async function load() {
    mount.setAttribute("aria-busy", "true")
    try {
      const json = await BwApi.fetchJson(`${api}/api/rankings?per_page=200&scene=${scene}`)
      const rows = json.data || []
      if (rows.length === 0) {
        mount.innerHTML = notes(json.meta) + `<p class="text-sm text-base-content/60">${esc(d.tEmpty)}</p>`
      } else {
        mount.innerHTML = notes(json.meta) + `
          <div class="overflow-x-auto rounded-box border border-primary/10">
            <table class="table table-sm w-full">
              <thead>
                <tr class="text-xs text-base-content/70">
                  <th scope="col">${esc(d.tRank)}</th>
                  <th scope="col">${esc(d.tPlayer)}</th>
                  <th scope="col">${esc(d.tRace)}</th>
                  <th scope="col" class="text-right">${esc(d.tRating)}</th>
                  <th scope="col" class="text-right hidden sm:table-cell">${esc(d.tGames)}</th>
                  <th scope="col" class="text-right hidden md:table-cell">${esc(d.tLast)}</th>
                </tr>
              </thead>
              <tbody>${rows.map(row).join("")}</tbody>
            </table>
          </div>`
      }
    } catch (e) {
      mount.innerHTML = `
        <p class="text-sm text-base-content/60">${esc(d.tError)}</p>
        <button type="button" class="btn btn-xs btn-ghost mt-2" data-retry>${esc(d.tRetry)}</button>`
      mount.querySelector("[data-retry]").addEventListener("click", load)
    }
    mount.setAttribute("aria-busy", "false")
  }

  load()
})()
