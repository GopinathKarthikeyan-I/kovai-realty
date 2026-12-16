/* Post property — 5-step form. Phase 1 saves to this browser only. */
(function () {
  const { t } = KR;
  const form = document.getElementById("postForm");
  const AMEN = ["gated", "parking", "power", "lift", "park", "security", "club", "vastu", "compound", "ebline"];
  let step = 1, photos = [];

  if (KR.qs("as") === "builder") form.querySelector('input[name=postedBy][value=builder]').checked = true;

  function fillDynamic() {
    const sel = document.getElementById("locSel"), cur = sel.value;
    sel.innerHTML = `<option value="">${t("select_locality")}</option>` + LOCALITIES.map(l => `<option value="${l.id}">${KR.locName(l.id)}</option>`).join("");
    sel.value = cur;
    const amen = document.getElementById("amenChips");
    const checked = [...amen.querySelectorAll("input:checked")].map(i => i.value);
    amen.innerHTML = AMEN.map(a => `<label class="chip"><input type="checkbox" name="amenities" value="${a}" hidden ${checked.includes(a) ? "checked" : ""}>${t("a_" + a)}</label>`).join("");
    syncChips(); applyRules(); renderMine();
  }

  function syncChips() { form.querySelectorAll("label.chip").forEach(c => c.classList.toggle("on", c.querySelector("input").checked)); }
  form.addEventListener("change", (e) => { syncChips(); applyRules(); if (e.target.name === "plotCents" || e.target.name === "price") hints(); });
  form.addEventListener("input", (e) => { if (e.target.name === "plotCents" || e.target.name === "price") hints(); });

  const val = (n) => { const el = form.elements[n]; return el ? el.value : ""; };
  const vals = (n) => [...form.querySelectorAll(`input[name=${n}]:checked`)].map(i => i.value);

  function applyRules() {
    const type = val("type"), purpose = val("purpose");
    const land = ["plot", "farm", "house", "villa"].includes(type);
    const show = {
      home: ["house", "villa", "apartment"].includes(type),
      built: type !== "plot" && type !== "farm",
      land, landonly: type === "plot" || type === "farm",
      sell: purpose === "buy"
    };
    form.querySelectorAll("[data-show]").forEach(r => r.style.display = show[r.dataset.show] ? "" : "none");
    document.getElementById("priceLbl").textContent = purpose === "rent" ? t("monthly_rent") : t("expected_price");
  }
  function hints() {
    const c = Number(val("plotCents"));
    document.getElementById("centHint").textContent = c ? "= " + KR.num(Math.round(c * KR.CENT)) + " " + t("sqft") : "";
    const p = Number(val("price"));
    let h = p ? KR.money(p, val("purpose")) : "";
    if (p && c && (val("type") === "plot" || val("type") === "farm") && val("purpose") === "buy") h += " · " + KR.money(p / c) + t("per_cent");
    document.getElementById("priceHint").textContent = h;
  }

  function validStep(n) {
    const box = form.querySelector(`.step[data-step="${n}"]`);
    const type = val("type");
    for (const el of box.querySelectorAll("[required],[data-req]")) {
      if (el.closest("[data-show]") && el.closest("[data-show]").style.display === "none") continue;
      if (el.dataset.req === "built" && (type === "plot" || type === "farm")) continue;
      if (el.dataset.req === "land" && !["plot", "farm", "house", "villa"].includes(type)) continue;
      if (!el.value) { el.focus(); return false; }
    }
    return true;
  }

  function build() {
    const type = val("type");
    const l = {
      id: "MY" + Date.now().toString(36).toUpperCase(),
      purpose: val("purpose"), type, postedBy: val("postedBy"), locality: val("locality"),
      address: val("address").trim(), project: val("project").trim(), price: Number(val("price")),
      facing: val("facing"), roadFt: Number(val("roadFt")) || 0, approval: vals("approval"), water: vals("water"),
      amenities: vals("amenities"), notes: val("notes").trim(), days: 0, verified: false, photos
    };
    if (["house", "villa", "apartment"].includes(type)) { l.bhk = Number(val("bhk")); l.baths = Number(val("baths")); }
    if (type !== "plot" && type !== "farm") { l.areaSqft = Number(val("areaSqft")); l.furnishing = val("furnishing"); }
    if (["plot", "farm", "house", "villa"].includes(type)) l.plotCents = Number(val("plotCents"));
    if (type === "plot" || type === "farm") l.soil = val("soil");
    l.status = l.purpose === "buy" ? val("status") : "ready";
    const loc = KR.loc(l.locality); if (loc) { l.lat = loc.lat; l.lng = loc.lng; }
    return l;
  }

  function go(n) {
    step = n;
    form.querySelectorAll(".step").forEach(s => s.classList.toggle("on", Number(s.dataset.step) === n));
    document.querySelectorAll("#steps div").forEach((d, i) => { d.classList.toggle("on", i + 1 === n); d.classList.toggle("done", i + 1 < n); });
    document.getElementById("backBtn").style.visibility = n === 1 ? "hidden" : "visible";
    document.getElementById("nextBtn").style.display = n === 5 ? "none" : "";
    document.getElementById("submitBtn").style.display = n === 5 ? "" : "none";
    document.getElementById("err").style.display = "none";
    if (n === 5) document.getElementById("preview").innerHTML = KR.card(Object.assign(build(), { mine: true }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.getElementById("nextBtn").onclick = () => {
    if (!validStep(step)) { document.getElementById("err").style.display = "block"; return; }
    go(step + 1);
  };
  document.getElementById("backBtn").onclick = () => go(Math.max(1, step - 1));

  // Photos: shrink to ~640px JPEG so they fit in browser storage
  document.getElementById("photoIn").addEventListener("change", async (e) => {
    const files = [...e.target.files].slice(0, 8 - photos.length);
    for (const f of files) {
      try { photos.push(await shrink(f)); } catch (err) { /* skip unreadable file */ }
    }
    document.getElementById("photoPrev").innerHTML = photos.map(p => `<img src="${p}" alt="">`).join("");
    e.target.value = "";
  });
  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, 640 / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res(c.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = rej; img.src = url;
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const l = build();
    const mine = KR.myListings(); mine.unshift(l);
    KR.saveMyListings(mine);
    if (!KR.myListings().some(x => x.id === l.id)) { // storage full: keep the listing without photos
      l.photos = []; mine[0] = l; KR.saveMyListings(mine);
    }
    form.style.display = "none"; document.getElementById("steps").style.display = "none";
    document.getElementById("done").style.display = "block";
    document.getElementById("viewMine").href = "property.html?id=" + l.id;
    renderMine();
  });
  document.getElementById("again").onclick = () => {
    form.reset(); photos = []; document.getElementById("photoPrev").innerHTML = "";
    form.style.display = ""; document.getElementById("steps").style.display = "";
    document.getElementById("done").style.display = "none";
    syncChips(); applyRules(); hints(); go(1);
  };

  function renderMine() {
    const mine = KR.myListings(), el = document.getElementById("mineRows");
    el.innerHTML = mine.length ? mine.map(l => `<div class="row">
        <div style="width:90px;height:56px;border-radius:8px;overflow:hidden;flex:none">${l.photos && l.photos[0] ? `<img src="${l.photos[0]}" style="width:100%;height:100%;object-fit:cover">` : KR.art(l.type, l.id)}</div>
        <div style="flex:1"><a href="property.html?id=${l.id}"><b>${KR.title(l)}</b></a><div class="muted small">${KR.money(l.price, l.purpose)}${l.purpose === "rent" ? t("per_month") : ""} · ${l.id}</div></div>
        <button type="button" class="btn sm ghost" data-del="${l.id}">${t("delete")}</button></div>`).join("")
      : `<p class="muted">${t("none_yet")}</p>`;
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { KR.saveMyListings(KR.myListings().filter(x => x.id !== b.dataset.del)); renderMine(); });
  }

  window.onLangChange = () => { fillDynamic(); hints(); if (step === 5) go(5); };
  document.addEventListener("DOMContentLoaded", () => { fillDynamic(); go(1); });
})();
