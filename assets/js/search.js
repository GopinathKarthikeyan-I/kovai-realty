/* Search results page — filters, sorting, grid / list view */
(function () {
  const { t, qs } = KR;
  const list = (k) => (qs(k) ? qs(k).split(",").filter(Boolean) : []);
  const S = {
    purpose: qs("purpose") || "buy",
    q: qs("q") || "",
    types: list("type"), locs: list("locality"), status: list("status"), postedBy: list("postedBy"),
    bhk: list("bhk"), approval: list("approval"), water: list("water"), facing: list("facing"), amen: list("amen"), furn: list("furn"),
    road: Number(qs("road") || 0), verified: qs("verified") === "1",
    min: qs("min") || "", max: qs("max") || "", cmin: qs("cmin") || "", cmax: qs("cmax") || "",
    sort: qs("sort") || "rel", view: KR.store.get("kr_view", "grid")
  };

  const BUY_STEPS = [1000000, 2000000, 3000000, 4000000, 5000000, 6000000, 8000000, 10000000, 15000000, 20000000, 30000000, 50000000];
  const RENT_STEPS = [5000, 8000, 10000, 15000, 20000, 30000, 40000, 60000, 100000];
  const TYPES = ["plot", "house", "villa", "apartment", "commercial", "farm", "pg"];
  const AMEN = ["gated", "parking", "power", "lift", "park", "security", "club", "vastu", "compound", "ebline"];
  const FACINGS = ["N", "E", "S", "W", "NE", "NW", "SE", "SW"];

  function chips(key, values, labelFn) {
    return `<div class="chips">${values.map(v => `<button type="button" class="chip ${S[key].includes(v) ? "on" : ""}" data-k="${key}" data-v="${v}">${labelFn(v)}</button>`).join("")}</div>`;
  }
  function opts(steps, sel, first) {
    return `<option value="">${first}</option>` + steps.map(v => `<option value="${v}" ${String(v) === String(sel) ? "selected" : ""}>${KR.money(v, S.purpose)}</option>`).join("");
  }

  function renderFilters() {
    const steps = S.purpose === "rent" ? RENT_STEPS : BUY_STEPS;
    const el = document.getElementById("filters");
    el.innerHTML = `
      <div class="f-head"><h3>${t("filters")}</h3><button class="link" type="button" id="clearAll" style="color:var(--primary-2);font-weight:600">${t("clear_all")}</button></div>
      <div class="fgroup"><h4>${t("purpose")}</h4><div class="chips">
        <button type="button" class="chip ${S.purpose === "buy" ? "on" : ""}" data-purpose="buy">${t("buy")}</button>
        <button type="button" class="chip ${S.purpose === "rent" ? "on" : ""}" data-purpose="rent">${t("rent")}</button></div></div>
      <div class="fgroup"><label class="switch"><span>✓ ${t("verified_only")}</span><input type="checkbox" id="fVerified" ${S.verified ? "checked" : ""}></label></div>
      <div class="fgroup"><h4>${t("budget")}${S.purpose === "rent" ? " " + t("per_month") : ""}</h4><div class="range">
        <select id="fMin">${opts(steps, S.min, t("min"))}</select><select id="fMax">${opts(steps, S.max, t("max"))}</select></div></div>
      <div class="fgroup"><h4>${t("type_of_property")}</h4>${chips("types", TYPES, v => t("t_" + v))}</div>
      <div class="fgroup"><h4>${t("bedrooms")}</h4>${chips("bhk", ["1", "2", "3", "4", "5"], v => v + (v === "5" ? "+" : "") + " " + t("bhk"))}</div>
      ${S.purpose === "buy" ? `<div class="fgroup"><h4>${t("possession")}</h4>${chips("status", ["new", "under", "ready"], v => t("st_" + v))}</div>` : ""}
      <div class="fgroup"><h4>${t("posted_by")}</h4>${chips("postedBy", ["owner", "builder", "dealer"], v => t("pb_" + v))}</div>
      <div class="fgroup"><h4>${t("approval")}</h4>${chips("approval", ["DTCP", "RERA"], v => v)}</div>
      <div class="fgroup"><h4>${t("water_source")}</h4>${chips("water", ["siruvani", "borewell", "corporation"], v => t("w_" + v))}</div>
      <div class="fgroup"><h4>${t("plot_cents")}</h4><div class="range">
        <input type="number" min="0" step="0.5" id="fCmin" placeholder="${t("min")}" value="${S.cmin}"><input type="number" min="0" step="0.5" id="fCmax" placeholder="${t("max")}" value="${S.cmax}"></div></div>
      <div class="fgroup"><h4>${t("localities")}</h4>${chips("locs", LOCALITIES.map(l => l.id), v => KR.locName(v))}</div>
      <div class="fgroup"><h4>${t("facing")}</h4>${chips("facing", FACINGS, v => v)}</div>
      <div class="fgroup"><h4>${t("road_width")}</h4><div class="chips">${[20, 30, 40].map(r => `<button type="button" class="chip ${S.road === r ? "on" : ""}" data-road="${r}">${t("road_" + r)}</button>`).join("")}</div></div>
      <div class="fgroup"><h4>${t("amenities")}</h4>${chips("amen", AMEN, v => t("a_" + v))}</div>
      <div class="fgroup"><h4>${t("furnishing")}</h4>${chips("furn", ["unfurnished", "semi", "full"], v => t("f_" + (v === "unfurnished" ? "unfurnished" : v)))}</div>
      <div class="apply-mobile" style="display:none"><button class="btn block" type="button" id="applyMobile">${t("apply")}</button></div>`;

    el.querySelectorAll(".chip[data-k]").forEach(b => b.onclick = () => {
      const arr = S[b.dataset.k], v = b.dataset.v, i = arr.indexOf(v);
      if (i >= 0) arr.splice(i, 1); else arr.push(v);
      update();
    });
    el.querySelectorAll("[data-purpose]").forEach(b => b.onclick = () => { S.purpose = b.dataset.purpose; S.min = S.max = ""; S.status = []; update(); });
    el.querySelectorAll("[data-road]").forEach(b => b.onclick = () => { const r = Number(b.dataset.road); S.road = S.road === r ? 0 : r; update(); });
    el.querySelector("#fVerified").onchange = (e) => { S.verified = e.target.checked; update(); };
    el.querySelector("#fMin").onchange = (e) => { S.min = e.target.value; update(); };
    el.querySelector("#fMax").onchange = (e) => { S.max = e.target.value; update(); };
    el.querySelector("#fCmin").onchange = (e) => { S.cmin = e.target.value; update(); };
    el.querySelector("#fCmax").onchange = (e) => { S.cmax = e.target.value; update(); };
    el.querySelector("#clearAll").onclick = () => {
      Object.assign(S, { q: "", types: [], locs: [], status: [], postedBy: [], bhk: [], approval: [], water: [], facing: [], amen: [], furn: [], road: 0, verified: false, min: "", max: "", cmin: "", cmax: "" });
      document.getElementById("sQ").value = ""; update();
    };
    el.querySelector("#applyMobile").onclick = () => el.classList.remove("open");
  }

  function renderQuick() {
    const Q = [
      ["postedBy", "owner", t("owner_only")], ["verified", true, "✓ " + t("verified")], ["status", "ready", t("st_ready")],
      ["approval", "DTCP", "DTCP"], ["approval", "RERA", "RERA"], ["water", "siruvani", t("w_siruvani")], ["types", "plot", t("t_plot")]
    ];
    const el = document.getElementById("quick");
    el.innerHTML = Q.filter(([k]) => !(k === "status" && S.purpose === "rent")).map(([k, v, lbl]) => {
      const on = k === "verified" ? S.verified : S[k].includes(v);
      return `<button type="button" class="chip ${on ? "on" : ""}" data-qk="${k}" data-qv="${v}">${lbl}</button>`;
    }).join("");
    el.querySelectorAll("[data-qk]").forEach(b => b.onclick = () => {
      const k = b.dataset.qk, v = b.dataset.qv;
      if (k === "verified") S.verified = !S.verified;
      else { const i = S[k].indexOf(v); if (i >= 0) S[k].splice(i, 1); else S[k].push(v); }
      update();
    });
  }

  function filtered() {
    const q = S.q.trim().toLowerCase();
    return KR.allListings().filter(l => {
      if (l.purpose !== S.purpose) return false;
      if (S.verified && !l.verified) return false;
      if (S.types.length && !S.types.includes(l.type)) return false;
      if (S.locs.length && !S.locs.includes(l.locality)) return false;
      if (S.status.length && !S.status.includes(l.status)) return false;
      if (S.postedBy.length && !S.postedBy.includes(l.postedBy)) return false;
      if (S.bhk.length && !S.bhk.some(b => b === "5" ? (l.bhk || 0) >= 5 : String(l.bhk) === b)) return false;
      if (S.approval.length && !S.approval.every(a => (l.approval || []).includes(a))) return false;
      if (S.water.length && !S.water.some(w => (l.water || []).includes(w))) return false;
      if (S.facing.length && !S.facing.includes(l.facing)) return false;
      if (S.amen.length && !S.amen.every(a => (l.amenities || []).includes(a))) return false;
      if (S.furn.length && !S.furn.includes(l.furnishing)) return false;
      if (S.road && (l.roadFt || 0) < S.road) return false;
      if (S.min && l.price < Number(S.min)) return false;
      if (S.max && l.price > Number(S.max)) return false;
      if (S.cmin && (l.plotCents || 0) < Number(S.cmin)) return false;
      if (S.cmax && (!l.plotCents || l.plotCents > Number(S.cmax))) return false;
      if (q) {
        const loc = KR.loc(l.locality) || {};
        const hay = [l.project, loc.en, loc.ta, t("t_" + l.type), l.notes, l.address, l.id].join(" ").toLowerCase();
        if (!q.split(/\s+/).every(w => hay.includes(w))) return false;
      }
      return true;
    });
  }
  const rateVal = (l) => l.plotCents && (l.type === "plot" || l.type === "farm") ? l.price / l.plotCents / 435.6 : (l.areaSqft ? l.price / l.areaSqft : Infinity);
  function sorted(arr) {
    const a = arr.slice();
    if (S.sort === "new") a.sort((x, y) => (x.days || 0) - (y.days || 0));
    else if (S.sort === "low") a.sort((x, y) => x.price - y.price);
    else if (S.sort === "high") a.sort((x, y) => y.price - x.price);
    else if (S.sort === "rate") a.sort((x, y) => rateVal(x) - rateVal(y));
    else {   // relevance: your own posts, then owners first, then featured / verified, then newest
      const score = (l) => (l.sample ? -16 : 0) + (l.mine ? 8 : 0) + (l.postedBy === "owner" ? 4 : 0) + (l.featured ? 2 : 0) + (l.verified ? 1 : 0);
      a.sort((x, y) => score(y) - score(x) || (x.days || 0) - (y.days || 0));
    }
    return a;
  }

  function syncUrl() {
    const p = new URLSearchParams();
    p.set("purpose", S.purpose);
    if (S.q) p.set("q", S.q);
    [["type", "types"], ["locality", "locs"], ["status", "status"], ["postedBy", "postedBy"], ["bhk", "bhk"], ["approval", "approval"], ["water", "water"], ["facing", "facing"], ["amen", "amen"], ["furn", "furn"]]
      .forEach(([k, s]) => { if (S[s].length) p.set(k, S[s].join(",")); });
    ["min", "max", "cmin", "cmax"].forEach(k => { if (S[k]) p.set(k, S[k]); });
    if (S.road) p.set("road", S.road);
    if (S.verified) p.set("verified", "1");
    if (S.sort !== "rel") p.set("sort", S.sort);
    try { history.replaceState(null, "", "search.html?" + p.toString()); } catch (e) {}
  }

  function renderResults() {
    const res = sorted(filtered());
    const where = S.locs.length === 1 ? KR.locName(S.locs[0]) : (KR.lang === "ta" ? "கோயம்புத்தூர்" : "Coimbatore");
    const whereTa = S.locs.length === 1 ? KR.locName(S.locs[0]) + " பகுதியில் " : "கோயம்புத்தூரில் ";
    const what = S.types.length === 1 ? t("t_" + S.types[0]) : (KR.lang === "ta" ? "சொத்துகள்" : "Properties");
    const forWhat = S.purpose === "rent" ? (KR.lang === "ta" ? " (வாடகை)" : " for rent") : (KR.lang === "ta" ? " (விற்பனை)" : " for sale");
    document.getElementById("resTitle").innerHTML = `${res.length} ${t("results_for")} | ${KR.lang === "ta" ? whereTa + what + forWhat : what + forWhat + " in " + where}`;
    document.getElementById("crumb").textContent = KR.lang === "ta" ? whereTa + what : what + " in " + where;
    document.title = what + forWhat + " in " + where + " — " + KR.L(SITE.brand);
    document.getElementById("results").innerHTML = res.length ? res.map(KR.card).join("")
      : `<div class="empty" style="grid-column:1/-1"><div style="font-size:40px">🔎</div><h3>${t("no_results")}</h3><p class="muted">${t("no_results_sub")}</p></div>`;
    document.getElementById("resWrap").classList.toggle("list-view", S.view === "list");
    document.getElementById("vGrid").classList.toggle("on", S.view === "grid");
    document.getElementById("vList").classList.toggle("on", S.view === "list");
    document.getElementById("sort").value = S.sort;
  }

  function update() { renderFilters(); renderQuick(); renderResults(); syncUrl(); }

  document.getElementById("sQ").value = S.q;
  document.getElementById("topSearch").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = document.getElementById("sQ").value.trim();
    const hit = LOCALITIES.find(l => v && (l.en.toLowerCase() === v.toLowerCase() || l.ta === v));
    if (hit) { S.locs = [hit.id]; S.q = ""; document.getElementById("sQ").value = ""; } else S.q = v;
    update();
  });
  document.getElementById("sort").onchange = (e) => { S.sort = e.target.value; update(); };
  document.getElementById("vGrid").onclick = () => { S.view = "grid"; KR.store.set("kr_view", "grid"); renderResults(); };
  document.getElementById("vList").onclick = () => { S.view = "list"; KR.store.set("kr_view", "list"); renderResults(); };
  document.getElementById("openFilters").onclick = () => document.getElementById("filters").classList.add("open");

  window.onLangChange = update;
  document.addEventListener("DOMContentLoaded", () => KR.ready.then(update));
})();
