/* Public agent page: business card, badge, areas and live listings */
(function () {
  const { t, esc } = KR;
  const BE = window.BACKEND;
  const id = KR.qs("id");
  let data = null;

  function render() {
    const root = document.getElementById("agRoot");
    if (!data) { root.innerHTML = `<div class="empty"><div style="font-size:40px">🤝</div><h2>${t("agent_not_found")}</h2><a class="btn" href="search.html">${t("back_to_search")}</a></div>`; return; }
    const a = data.card, ok = a.verify_status === "verified";
    document.title = a.business_name + " — " + KR.L(SITE.brand);
    root.innerHTML = `
      <div class="panel" style="margin-top:0">
        <div class="agent-card">
          <div class="agent-logo">${a.logo_url ? `<img src="${esc(a.logo_url)}" alt="">` : esc(a.business_name.slice(0, 1))}</div>
          <div>
            <h1 style="margin:0 0 6px">${esc(a.business_name)}</h1>
            <div>${ok ? `<span class="badge agent ok" style="position:static">✓ ${t("verified_agent")}</span>` : `<span class="badge agent" style="position:static">${t("agent_badge")}</span>`}
              ${ok && a.rera_no ? `<span class="muted small" style="margin-left:8px">TN RERA: ${esc(a.rera_no)}</span>` : ""}</div>
            ${a.office_address ? `<p class="muted" style="margin:8px 0 0">📍 ${esc(a.office_address)}</p>` : ""}
          </div>
        </div>
        ${a.about ? `<p style="margin:16px 0 0">${esc(a.about)}</p>` : ""}
        ${(a.areas || []).length ? `<h3 style="font-size:15px;margin:16px 0 8px">${t("areas_served")}</h3><div style="display:flex;flex-wrap:wrap;gap:6px">${a.areas.map(x => `<a class="chip" href="search.html?locality=${encodeURIComponent(x)}">${KR.locName(x)}</a>`).join("")}</div>` : ""}
      </div>
      <div class="section-head" style="margin-top:26px"><h2>${t("agent_listings")} (${data.listings.length})</h2></div>
      ${data.listings.length ? `<div class="grid">${data.listings.map(KR.card).join("")}</div>` : `<div class="empty"><p class="muted">${t("no_results")}</p></div>`}`;
  }
  async function start() {
    await KR.ready;
    if (BE && BE.enabled && BE.client && id) data = await BE.fetchAgent(id);
    render();
  }
  window.onLangChange = render;
  document.addEventListener("DOMContentLoaded", start);
})();
