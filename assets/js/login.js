/* Login: Google, or email one-time code; then name + WhatsApp on first sign-in */
(function () {
  const { t } = KR;
  const $ = (id) => document.getElementById(id);
  const BE = window.BACKEND;
  // only allow returning to a page of this site
  const rawNext = KR.qs("next") || "index.html";
  // (Cloudflare Pages serves "post.html" as "post", so accept both)
  const next = /^[a-z]+(\.html)?([?#][^:]*)?$/i.test(rawNext) ? rawNext : "index.html";
  let email = "";

  const show = (id) => ["stepStart", "codeForm", "profileForm"].forEach(x => $(x).style.display = x === id ? "" : "none");
  const cleanWa = (v) => { const d = String(v || "").replace(/\D/g, "").replace(/^(91|0)(?=[6-9]\d{9}$)/, ""); return /^[6-9]\d{9}$/.test(d) ? d : ""; };

  function afterSignIn() {
    const p = BE.profile || {};
    if (!p.full_name || !p.account_type) {
      show("profileForm");
      $("acctRow").style.display = p.account_type ? "none" : "";
      $("whoami").textContent = t("signed_in_as") + " " + (BE.user.email || "");
      const f = $("profileForm"); f.full_name.value = p.full_name || ""; f.whatsapp.value = p.whatsapp || "";
      return;
    }
    location.replace(next);
  }

  $("googleBtn").onclick = async () => {
    if (!BE.enabled) return KR.toast(t("demo_mode"));
    const r = await BE.signInGoogle(next); if (r && r.error) KR.toast(BE.friendly(r.error));
  };
  $("emailForm").onsubmit = async (e) => {
    e.preventDefault();
    if (!BE.enabled) return KR.toast(t("demo_mode"));
    email = e.target.email.value.trim().toLowerCase();
    const btn = e.target.querySelector("button"); btn.disabled = true;
    const r = await BE.sendEmailCode(email, next); btn.disabled = false;
    if (r.error) return KR.toast(BE.friendly(r.error));
    show("codeForm"); $("codeForm").code.focus();
  };
  $("codeForm").onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    const r = await BE.verifyEmailCode(email, e.target.code.value.replace(/\s/g, "")); btn.disabled = false;
    if (r.error) return KR.toast(BE.friendly(r.error));
    KR.renderHeader(); afterSignIn();
  };
  $("backToEmail").onclick = () => show("stepStart");
  $("profileForm").addEventListener("change", () => $("profileForm").querySelectorAll(".acct-choice label").forEach(l => l.classList.toggle("on", l.querySelector("input").checked)));
  $("profileForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, wa = f.whatsapp.value.trim() ? cleanWa(f.whatsapp.value) : null;
    if (f.whatsapp.value.trim() && !wa) { KR.toast(t("wa_invalid")); f.whatsapp.focus(); return; }
    const fields = { full_name: f.full_name.value.trim(), whatsapp: wa };
    if (!(BE.profile && BE.profile.account_type)) fields.account_type = f.querySelector("input[name=account_type]:checked").value;
    const r = await BE.saveProfile(fields);
    if (r.error) return KR.toast(BE.friendly(r.error));
    // new agents go to the dashboard to fill in their agent profile
    location.replace(fields.account_type === "agent" ? "dashboard.html#agent" : next);
  };

  document.addEventListener("DOMContentLoaded", async () => {
    $("lgBadge").textContent = SITE.shortLogo;
    await KR.ready;
    if (!BE.enabled) { $("demoNote").style.display = "block"; return; }
    if (BE.error) KR.toast(BE.error);
    if (BE.user) afterSignIn();   // already signed in, or just came back from Google / the email link
  });
})();
