/* Post property — 5-step form. Phase 1 saves to this browser only. */
(function () {
  const { t } = KR;
  const form = document.getElementById("postForm");
  const AMEN = ["gated", "parking", "power", "lift", "park", "security", "club", "vastu", "compound", "ebline"];
  let step = 1;
  const BE = window.BACKEND && window.BACKEND.enabled ? window.BACKEND : null;
  const photoSets = new Map(); // file input -> array of resized data URLs
  const photosOf = (frm) => photoSets.get(frm.querySelector(".photoIn")) || [];
  const cleanWa = (v) => { let d = String(v || "").replace(/\D/g, ""); if (d.length === 12 && d.startsWith("91")) d = d.slice(2); if (d.length === 11 && d.startsWith("0")) d = d.slice(1); return /^[6-9]\d{9}$/.test(d) ? d : ""; };

  if (KR.qs("as") === "builder") form.querySelector('input[name=postedBy][value=builder]').checked = true;

  function fillDynamic() {
    document.querySelectorAll(".locSelect").forEach(sel => {
      const cur = sel.value;
      sel.innerHTML = `<option value="">${t("select_locality")}</option>` + LOCALITIES.slice().sort((a, b) => a.en.localeCompare(b.en)).map(l => `<option value="${l.id}">${KR.locName(l.id)}</option>`).join("");
      sel.value = cur;
    });
    const qt = document.getElementById("qType"), qcur = qt.value || "house";
    qt.innerHTML = QTYPES.map(v => `<option value="${v}">${t("t_" + v)}</option>`).join(""); qt.value = qcur;
    document.querySelectorAll(".tpl-pick").forEach(el => {
      const cur = (el.querySelector("input:checked") || {}).value || "classic";
      POSTER.picker(el, cur);
    });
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
      if (el.name === "wa" && !cleanWa(el.value)) { el.focus(); return false; }
    }
    return true;
  }

  function build() {
    const type = val("type");
    const l = {
      id: "MY" + Date.now().toString(36).toUpperCase(),
      purpose: val("purpose"), type, postedBy: BE ? (BE.isAgent() ? "dealer" : "owner") : val("postedBy"), locality: val("locality"),
      address: val("address").trim(), project: val("project").trim(), price: Number(val("price")),
      facing: val("facing"), roadFt: Number(val("roadFt")) || 0, approval: vals("approval"), water: vals("water"),
      amenities: vals("amenities"), notes: val("notes").trim(), days: 0, verified: false, photos: photosOf(form),
      ownerWa: cleanWa(val("wa")), template: (form.querySelector("input[name=tpl]:checked") || {}).value || "classic",
      ownerAuthorised: !!(form.elements.auth && form.elements.auth.checked)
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
  document.querySelectorAll(".photoIn").forEach(inp => {
    photoSets.set(inp, []);
    inp.addEventListener("change", async (e) => {
      const arr = photoSets.get(inp), max = Number(inp.dataset.max) || 8;
      for (const f of [...e.target.files].slice(0, max - arr.length)) {
        try { arr.push(await shrink(f)); } catch (err) { /* skip unreadable file */ }
      }
      inp.parentElement.querySelector(".photo-prev").innerHTML = arr.map(p => `<img src="${p}" alt="">`).join("");
      e.target.value = "";
    });
  });
  function shrink(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, (BE ? 1280 : 640) / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res(c.toDataURL("image/jpeg", BE ? 0.78 : 0.7));
      };
      img.onerror = rej; img.src = url;
    });
  }

  function showDone(l, submitted) {
    form.style.display = "none"; document.getElementById("steps").style.display = "none";
    document.getElementById("quickForm").style.display = "none"; document.getElementById("modeToggle").style.display = "none";
    document.getElementById("detailed").style.display = "none";
    document.getElementById("done").style.display = "block";
    document.getElementById("doneTitle").textContent = t(submitted ? "submitted_ok" : "posted_ok");
    document.getElementById("doneSub").textContent = t(submitted ? "submitted_sub" : "posted_ok_sub");
    document.getElementById("goDash").style.display = submitted ? "" : "none";
    document.getElementById("viewMine").href = "property.html?id=" + l.id + "#poster";
    renderMine(); limitNote(); window.scrollTo({ top: 0, behavior: "smooth" });
  }
  let busy = false;
  async function save(l) {
    if (BE) {
      if (busy) return;
      if (!BE.premiumTemplates() && POSTER.TEMPLATES.find(x => x.id === l.template && x.premium)) { KR.toast(t("err_premium_tpl")); return; }
      if (BE.isAgent() && !l.ownerAuthorised) { KR.toast(t("auth_required")); return; }
      busy = true; KR.toast(l.photos.length ? t("uploading") : t("working"));
      try { showDone(await BE.createListing(l), true); }
      catch (err) { KR.toast(BE.friendly(err)); }
      finally { busy = false; }
      return;
    }
    const mine = KR.myListings(); mine.unshift(l);
    KR.saveMyListings(mine);
    if (!KR.myListings().some(x => x.id === l.id)) { // storage full: keep the listing without photos
      l.photos = []; mine[0] = l; KR.saveMyListings(mine);
    }
    showDone(l, false);
  }
  form.addEventListener("submit", (e) => { e.preventDefault(); save(build()); });

  // ---------- Quick post ----------
  const qf = document.getElementById("quickForm");
  const qv = (n) => qf.elements[n].value;
  const QTYPES = ["house", "villa", "apartment", "plot", "commercial", "farm", "pg"];
  function quickRules() {
    const type = qv("qType"), purpose = (qf.querySelector("input[name=qPurpose]:checked") || {}).value;
    const size = qf.elements.qSize;
    let lbl;
    if (type === "plot" || type === "farm") { lbl = t("plot_cents"); size.step = "0.01"; }
    else if (type === "commercial" || type === "pg") { lbl = t("area_sqft"); size.step = "1"; }
    else { lbl = t("bedrooms") + " (" + t("bhk") + ")"; size.step = "1"; }
    document.getElementById("qSizeLbl").textContent = lbl;
    document.getElementById("qPriceLbl").textContent = purpose === "rent" ? t("monthly_rent") : t("expected_price");
    const pr = Number(qv("qPrice"));
    document.getElementById("qPriceHint").textContent = pr ? KR.money(pr, purpose) : "";
    qf.querySelectorAll("label.chip").forEach(c => c.classList.toggle("on", c.querySelector("input").checked));
  }
  qf.addEventListener("change", quickRules); qf.addEventListener("input", quickRules);
  qf.addEventListener("submit", (e) => {
    e.preventDefault();
    const err = qf.querySelector(".err");
    const req = ["qTitle", "qLoc", "qType", "qPrice", "qSize", "qWa"].find(n => !qv(n));
    const wa = cleanWa(qv("qWa"));
    if (req || !wa) {
      err.textContent = req ? t("required") : t("wa_invalid"); err.style.display = "block";
      qf.elements[req || "qWa"].focus(); return;
    }
    err.style.display = "none";
    const type = qv("qType"), size = Number(qv("qSize")), loc = KR.loc(qv("qLoc"));
    const l = {
      id: "MY" + Date.now().toString(36).toUpperCase(), quick: true,
      purpose: qf.querySelector("input[name=qPurpose]:checked").value, type, locality: qv("qLoc"),
      heading: qv("qTitle").trim(), price: Number(qv("qPrice")), notes: qv("qDesc").trim(),
      postedBy: BE && BE.isAgent() ? "dealer" : "owner", ownerAuthorised: !!qf.elements.qAuth.checked,
      status: "ready", approval: [], water: [], amenities: [], days: 0, verified: false,
      photos: photosOf(qf), ownerWa: wa, template: (qf.querySelector("input[name=qTpl]:checked") || {}).value || "classic",
      lat: loc && loc.lat, lng: loc && loc.lng
    };
    if (type === "plot" || type === "farm") l.plotCents = size;
    else if (type === "commercial" || type === "pg") l.areaSqft = size;
    else l.bhk = Math.round(size);
    save(l);
  });

  // mode toggle
  document.querySelectorAll("#modeToggle button").forEach(b => b.onclick = () => {
    document.querySelectorAll("#modeToggle button").forEach(x => x.classList.toggle("on", x === b));
    const quick = b.dataset.mode === "quick";
    qf.style.display = quick ? "" : "none";
    document.getElementById("detailed").style.display = quick ? "none" : "";
  });

  function prefillWa() {
    const wa = BE && BE.profile && BE.profile.whatsapp;
    if (wa) { qf.elements.qWa.value = wa; form.elements.wa.value = wa; }
  }
  function limitNote() {
    const n = BE ? BE.mine.filter(x => x.state === "pending" || x.state === "approved").length : KR.myListings().length;
    const max = BE ? BE.maxActive() : SITE.plans.freePosts;
    document.getElementById("limitNote").style.display = max != null && n >= max ? "block" : "none";
  }

  document.getElementById("again").onclick = () => {
    form.reset(); qf.reset();
    photoSets.forEach((arr, inp) => { arr.length = 0; inp.parentElement.querySelector(".photo-prev").innerHTML = ""; });
    form.style.display = ""; document.getElementById("steps").style.display = "";
    document.getElementById("quickForm").style.display = ""; document.getElementById("modeToggle").style.display = "";
    document.getElementById("detailed").style.display = "none";
    document.querySelectorAll("#modeToggle button").forEach((x, i) => x.classList.toggle("on", i === 0));
    document.getElementById("done").style.display = "none";
    prefillWa(); fillDynamic(); hints(); quickRules(); go(1);
  };

  function renderMine() {
    const mine = BE ? BE.mine : KR.myListings(), el = document.getElementById("mineRows");
    el.innerHTML = mine.length ? mine.map(l => `<div class="row">
        <div style="width:90px;height:56px;border-radius:8px;overflow:hidden;flex:none">${l.photos && l.photos[0] ? `<img src="${l.photos[0]}" style="width:100%;height:100%;object-fit:cover">` : KR.art(l.type, l.id)}</div>
        <div style="flex:1"><a href="property.html?id=${l.id}"><b>${KR.esc(KR.title(l))}</b></a><div class="muted small">${KR.money(l.price, l.purpose)}${l.purpose === "rent" ? t("per_month") : ""} · ${l.id}${l.state ? ` · <span class="badge st-${l.state}" style="position:static">${t("st_" + l.state)}</span>` : ""}</div></div>
        <button type="button" class="btn sm ghost" data-del="${l.uuid || l.id}">${t("delete")}</button></div>`).join("")
      : `<p class="muted">${t("none_yet")}</p>`;
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      if (BE) {
        if (!confirm(t("confirm_delete"))) return;
        const r = await BE.deleteListing(b.dataset.del); if (r.error) { KR.toast(BE.friendly(r.error)); return; }
        await BE.reload(); renderMine(); limitNote(); return;
      }
      KR.saveMyListings(KR.myListings().filter(x => x.id !== b.dataset.del)); renderMine();
    });
  }

  window.onLangChange = () => { fillDynamic(); hints(); quickRules(); if (step === 5) go(5); };
  document.addEventListener("DOMContentLoaded", async () => {
    await KR.ready;
    if (BE && !BE.user) {
      ["modeToggle", "quickForm", "detailed", "mine"].forEach(i => document.getElementById(i).style.display = "none");
      document.getElementById("needLogin").style.display = "block";
      return;
    }
    prefillWa();
    if (BE) {
      document.getElementById("postedByRow").style.display = "none";          // label comes from the account
      document.querySelectorAll(".agent-only").forEach(el => el.style.display = BE.isAgent() ? "" : "none");
    }
    fillDynamic(); quickRules(); limitNote(); go(1);
    if (KR.qs("as") === "builder" || location.hash === "#detailed") document.querySelector('#modeToggle [data-mode="detailed"]').click();
    if (location.hash === "#mine") setTimeout(() => document.getElementById("mine").scrollIntoView(), 60);
  });
})();
