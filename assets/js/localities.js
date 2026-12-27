/* Locality guide — list of areas, or one area with ?area=id */
(function () {
  const { t, money, num } = KR;
  // Locality prices and ratings are placeholders: only shown when config turns them on.
  const SHOW = !!SITE.showLocalityStats;
  const star = (l, st) => SHOW ? ` <span class="stars"${st || ""}>${l.rating} ★</span>` : "";
  let zone = "all";

  function list() {
    const zones = ["all", "central", "north", "east", "south", "west"];
    const locs = LOCALITIES.filter(l => zone === "all" || l.zone === zone).sort((a, b) => b.rating - a.rating);
    return `<h1>${t("loc_title")}</h1><p class="muted">${t("loc_sub")}</p>
      <div class="quick">${zones.map(z => `<button type="button" class="chip ${z === zone ? "on" : ""}" data-zone="${z}">${t("zone_" + z)}</button>`).join("")}</div>
      <div class="loc-grid">${locs.map(l => {
        const n = KR.allListings().filter(x => x.locality === l.id).length;
        return `<a class="loc-card" href="localities.html?area=${l.id}">
          <h3>${KR.locName(l.id)}${star(l)}</h3>
          <div class="muted small">${t("zone_" + l.zone)} · ${KR.L(l.known)}</div>
          ${SHOW ? `<div class="loc-stats"><span><b>${money(l.plotPerCent * 1e5)}${t("per_cent")}</b>${t("avg_plot")}</span><span><b>₹${num(l.homePerSqft)}${t("per_sqft")}</b>${t("avg_flat")}</span></div>` : ""}
          <div class="small" style="color:var(--primary-2);font-weight:600">${n === 1 ? t("n_listing") : t("n_listings").replace("{n}", n)} →</div></a>`;
      }).join("")}</div>
      ${SHOW ? `<p class="muted small">${t("indicative")}</p>` : ""}`;
  }

  function detail(l) {
    const pt = { lat: l.lat, lng: l.lng };
    const bbox = [l.lng - 0.03, l.lat - 0.018, l.lng + 0.03, l.lat + 0.018].join(",");
    const items = KR.allListings().filter(x => x.locality === l.id);
    const itp = LANDMARKS.itparks.map(p => ({ p, d: KR.km(pt, p) })).sort((a, b) => a.d - b.d)[0];
    document.title = KR.locName(l.id) + " — " + KR.L(SITE.brand);
    return `<div class="crumbs"><a href="index.html">Home</a> › <a href="localities.html">${t("nav_localities")}</a> › ${KR.locName(l.id)}</div>
      <h1>${KR.locName(l.id)}${star(l, ' style="font-size:15px;vertical-align:middle"')}</h1>
      <p class="muted">${t("zone_" + l.zone)} · ${KR.L(l.known)}</p>
      <div class="prop-layout" style="padding-top:6px">
        <div>
          <div class="panel" style="margin-top:0"><div class="kv">
            ${SHOW ? `<div><small>${t("avg_plot")}</small><b>${money(l.plotPerCent * 1e5)}${t("per_cent")}</b></div>
            <div><small>${t("avg_flat")}</small><b>₹${num(l.homePerSqft)}${t("per_sqft")}</b></div>` : ""}
            <div><small>✈️ ${t("airport")}</small><b>~${KR.km(pt, LANDMARKS.airport)} ${t("km")}</b></div>
            <div><small>🚆 ${t("railway")}</small><b>~${KR.km(pt, LANDMARKS.railway)} ${t("km")}</b></div>
            <div><small>💻 ${t("itpark")}</small><b>~${itp.d} ${t("km")}</b></div>
          </div><p class="muted small" style="margin:10px 0 0">${t("dist_approx")}</p></div>
          <div class="panel"><h2>${t("connectivity")}</h2><p style="margin:0">${KR.L(l.conn)}</p></div>
        </div>
        <div><iframe class="map" style="height:260px" loading="lazy" title="map" src="https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${l.lat},${l.lng}"></iframe>
          <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
            <a class="btn" href="search.html?purpose=buy&locality=${l.id}">${t("buy")}</a>
            <a class="btn ghost" href="search.html?purpose=rent&locality=${l.id}">${t("rent")}</a>
            <a class="btn ghost" href="search.html?purpose=buy&type=plot&locality=${l.id}">${t("t_plot")}</a></div></div>
      </div>
      <div class="section-head"><h2>${t("listings_here")}</h2></div>
      ${items.length ? `<div class="grid">${items.map(KR.card).join("")}</div>` : `<div class="empty"><p class="muted">${t("no_results")}</p></div>`}`;
  }

  function render() {
    const root = document.getElementById("locRoot");
    const l = KR.loc(KR.qs("area"));
    root.innerHTML = l ? detail(l) : list();
    root.querySelectorAll("[data-zone]").forEach(b => b.onclick = () => { zone = b.dataset.zone; render(); });
  }
  window.onLangChange = render;
  document.addEventListener("DOMContentLoaded", () => KR.ready.then(render));
})();
