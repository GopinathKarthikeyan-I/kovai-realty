/* Owner dashboard: my listings with status, enquiries, profile */
(function () {
  const { t, esc } = KR;
  const BE = window.BACKEND;
  const root = () => document.getElementById("dashRoot");
  const fmtDate = (d) => new Date(d).toLocaleString(KR.lang === "ta" ? "ta-IN" : "en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  async function render() {
    if (!BE.enabled) { root().innerHTML = `<h1>${t("dashboard")}</h1><p class="note">${t("demo_mode")}</p><p><a class="btn" href="post.html#mine">${t("my_listings")}</a></p>`; return; }
    if (!BE.user) { location.replace("login.html?next=dashboard.html"); return; }
    const p = BE.profile || {};
    const enq = await BE.myEnquiries();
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
    const enqRows = enq.map(e => `<tr><td>${fmtDate(e.created_at)}</td><td>${esc(e.listing && e.listing.code)}</td><td>${esc(e.name)}</td>
        <td><a href="https://wa.me/91${esc(e.phone)}" target="_blank" rel="noopener">💬 +91 ${esc(e.phone)}</a></td><td>${esc(e.message || "")}</td></tr>`).join("");
    root().innerHTML = `
      <div class="section-head"><div><h1 style="margin:0">${t("dashboard")}</h1><p class="muted">${t("signed_in_as")} ${esc(BE.user.email || "")} · ${t("plan")}: <b>${p.plan === "premium" ? "👑 " + t("plan_premium") : t("plan_free")}</b></p></div>
        <a class="btn accent" href="post.html">${t("post_free")}</a></div>
      <h2>${t("my_listings")} (${BE.mine.length})</h2>
      ${rows || `<div class="empty"><p class="muted">${t("none_yet")}</p></div>`}
      <h2 style="margin-top:30px">${t("enquiries")} (${enq.length})</h2>
      ${enq.length ? `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>${t("posted_on")}</th><th>ID</th><th>${t("your_name")}</th><th>${t("your_phone")}</th><th>${t("message")}</th></tr></thead><tbody>${enqRows}</tbody></table></div>` : `<p class="muted">${t("no_enquiries")}</p>`}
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
      const f = e.target, raw = f.whatsapp.value.trim();
      const wa = raw ? String(raw).replace(/\D/g, "").replace(/^(91|0)(?=[6-9]\d{9}$)/, "") : null;
      if (raw && !/^[6-9]\d{9}$/.test(wa)) return KR.toast(t("wa_invalid"));
      const r = await BE.saveProfile({ full_name: f.full_name.value.trim(), whatsapp: wa });
      KR.toast(r.error ? BE.friendly(r.error) : t("saved")); KR.renderHeader();
    };
    document.getElementById("soBtn").onclick = () => BE.signOut();
  }
  window.onLangChange = render;
  document.addEventListener("DOMContentLoaded", () => KR.ready.then(render));
})();
