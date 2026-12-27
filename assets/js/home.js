/* Home page */
(function () {
  const { t, money } = KR;
  let tab = "buy";

  const TYPES = {
    buy: ["", "house", "villa", "apartment", "plot"],
    rent: ["", "house", "villa", "apartment", "pg", "commercial"],
    plots: ["plot", "farm"],
    new: ["", "apartment", "villa", "plot"],
    commercial: ["commercial"],
    pg: ["pg"]
  };
  const BUY_BUDGETS = [["", "any_budget"], ["0-3000000", "b_under30"], ["3000000-6000000", "b_30_60"], ["6000000-10000000", "b_60_1cr"], ["10000000-20000000", "b_1_2cr"], ["20000000-", "b_above2"]];
  const RENT_BUDGETS = [["", null], ["0-10000"], ["10000-20000"], ["20000-40000"], ["40000-"]];

  function fillSelects() {
    const typeSel = document.getElementById("hType");
    typeSel.innerHTML = TYPES[tab].map(v => `<option value="${v}">${v ? t("t_" + v) : t("all_residential")}</option>`).join("");
    const bSel = document.getElementById("hBudget");
    const rentish = tab === "rent" || tab === "pg";
    bSel.innerHTML = rentish
      ? RENT_BUDGETS.map(([v]) => {
          if (!v) return `<option value="">${t("any_budget")}</option>`;
          const [a, b] = v.split("-");
          const lbl = b ? "₹" + Number(a).toLocaleString("en-IN") + " – " + Number(b).toLocaleString("en-IN") : "₹" + Number(a).toLocaleString("en-IN") + " +";
          return `<option value="${v}">${lbl}${t("per_month")}</option>`;
        }).join("")
      : BUY_BUDGETS.map(([v, k]) => `<option value="${v}">${t(k)}</option>`).join("");
  }

  document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => {
    if (b.dataset.tab === "post") { location.href = "post.html"; return; }
    tab = b.dataset.tab;
    document.querySelectorAll(".tab").forEach(x => x.classList.toggle("on", x === b));
    fillSelects();
  }));

  function buildUrl(extra) {
    const p = new URLSearchParams();
    p.set("purpose", tab === "rent" || tab === "pg" ? "rent" : "buy");
    const type = document.getElementById("hType").value;
    if (type) p.set("type", type);
    if (tab === "new") p.set("status", "new");
    const b = document.getElementById("hBudget").value;
    if (b) { const [mn, mx] = b.split("-"); if (mn && mn !== "0") p.set("min", mn); if (mx) p.set("max", mx); }
    Object.entries(extra || {}).forEach(([k, v]) => p.set(k, v));
    return "search.html?" + p.toString();
  }

  // Free-text search: if text matches a locality, search that locality; otherwise free text
  const q = document.getElementById("hQ"), sug = document.getElementById("hSuggest");
  function matches(text) {
    const s = text.trim().toLowerCase(); if (!s) return [];
    const locs = LOCALITIES.filter(l => l.en.toLowerCase().includes(s) || l.ta.includes(text.trim()))
      .map(l => ({ kind: "loc", id: l.id, label: KR.locName(l.id) }));
    const projects = [...new Set(LISTINGS.filter(l => l.project && l.project.toLowerCase().includes(s)).map(l => l.project))]
      .map(p => ({ kind: "q", id: p, label: p }));
    return locs.concat(projects).slice(0, 8);
  }
  q.addEventListener("input", () => {
    const m = matches(q.value);
    sug.innerHTML = m.map(x => `<a href="${buildUrl(x.kind === "loc" ? { locality: x.id } : { q: x.id })}"><span>${KR.esc(x.label)}</span><small class="muted">${x.kind === "loc" ? t("locality") : t("project")}</small></a>`).join("");
    sug.classList.toggle("show", m.length > 0);
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".q")) sug.classList.remove("show"); });

  document.getElementById("heroSearch").addEventListener("submit", (e) => {
    e.preventDefault();
    const m = matches(q.value);
    const exact = m.find(x => x.kind === "loc");
    location.href = buildUrl(exact ? { locality: exact.id } : (q.value.trim() ? { q: q.value.trim() } : {}));
  });

  document.getElementById("nearMe").addEventListener("click", () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const near = LOCALITIES.slice().sort((a, b) => KR.km(me, a) - KR.km(me, b))[0];
      location.href = buildUrl({ locality: near.id });
    }, () => KR.toast(t("search_ph")));
  });

  function render() {
    fillSelects();
    document.getElementById("heroStrip").textContent = t("hero_strip").replace("{n}", LOCALITIES.length);
    const all = KR.allListings();
    const feat = all.filter(l => l.featured).concat(all.filter(l => !l.featured)).slice(0, 8);
    document.getElementById("featured").innerHTML = feat.map(KR.card).join("");
    const pop = LOCALITIES.slice().sort((a, b) => b.rating - a.rating).slice(0, 10);
    document.getElementById("popLocs").innerHTML = pop.map(l => {
      const n = all.filter(x => x.locality === l.id).length;
      return `<a class="loc-chip" href="localities.html?area=${l.id}">
        <span class="loc-top"><b>${KR.locName(l.id)}</b></span>
        <span class="muted small loc-known">${KR.L(l.known)}</span>
        <span class="small loc-n">${n === 1 ? t("n_listing") : t("n_listings").replace("{n}", n)} →</span></a>`;
    }).join("");
  }
  window.onLangChange = render;
  document.addEventListener("DOMContentLoaded", () => KR.ready.then(render));
})();
