/* Admin: approve / reject posts, verify & feature, sold, reports, user plans.
   The database only lets admins do these things — this page is just the screen. */
(function () {
  const { t, esc } = KR;
  const BE = window.BACKEND;
  let tab = "pending";
  const root = () => document.getElementById("admRoot");
  const fmtDate = (d) => new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const STATUS = { pending: "pending", live: "approved", rejected: "rejected", sold: "sold" };

  async function act(promise) {
    const r = await promise;
    if (r && r.error) { KR.toast(BE.friendly(r.error)); return false; }
    return true;
  }

  function listingRow(l) {
    const o = l.owner || {};
    const wa = l.ownerWa || o.whatsapp;
    let buttons = "";
    if (l.state === "pending") buttons = `
      <button class="btn sm ok" data-a="approve" data-id="${l.uuid}">✓ ${t("approve")}</button>
      <button class="btn sm ok" data-a="approve_verify" data-id="${l.uuid}">✓✓ ${t("approve_verify")}</button>
      <div class="acts-line" style="width:100%"><input type="text" maxlength="300" placeholder="${t("reject_reason_ph")}" data-reason="${l.uuid}">
      <button class="btn sm danger" data-a="reject" data-id="${l.uuid}">✕ ${t("reject")}</button></div>`;
    if (l.state === "approved") buttons = `
      <button class="btn sm ${l.verified ? "" : "ghost"}" data-a="verified" data-id="${l.uuid}" data-v="${!l.verified}">✓ ${t("toggle_verified")}</button>
      <button class="btn sm ${l.featured ? "" : "ghost"}" data-a="featured" data-id="${l.uuid}" data-v="${!l.featured}">★ ${t("toggle_featured")}</button>
      <button class="btn sm ghost" data-a="sold" data-id="${l.uuid}">${t("mark_sold")}</button>
      <div class="acts-line" style="width:100%"><input type="text" maxlength="300" placeholder="${t("reject_reason_ph")}" data-reason="${l.uuid}">
      <button class="btn sm danger" data-a="reject" data-id="${l.uuid}">${t("unpublish")}</button></div>`;
    if (l.state === "rejected" || l.state === "sold") buttons = `
      <button class="btn sm ok" data-a="approve" data-id="${l.uuid}">✓ ${t("approve")}</button>`;
    return `<div class="adm-row">
      <div>${KR.card(l)}</div>
      <div class="adm-actions">
        <div class="kvline">${t("owner")}: <b>${esc(o.full_name || "—")}</b> · ${o.plan === "premium" ? "👑 Premium" : "Free"}</div>
        <div class="kvline">${t("owner_wa")}: ${wa ? `<a href="https://wa.me/91${esc(wa)}" target="_blank" rel="noopener"><b>+91 ${esc(wa)}</b></a>` : "—"}</div>
        <div class="kvline">${t("posted_on")}: <b>${fmtDate(l.createdAt)}</b> · ${l.id} · ${t("poster_template")}: ${esc(l.template)}</div>
        ${l.rejectReason ? `<div class="kvline" style="color:#b91c1c">${t("reason")}: ${esc(l.rejectReason)}</div>` : ""}
        ${l.notes ? `<div class="kvline">“${esc(l.notes)}”</div>` : ""}
        <div class="kvline">📷 ${l.photos.length} · <a href="property.html?id=${l.id}" target="_blank">${t("view_listing")} ↗</a></div>
        <div class="acts-line">${buttons}</div>
      </div></div>`;
  }

  async function body() {
    if (tab === "agents") {
      const ags = await BE.adminAgents();
      if (!ags.length) return `<div class="empty"><p class="muted">${t("nothing_here")}</p></div>`;
      const order = { pending: 0, none: 1, rejected: 2, verified: 3 };
      ags.sort((x, y) => order[x.verify_status] - order[y.verify_status]);
      return ags.map(a => {
        const pr = a.profile || {};
        return `<div class="adm-row" style="grid-template-columns:96px 1fr">
          <div class="agent-logo">${a.logo_url ? `<img src="${esc(a.logo_url)}" alt="">` : esc(a.business_name.slice(0, 1))}</div>
          <div class="adm-actions">
            <div><b style="font-size:17px">${esc(a.business_name)}</b> <span class="vs ${a.verify_status}">${t("vs_" + a.verify_status)}</span> · ${pr.plan === "premium" ? "👑 " + t("plan_agent_pro") : t("plan_free")}</div>
            <div class="kvline">${t("owner")}: <b>${esc(pr.full_name || "—")}</b> · ${pr.whatsapp ? `<a href="https://wa.me/91${esc(pr.whatsapp)}" target="_blank" rel="noopener">+91 ${esc(pr.whatsapp)}</a>` : "—"}</div>
            <div class="kvline">${t("rera_no")}: <b>${esc(a.rera_no || "—")}</b> ${a.rera_no ? `· <a href="https://rera.tn.gov.in/" target="_blank" rel="noopener">${t("check_on_tnrera")} ↗</a>` : ""}</div>
            ${a.office_address ? `<div class="kvline">📍 ${esc(a.office_address)}</div>` : ""}
            <div class="kvline">${t("areas_served")}: ${(a.areas || []).map(x => KR.locName(x)).join(", ") || "—"}</div>
            ${a.reject_reason ? `<div class="kvline" style="color:#b91c1c">${t("reason")}: ${esc(a.reject_reason)}</div>` : ""}
            <div class="acts-line">
              <a class="btn sm ghost" href="agent.html?id=${encodeURIComponent(a.user_id)}" target="_blank">${t("view_agent")} ↗</a>
              ${a.verify_status !== "verified" && a.rera_no ? `<button class="btn sm ok" data-ag="verified" data-id="${a.user_id}">✓ ${t("verify")}</button>` : ""}
              ${a.verify_status === "verified" ? `<button class="btn sm ghost" data-ag="none" data-id="${a.user_id}">${t("revoke")}</button>` : ""}
            </div>
            ${a.verify_status === "pending" ? `<div class="acts-line"><input type="text" maxlength="300" placeholder="${t("reject_reason_ph")}" data-agreason="${a.user_id}">
              <button class="btn sm danger" data-ag="rejected" data-id="${a.user_id}">✕ ${t("reject")}</button></div>` : ""}
          </div></div>`;
      }).join("");
    }
    if (tab === "duplicates") {
      const d = await BE.adminDuplicates();
      if (!d.length) return `<div class="empty"><p class="muted">${t("nothing_here")}</p></div>`;
      return `<p class="note">${t("dup_note")}</p><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>A</th><th></th><th>B</th><th></th><th>${t("locality")}</th><th>${t("price")}</th></tr></thead><tbody>
        ${d.map(r => `<tr><td><a href="property.html?id=${esc(r.a_code)}" target="_blank">${esc(r.a_code)}</a> <span class="badge st-${esc(r.a_status)}" style="position:static">${t("st_" + r.a_status)}</span></td><td>${esc(r.a_owner || "")}</td>
          <td><a href="property.html?id=${esc(r.b_code)}" target="_blank">${esc(r.b_code)}</a> <span class="badge st-${esc(r.b_status)}" style="position:static">${t("st_" + r.b_status)}</span></td><td>${esc(r.b_owner || "")}</td>
          <td>${KR.locName(r.locality)} · ${t("t_" + r.type)}</td><td>${KR.money(r.a_price)} / ${KR.money(r.b_price)}</td></tr>`).join("")}</tbody></table></div>`;
    }
    if (tab === "users") {
      const users = await BE.adminUsers();
      return `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>${t("full_name")}</th><th>${t("owner_wa")}</th><th>${t("account_type")}</th><th>${t("role")}</th><th>${t("plan")}</th><th>${t("posted_on")}</th><th></th></tr></thead><tbody>
        ${users.map(u => `<tr><td>${esc(u.full_name || "—")}</td><td>${u.whatsapp ? "+91 " + esc(u.whatsapp) : "—"}</td>
          <td><select data-acct="${u.id}">${["owner", "agent"].map(v => `<option value="${v}" ${(u.account_type || "owner") === v ? "selected" : ""}>${t(v === "owner" ? "i_am_owner" : "i_am_agent")}</option>`).join("")}</select></td>
          <td>${esc(u.role)}</td><td>${u.plan === "premium" ? "👑 " + (u.account_type === "agent" ? t("plan_agent_pro") : t("plan_owner_premium")) : "Free"}</td><td>${fmtDate(u.created_at)}</td>
          <td>${u.role === "admin" ? "" : `<button class="btn sm ${u.plan === "premium" ? "ghost" : "accent"}" data-plan="${u.id}" data-v="${u.plan === "premium" ? "free" : "premium"}">${u.plan === "premium" ? t("set_free") : t("set_premium")}</button>`}</td></tr>`).join("")}
        </tbody></table></div>`;
    }
    if (tab === "reports") {
      const reps = await BE.adminReports();
      if (!reps.length) return `<div class="empty"><p class="muted">${t("nothing_here")}</p></div>`;
      return `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>${t("posted_on")}</th><th>ID</th><th>${t("reason")}</th><th>${t("description")}</th><th></th></tr></thead><tbody>
        ${reps.map(r => `<tr><td>${fmtDate(r.created_at)}</td><td><a href="property.html?id=${esc(r.listing && r.listing.code)}" target="_blank">${esc(r.listing && r.listing.code)}</a></td><td>${esc(r.reason)}</td><td>${esc(r.details || "")}</td>
          <td><button class="btn sm" data-resolve="${r.id}">${t("resolve")}</button></td></tr>`).join("")}</tbody></table></div>`;
    }
    const items = await BE.adminListings(STATUS[tab]);
    return items.length ? items.map(listingRow).join("") : `<div class="empty"><p class="muted">${t("nothing_here")}</p></div>`;
  }

  async function render() {
    if (!BE.enabled) { root().innerHTML = `<h1>${t("admin")}</h1><p class="note">${t("demo_mode")}</p>`; return; }
    if (!BE.user) { location.replace("login.html?next=admin.html"); return; }
    if (!BE.isAdmin()) { root().innerHTML = `<div class="empty" style="margin-top:30px"><div style="font-size:40px">🛡</div><h2>${t("admin_only")}</h2></div>`; return; }
    root().innerHTML = `<h1>🛡 ${t("admin")}</h1><p class="muted">${t("working")}</p>`;
    const [counts, html] = await Promise.all([BE.adminCounts(), body()]);
    const tabs = [["pending", counts.pending], ["live", counts.approved], ["rejected", counts.rejected], ["sold", counts.sold], ["agents", counts.agents], ["duplicates", null], ["reports", counts.reports], ["users", null]];
    root().innerHTML = `<h1 style="margin-bottom:4px">🛡 ${t("admin")}</h1>
      <div class="tabs-row">${tabs.map(([k, n]) => `<button class="chip ${k === tab ? "on" : ""}" data-tab="${k}">${t("tab_" + k)}${n ? `<span class="cnt">${n}</span>` : ""}</button>`).join("")}</div>
      <div id="admBody">${html}</div>`;

    root().querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
    root().querySelectorAll("[data-a]").forEach(b => b.onclick = async () => {
      const id = b.dataset.id, a = b.dataset.a; let ok = false;
      if (a === "approve") ok = await act(BE.adminUpdate(id, { status: "approved", reject_reason: null }));
      if (a === "approve_verify") ok = await act(BE.adminUpdate(id, { status: "approved", verified: true, reject_reason: null }));
      if (a === "reject") {
        const reason = root().querySelector(`[data-reason="${id}"]`).value.trim();
        if (!reason) { KR.toast(t("reject_reason_ph")); root().querySelector(`[data-reason="${id}"]`).focus(); return; }
        ok = await act(BE.adminUpdate(id, { status: "rejected", reject_reason: reason }));
      }
      if (a === "verified") ok = await act(BE.adminUpdate(id, { verified: b.dataset.v === "true" }));
      if (a === "featured") ok = await act(BE.adminUpdate(id, { featured: b.dataset.v === "true" }));
      if (a === "sold") ok = await act(BE.adminUpdate(id, { status: "sold" }));
      if (ok) { await BE.reload(); render(); }
    });
    root().querySelectorAll("[data-ag]").forEach(b => b.onclick = async () => {
      const id = b.dataset.id, st = b.dataset.ag; let reason = null;
      if (st === "rejected") {
        const box = root().querySelector(`[data-agreason="${id}"]`); reason = box.value.trim();
        if (!reason) { KR.toast(t("reject_reason_ph")); box.focus(); return; }
      }
      if (await act(BE.adminVerifyAgent(id, st, reason))) render();
    });
    root().querySelectorAll("[data-acct]").forEach(sel => sel.onchange = async () => { if (await act(BE.adminSetAccountType(sel.dataset.acct, sel.value))) render(); });
    root().querySelectorAll("[data-plan]").forEach(b => b.onclick = async () => { if (await act(BE.adminSetPlan(b.dataset.plan, b.dataset.v))) render(); });
    root().querySelectorAll("[data-resolve]").forEach(b => b.onclick = async () => { if (await act(BE.resolveReport(Number(b.dataset.resolve)))) render(); });
  }
  window.onLangChange = render;
  document.addEventListener("DOMContentLoaded", () => KR.ready.then(render));
})();
