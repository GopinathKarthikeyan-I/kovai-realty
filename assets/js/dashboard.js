/* Dashboard: my listings with status, leads (enquiries + number views), profile, agent profile */
(function () {
  const { t, esc } = KR;
  const BE = window.BACKEND;
  const root = () => document.getElementById("dashRoot");
  const fmtDate = (d) => new Date(d).toLocaleString(KR.lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const cleanWa = (raw) => { const d = String(raw || "").replace(/\D/g, "").replace(/^(91|0)(?=[6-9]\d{9}$)/, ""); return /^[6-9]\d{9}$/.test(d) ? d : ""; };
  let logoData = null;   // a new logo picked in this session (resized data URL)

  function shrink(file, max) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        res(c.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = rej; img.src = url;
    });
  }

  function agentPanel() {
    const a = BE.myAgent || {}, st = a.verify_status || "none";
    const areas = a.areas || [];
    return `<h2 style="margin-top:30px" id="agent">🤝 ${t("agent_profile")} <span class="vs ${st}">${t("vs_" + st)}</span></h2>
      ${st === "rejected" && a.reject_reason ? `<p class="note" style="color:#b91c1c">${t("reason")}: ${esc(a.reject_reason)}</p>` : ""}
      <form class="panel" id="agentForm" style="margin-top:0">
        <div class="agent-card" style="margin-bottom:14px">
          <div class="agent-logo" id="logoPrev">${a.logo_url ? `<img src="${esc(a.logo_url)}" alt="">` : esc((a.business_name || "A").slice(0, 1))}</div>
          <div class="form-row" style="margin:0"><label>${t("logo")}</label><input type="file" accept="image/*" id="logoIn"></div>
        </div>
        <div class="two">
          <div class="form-row"><label>${t("business_name")} *</label><input name="business_name" required minlength="2" maxlength="80" value="${esc(a.business_name || "")}"></div>
          <div class="form-row"><label>${t("rera_no")}</label><input name="rera_no" maxlength="40" value="${esc(a.rera_no || "")}" placeholder="TN/…/Agent/…"></div>
        </div>
        <p class="muted small" style="margin-top:-6px">${t("rera_hint")}</p>
        <div class="form-row"><label>${t("office_address")}</label><input name="office_address" maxlength="160" value="${esc(a.office_address || "")}"></div>
        <div class="form-row"><label>${t("areas_served")}</label><div class="chips" style="display:flex;flex-wrap:wrap;gap:6px">
          ${LOCALITIES.map(l => `<label class="chip ${areas.includes(l.id) ? "on" : ""}"><input type="checkbox" name="areas" value="${l.id}" hidden ${areas.includes(l.id) ? "checked" : ""}>${KR.locName(l.id)}</label>`).join("")}</div></div>
        <div class="form-row"><label>${t("about_agent")}</label><textarea name="about" maxlength="500">${esc(a.about || "")}</textarea></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="submit">${t("save_profile")}</button>
          ${a.business_name ? `<a class="btn ghost" href="agent.html?id=${encodeURIComponent(BE.user.id)}">${t("view_agent")} ↗</a>` : ""}</div>
      </form>`;
  }

  async function render() {
    if (!BE.enabled) { root().innerHTML = `<h1>${t("dashboard")}</h1><p class="note">${t("demo_mode")}</p><p><a class="btn" href="post.html#mine">${t("my_listings")}</a></p>`; return; }
    if (!BE.user) { location.replace("login.html?next=dashboard.html"); return; }
    const p = BE.profile || {};
    const leads = await BE.myLeads();
    const max = BE.maxActive();
    const active = BE.mine.filter(x => x.state === "pending" || x.state === "approved").length;
    const planName = p.plan === "premium" ? "👑 " + (BE.isAgent() ? t("plan_agent_pro") : t("plan_owner_premium")) : t("plan_free");
    const rows = BE.mine.map(l => `
      <div class="adm-row">
        <div>${KR.card(l)}</div>
        <div class="adm-actions">
          <div class="kvline">${t("status")}: <span class="badge st-${l.state}" style="position:static;${l.state === "approved" ? "background:#15803d" : ""}">${t("st_" + l.state)}</span>
            ${l.state === "rejected" && l.rejectReason ? `<div style="margin-top:6px;color:#b91c1c">${t("reason")}: ${esc(l.rejectReason)}</div>` : ""}</div>
          <div class="kvline">${t("posted_on")}: <b>${fmtDate(l.createdAt)}</b> · ${l.id}</div>
          <div class="kvline">${t("owner_wa")}: <b>${l.ownerWa ? "+91 " + esc(l.ownerWa) : "—"}</b></div>
          <div class="acts-line">
            <a class="btn sm" href="property.html?id=${l.id}">${t("view_listing")}</a>
            <a class="btn sm ghost" href="property.html?id=${l.id}#poster">📲 ${t("poster")}</a>
            ${l.state === "approved" ? `<button class="btn sm ghost" data-sold="${l.uuid}">${t("mark_sold")}</button>` : ""}
            <button class="btn sm danger" data-del="${l.uuid}">${t("delete")}</button>
          </div>
        </div>
      </div>`).join("");
    const leadRows = leads.map(e => `<tr><td>${fmtDate(e.created_at)}</td><td>${e.kind === "reveal" ? "📞 " + t("lead_reveal") : "✉️ " + t("lead_enquiry")}</td><td>${esc(e.listing_code)}</td><td>${esc(e.name || "—")}</td>
        <td>${e.phone ? `<a href="https://wa.me/91${esc(e.phone)}" target="_blank" rel="noopener">💬 +91 ${esc(e.phone)}</a>` : "—"}</td><td>${esc(e.message || "")}</td></tr>`).join("");
    root().innerHTML = `
      <div class="section-head"><div><h1 style="margin:0">${t("dashboard")}</h1>
        <p class="muted">${t("signed_in_as")} ${esc(BE.user.email || "")} · ${BE.isAgent() ? "🤝 " + t("i_am_agent") : "🏠 " + t("i_am_owner")} · ${t("plan")}: <b>${planName}</b>
        · ${active} / ${max == null ? t("unlimited") : max} ${t("posts_allowed")} · <a href="premium.html">${t("plans_title")}</a></p></div>
        <a class="btn accent" href="post.html">${t("post_free")}</a></div>
      ${BE.isAgent() && !(BE.myAgent && BE.myAgent.business_name) ? `<p class="note">👉 ${t("agent_profile")}: ${t("business_name")}</p>` : ""}
      <h2>${t("my_listings")} (${BE.mine.length})</h2>
      ${rows || `<div class="empty"><p class="muted">${t("none_yet")}</p></div>`}
      <h2 style="margin-top:30px">${t("leads")} (${leads.length})</h2>
      ${leads.length ? `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>${t("posted_on")}</th><th></th><th>ID</th><th>${t("your_name")}</th><th>${t("your_phone")}</th><th>${t("message")}</th></tr></thead><tbody>${leadRows}</tbody></table></div>` : `<p class="muted">${t("no_enquiries")}</p>`}
      ${BE.isAgent() ? agentPanel() : ""}
      <h2 style="margin-top:30px">${t("my_profile")}</h2>
      <form class="panel" id="profForm" style="max-width:520px;margin-top:0">
        <div class="form-row"><label>${t("full_name")}</label><input name="full_name" maxlength="80" required value="${esc(p.full_name || "")}"></div>
        <div class="form-row"><label>${t("owner_wa")}</label><input name="whatsapp" type="tel" inputmode="numeric" maxlength="14" value="${esc(p.whatsapp || "")}"></div>
        <div style="display:flex;gap:10px"><button class="btn" type="submit">${t("save")}</button><button class="btn ghost" type="button" id="soBtn">${t("sign_out")}</button></div>
      </form>`;

    root().querySelectorAll("[data-sold]").forEach(b => b.onclick = async () => {
      const r = await BE.markSold(b.dataset.sold); if (r.error) return KR.toast(BE.friendly(r.error));
      await BE.reload(); render();
    });
    root().querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      if (!confirm(t("confirm_delete"))) return;
      const r = await BE.deleteListing(b.dataset.del); if (r.error) return KR.toast(BE.friendly(r.error));
      await BE.reload(); render();
    });
    document.getElementById("profForm").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target, raw = f.whatsapp.value.trim(), wa = raw ? cleanWa(raw) : null;
      if (raw && !wa) return KR.toast(t("wa_invalid"));
      const r = await BE.saveProfile({ full_name: f.full_name.value.trim(), whatsapp: wa });
      KR.toast(r.error ? BE.friendly(r.error) : t("saved")); KR.renderHeader();
    };
    document.getElementById("soBtn").onclick = () => BE.signOut();

    const af = document.getElementById("agentForm");
    if (af) {
      af.addEventListener("change", () => af.querySelectorAll("label.chip").forEach(c => c.classList.toggle("on", c.querySelector("input").checked)));
      document.getElementById("logoIn").onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { logoData = await shrink(f, 400); document.getElementById("logoPrev").innerHTML = `<img src="${logoData}" alt="">`; } catch (err) { /* unreadable image */ }
      };
      af.onsubmit = async (e) => {
        e.preventDefault();
        const btn = af.querySelector("button[type=submit]"); btn.disabled = true;
        try {
          const fields = {
            business_name: af.business_name.value.trim(), rera_no: af.rera_no.value.trim() || null,
            office_address: af.office_address.value.trim() || null, about: af.about.value.trim() || null,
            areas: [...af.querySelectorAll("input[name=areas]:checked")].map(i => i.value)
          };
          if (logoData) fields.logo_url = await BE.uploadImage(logoData, "logo");
          const r = await BE.saveAgentProfile(fields);
          if (r.error) { KR.toast(BE.friendly(r.error)); return; }
          logoData = null; KR.toast(t("saved")); render();
        } catch (err) { KR.toast(BE.friendly(err)); }
        finally { btn.disabled = false; }
      };
    }
    if (location.hash === "#agent" && document.getElementById("agent")) setTimeout(() => document.getElementById("agent").scrollIntoView(), 60);
  }
  window.onLangChange = render;
  document.addEventListener("DOMContentLoaded", () => KR.ready.then(render));
})();
