/* Property detail page */
(function () {
  const { t, money, num, esc } = KR;
  const id = KR.qs("id");

  function emi(P, rate, years) {
    const r = rate / 12 / 100, n = years * 12;
    return r ? P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : P / n;
  }

  let current = null;
  const BE = window.BACKEND;
  const dbOther = (l) => l.db && !l.mine;           // a real listing someone else posted
  const fmtWa = (n) => "+91 " + String(n).replace(/(\d{5})(\d{5})/, "$1 $2");
  function waHref(numDigits, text) { return "https://wa.me/" + numDigits + "?text=" + text; }

  function render() {
    const root = document.getElementById("prop");
    const l = current;
    if (!l) {
      root.innerHTML = `<div class="empty" style="margin:40px 0"><div style="font-size:40px">🏚️</div><h2>${t("not_found")}</h2><a class="btn" href="search.html">${t("back_to_search")}</a></div>`;
      return;
    }
    const loc = KR.loc(l.locality) || { lat: 11.0168, lng: 76.9558 };
    const pt = { lat: l.lat || loc.lat, lng: l.lng || loc.lng };
    const photos = (l.photos && l.photos.length) ? l.photos.map(src => `<img src="${esc(src)}" alt="">`) : [0, 1, 2, 3].map(i => KR.art(l.type, l.id + (i ? "-" + i : "")));
    const isPlot = l.type === "plot" || l.type === "farm";
    const forWhat = l.purpose === "rent" ? t("rent") : t("buy");
    document.title = KR.title(l) + " — " + KR.L(SITE.brand);

    const kv = [
      [t("price"), money(l.price, l.purpose) + (l.purpose === "rent" ? t("per_month") : "")],
      KR.rate(l) ? [t("price_rate"), KR.rate(l)] : null,
      l.plotCents ? [t("plot_area"), num(l.plotCents) + " " + t("cents") + " · " + num(Math.round(l.plotCents * KR.CENT)) + " " + t("sqft") + " · " + num(Math.round(l.plotCents * KR.CENT / KR.SQM)) + " " + t("sqm")] : null,
      l.areaSqft && !isPlot ? [t("built_up"), num(l.areaSqft) + " " + t("sqft")] : null,
      l.bhk ? [t("bedrooms"), l.bhk + " " + t("bhk") + (l.baths ? " · " + l.baths + " " + t("baths") : "")] : null,
      l.facing ? [t("facing"), l.facing] : null,
      [t("status"), t("st_" + (l.status || "ready"))],
      l.furnishing && !isPlot ? [t("furnishing"), t("f_" + l.furnishing)] : null,
      l.soil ? [t("soil"), t("soil_" + l.soil)] : null,
      [t("posted_by"), t("pb_" + l.postedBy) + " · " + (l.days ? l.days + t("days_ago") : t("today"))],
      l.project ? [t("project"), esc(l.project)] : null
    ].filter(Boolean);

    const ap = l.approval || [], w = l.water || [], am = l.amenities || [];
    const check = (ok, label) => `<div><span class="tick ${ok ? "" : "no"}">${ok ? "✓" : "–"}</span>${label}</div>`;
    const checks = [
      check(ap.includes("DTCP"), "DTCP"), check(ap.includes("RERA"), "RERA"),
      check(w.includes("siruvani"), t("w_siruvani")), check(w.includes("borewell"), t("w_borewell")), check(w.includes("corporation"), t("w_corporation")),
      check(!!l.roadFt, t("road_width") + (l.roadFt ? ": " + l.roadFt + " ft" : "")),
      check(am.includes("vastu"), t("a_vastu")), check(am.includes("ebline"), t("a_ebline")), check(am.includes("compound"), t("a_compound"))
    ].join("");
    const amenHtml = am.filter(a => !["vastu", "ebline", "compound"].includes(a)).map(a => `<span class="chip">${t("a_" + a)}</span>`).join(" ");

    const itp = LANDMARKS.itparks.map(p => ({ p, d: KR.km(pt, p) })).sort((a, b) => a.d - b.d)[0];
    const loanDefault = Math.round(l.price * 0.8);
    const isShort = KR.shortlist().includes(l.id);
    const similar = KR.allListings().filter(x => x.id !== l.id && x.purpose === l.purpose && (x.type === l.type || x.locality === l.locality)).slice(0, 3);
    const bbox = [pt.lng - 0.012, pt.lat - 0.007, pt.lng + 0.012, pt.lat + 0.007].join(",");
    const waText = encodeURIComponent((KR.lang === "ta" ? "வணக்கம், இந்தச் சொத்து பற்றி அறிய விரும்புகிறேன்: " : "Hi, I'm interested in this property: ") + KR.title(l) + " (" + l.id + ")");

    root.innerHTML = `
      <div class="crumbs" style="margin-top:16px"><a href="index.html">Home</a> › <a href="search.html?purpose=${l.purpose}">${forWhat}</a> › <a href="search.html?purpose=${l.purpose}&locality=${l.locality}">${KR.locName(l.locality)}</a> › ${l.id}</div>
      <div class="prop-layout">
        <div>
          <div class="gallery" id="gal">${photos[0]}</div>
          <div class="thumbs">${photos.map((p, i) => `<button type="button" class="${i === 0 ? "on" : ""}" data-i="${i}">${p}</button>`).join("")}</div>
          ${l.db && l.state !== "approved" ? `<div class="note" style="margin-top:14px;${l.state === "rejected" ? "color:#b91c1c" : ""}"><b>${t("st_" + l.state)}</b>${l.state === "rejected" && l.rejectReason ? " — " + t("reason") + ": " + esc(l.rejectReason) : ""}</div>` : ""}
          <div class="prop-head">
            <div class="badges" style="position:static;margin-top:16px">${l.mine ? `<span class="badge mine">${t("your_listing")}</span>` : ""}${l.featured ? `<span class="badge feat">${t("featured")}</span>` : ""}${ap.map(a => `<span class="badge">${a}</span>`).join("")}${(l.verified && !l.sample) ? `<span class="badge ok">✓ ${t("verified")}</span>` : ""}</div>
            <h1>${esc(KR.title(l))}</h1>
            <div class="muted">${l.project ? esc(l.project) + " · " : ""}${l.address ? esc(l.address) + ", " : ""}${KR.locName(l.locality)}, ${KR.lang === "ta" ? "கோயம்புத்தூர்" : "Coimbatore"}</div>
            <div style="display:flex;align-items:baseline;gap:12px;margin-top:8px;flex-wrap:wrap"><span class="prop-price">${money(l.price, l.purpose)}${l.purpose === "rent" ? `<small class="muted" style="font-size:15px">${t("per_month")}</small>` : ""}</span><span class="muted">${KR.rate(l)}</span></div>
          </div>
          <div class="panel"><h2>${t("overview")}</h2><div class="kv">${kv.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join("")}</div></div>
          <div class="panel"><h2>${t("kovai_checks")}</h2><div class="checks">${checks}</div>${amenHtml ? `<h3 style="font-size:15px;margin-top:18px">${t("amenities")}</h3><div class="chips" style="display:flex;flex-wrap:wrap;gap:6px">${amenHtml}</div>` : ""}</div>
          <div class="panel"><h2>${t("description")}</h2><p style="margin:0">${esc(KR.describe(l))}</p></div>
          <div class="panel" id="poster"><h2>📲 ${t("poster")}</h2><p class="muted" style="margin-top:-4px">${t("poster_sub")}</p>
            <div class="poster-wrap"><canvas id="posterCanvas"></canvas>
              <div><div class="tpl-list">${POSTER.TEMPLATES.map(tp => `<label class="chip ${tp.id === (l.template || "classic") ? "on" : ""}"><input type="radio" name="ptpl" value="${tp.id}" hidden ${tp.id === (l.template || "classic") ? "checked" : ""}>${t(tp.key)}${tp.premium ? " 👑" : ""}</label>`).join("")}</div>
              <button class="btn block" type="button" id="dlPoster" style="margin-top:14px">⬇ ${t("download_poster")} / ${t("share_poster")}</button>
              <p class="muted small">👑 = ${t("premium_badge")} · <a href="premium.html">${t("plans_title")}</a></p></div></div>
          </div>
          <div class="panel"><h2>${t("location")}</h2>
            <iframe class="map" loading="lazy" title="map" src="https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${pt.lat},${pt.lng}"></iframe>
            <h3 style="font-size:15px;margin:16px 0 8px">${t("nearby")}</h3>
            <div class="kv">
              <div><small>✈️ ${t("airport")}</small><b>~${KR.km(pt, LANDMARKS.airport)} ${t("km")}</b></div>
              <div><small>🚆 ${t("railway")}</small><b>~${KR.km(pt, LANDMARKS.railway)} ${t("km")}</b></div>
              <div><small>💻 ${t("itpark")} (${itp.p.name})</small><b>~${itp.d} ${t("km")}</b></div>
            </div>
            <p class="muted small" style="margin:10px 0 0">${KR.L(loc.conn || {})}</p>
          </div>
          ${l.purpose === "buy" ? `<div class="panel" id="emiPanel"><h2>${t("emi_for_this")}</h2>
            <div class="two"><div class="form-row"><label>${t("loan_amount")}</label><input type="number" id="eP" value="${loanDefault}"></div>
            <div class="form-row"><label>${t("interest")}</label><input type="number" step="0.05" id="eR" value="8.5"></div></div>
            <div class="form-row"><label>${t("tenure")}: <b id="eNv">20</b></label><input type="range" min="1" max="30" value="20" id="eN"></div>
            <div class="result"><span class="muted small">${t("monthly_emi")}</span><span class="big" id="eOut"></span></div></div>` : ""}
        </div>
        <aside class="side">
          <div class="panel" id="contact">
            <h2>${t("contact_owner")}</h2>
            ${l.agent ? `<div class="agent-card" style="grid-template-columns:56px 1fr;gap:12px;margin-bottom:12px">
                <div class="agent-logo" style="width:56px;height:56px;font-size:22px;border-radius:12px">${l.agent.logo_url ? `<img src="${esc(l.agent.logo_url)}" alt="">` : esc(l.agent.business_name.slice(0, 1))}</div>
                <div><b>${esc(l.agent.business_name)}</b><br>${l.agent.verify_status === "verified" ? `<span class="badge agent ok" style="position:static">✓ ${t("verified_agent")}</span>` : `<span class="badge agent" style="position:static">${t("agent_badge")}</span>`}
                <a class="small" style="margin-left:6px" href="agent.html?id=${encodeURIComponent(l.ownerId)}">${t("view_agent")}</a></div></div>`
              : `<p class="muted small" style="margin-top:-4px">${t("listed_by")}: ${t("pb_" + l.postedBy)}${l.project ? " · " + esc(l.project) : ""}</p>`}
            <div style="display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap">
              <button class="btn ghost" type="button" id="showNum" style="flex:1;justify-content:center">📞 ${l.ownerWa || l.db ? t("show_wa") : t("view_number")}</button>
              <a class="btn" id="chatBtn" style="flex:1;justify-content:center;background:#16a34a" target="_blank" rel="noopener" href="${dbOther(l) ? "#" : waHref(l.ownerWa ? "91" + l.ownerWa : SITE.whatsapp, waText)}">💬 ${t("chat_owner")}</a>
            </div>
            <p class="muted small" style="margin:0 0 14px">🔒 ${t("adv_hidden")}${dbOther(l) ? " " + t("reveal_note") : ""}</p>
            <form id="enq">
              <div class="form-row"><label>${t("your_name")}</label><input name="ename" required maxlength="80" value="${esc(BE && BE.profile && BE.profile.full_name || "")}"></div>
              <div class="form-row"><label>${t("your_phone")}</label><input name="ephone" required type="tel" inputmode="numeric" maxlength="14" value="${esc(BE && BE.profile && BE.profile.whatsapp || "")}"></div>
              <div class="form-row"><label>${t("message")}</label><textarea name="emsg" maxlength="500" style="min-height:60px"></textarea></div>
              <button class="btn block" type="submit">${t("send_enquiry")}</button>
            </form>
          </div>
          <div class="panel">
            <button class="btn ghost block" type="button" id="shortBtn">♥ ${isShort ? t("shortlisted") : t("shortlist")}</button>
            ${l.db ? "" : `<p class="note" style="margin:12px 0 0">${t("sample_note")}</p>`}
          </div>
        </aside>
      </div>
      ${similar.length ? `<section style="padding-bottom:40px"><div class="section-head"><h2>${t("similar")}</h2></div><div class="grid">${similar.map(KR.card).join("")}</div></section>` : ""}`;

    root.querySelectorAll(".thumbs button").forEach(b => b.onclick = () => {
      document.getElementById("gal").innerHTML = photos[Number(b.dataset.i)];
      root.querySelectorAll(".thumbs button").forEach(x => x.classList.toggle("on", x === b));
    });
    async function reveal() {
      if (!BE.user) { location.href = "login.html?next=" + encodeURIComponent("property.html?id=" + l.id + "#contact"); return null; }
      try {
        const n = await BE.revealContact(l.uuid);
        if (!n) return null;
        l.ownerWa = n;
        document.getElementById("showNum").textContent = "📞 " + fmtWa(n);
        const cb = document.getElementById("chatBtn"); cb.href = waHref("91" + n, waText); cb.dataset.ready = "1";
        return n;
      } catch (err) { KR.toast(BE.friendly(err)); return null; }
    }
    document.getElementById("showNum").onclick = (e) => {
      if (dbOther(l) && !l.ownerWa) { reveal(); return; }
      if (l.ownerWa) { e.currentTarget.textContent = "📞 " + fmtWa(l.ownerWa); return; }
      e.currentTarget.textContent = "📞 " + SITE.phone; KR.toast(t("sample_note"));
    };
    document.getElementById("chatBtn").onclick = (e) => {
      if (dbOther(l) && !e.currentTarget.dataset.ready) { e.preventDefault(); reveal(); }
    };
    const pc = document.getElementById("posterCanvas");
    const curTpl = () => (root.querySelector("input[name=ptpl]:checked") || {}).value || "classic";
    POSTER.draw(pc, l, curTpl());
    root.querySelectorAll("input[name=ptpl]").forEach(r => r.onchange = () => {
      root.querySelectorAll(".tpl-list label").forEach(c => c.classList.toggle("on", c.querySelector("input").checked));
      POSTER.draw(pc, l, curTpl());
    });
    document.getElementById("dlPoster").onclick = () => POSTER.download(l, curTpl());
    document.getElementById("enq").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target, phone = String(f.ephone.value).replace(/\D/g, "").replace(/^(91|0)(?=[6-9]\d{9}$)/, "");
      if (!/^[6-9]\d{9}$/.test(phone)) { KR.toast(t("err_phone")); f.ephone.focus(); return; }
      if (!l.db) { KR.toast(t("enquiry_demo")); f.reset(); return; }
      const r = await BE.sendEnquiry(l.uuid, f.ename.value.trim(), phone, f.emsg.value.trim());
      if (r.error) { KR.toast(BE.friendly(r.error)); return; }
      KR.toast(t("enquiry_sent")); f.emsg.value = "";
    };
    document.getElementById("shortBtn").onclick = (e) => {
      const s = KR.shortlist(), i = s.indexOf(l.id);
      if (i >= 0) s.splice(i, 1); else s.push(l.id);
      KR.store.set("kr_shortlist", s);
      e.currentTarget.textContent = "♥ " + (i < 0 ? t("shortlisted") : t("shortlist"));
    };
    if (l.purpose === "buy") {
      const calc = () => {
        const P = Number(document.getElementById("eP").value) || 0, R = Number(document.getElementById("eR").value) || 0, N = Number(document.getElementById("eN").value);
        document.getElementById("eNv").textContent = N;
        document.getElementById("eOut").textContent = "₹" + num(Math.round(emi(P, R, N))) + t("per_month");
      };
      ["eP", "eR", "eN"].forEach(i => document.getElementById(i).oninput = calc); calc();
    }
    if (location.hash === "#contact" || location.hash === "#poster") setTimeout(() => document.getElementById(location.hash.slice(1)).scrollIntoView({ block: "center" }), 50);
  }
  async function start() {
    await KR.ready;
    current = KR.getListing(id);
    if (!current && BE && BE.enabled && BE.client && id) current = await BE.fetchOne(id);
    render();
  }
  window.onLangChange = render;
  document.addEventListener("DOMContentLoaded", start);
})();
