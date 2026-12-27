/* =========================================================
   SHARED APP CODE — header, footer, language, styles, helpers
   ========================================================= */
(function () {
  const S = window.SITE;

  /* ---------- safe storage (works even where storage is blocked) ---------- */
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { mem[k] = v; } }
  };

  /* ---------- language ---------- */
  let lang = store.get("kr_lang", S.defaultLang);
  const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;
  const L = (obj) => (obj && (obj[lang] || obj.en)) || "";

  function applyI18n(root) {
    (root || document).querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    (root || document).querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    document.documentElement.lang = lang === "ta" ? "ta" : "en";
    document.documentElement.classList.toggle("lang-ta", lang === "ta");
  }
  function setLang(l) {
    lang = l; store.set("kr_lang", l);
    renderHeader(); renderFooter(); applyI18n();
    if (typeof window.onLangChange === "function") window.onLangChange();
  }

  /* ---------- style (theme) ---------- */
  const THEMES = [
    { id: "classic",  name: { en: "Kovai Classic", ta: "கோவை கிளாசிக்" },  sw: ["#0B3C8C", "#F59E0B"] },
    { id: "ghats",    name: { en: "Western Ghats", ta: "மேற்குத் தொடர்ச்சி" }, sw: ["#14532D", "#C9A227"] },
    { id: "heritage", name: { en: "Kovai Heritage", ta: "கோவை பாரம்பரியம்" }, sw: ["#9A3412", "#F5E6CC"] }
  ];
  let theme = store.get("kr_theme", S.defaultTheme);
  function setTheme(id) {
    theme = id; store.set("kr_theme", id);
    document.documentElement.dataset.theme = id;
    document.querySelectorAll(".theme-dot").forEach(d => d.classList.toggle("on", d.dataset.theme === id));
  }
  document.documentElement.dataset.theme = theme;

  /* ---------- formatting ---------- */
  function money(n, purpose) {
    if (n == null || isNaN(n)) return "—";
    if (purpose === "rent") return "₹" + Number(n).toLocaleString("en-IN");
    const cr = lang === "ta" ? " கோடி" : " Cr", lac = lang === "ta" ? " லட்சம்" : " L";
    if (n >= 1e7) return "₹" + trim(n / 1e7) + cr;
    if (n >= 1e5) return "₹" + trim(n / 1e5) + lac;
    return "₹" + Number(n).toLocaleString("en-IN");
  }
  const trim = (x) => (Math.round(x * 100) / 100).toString();
  const num = (x) => Number(x).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const CENT = 435.6, SQM = 10.7639;

  const loc = (id) => LOCALITIES.find(l => l.id === id);
  const locName = (id) => { const l = loc(id); return l ? l[lang] || l.en : id; };

  function km(a, b) { // straight-line km × 1.3 to approximate road distance
    const R = 6371, toR = (d) => d * Math.PI / 180;
    const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 1.3 * 10) / 10;
  }

  /* ---------- listings ---------- */
  function myListings() { return store.get("kr_my_listings", []); }
  function saveMyListings(arr) { store.set("kr_my_listings", arr); }
  const B = () => window.BACKEND && window.BACKEND.enabled ? window.BACKEND : null;
  function allListings() {
    const be = B();
    if (!be) return myListings().map(x => Object.assign({ mine: true }, x)).concat(LISTINGS.map(x => Object.assign({ sample: true }, x)));
    const seen = new Set(), out = [];
    be.mine.concat(be.live).forEach(l => { if (!seen.has(l.id)) { seen.add(l.id); out.push(l); } });
    const samples = be.live.length < (SITE.showSamplesUntil ?? 10);
    return samples ? out.concat(LISTINGS.map(x => Object.assign({ sample: true }, x))) : out;
  }
  function getListing(id) { return allListings().find(l => l.id === id); }

  function title(l) {
    if (l.heading) return l.heading;
    const type = t("t_" + l.type);
    const bhk = l.bhk ? l.bhk + " " + t("bhk") + " " : "";
    return lang === "ta"
      ? locName(l.locality) + " – " + bhk + type
      : bhk + type + " in " + locName(l.locality);
  }
  function rate(l) {
    if (l.purpose === "rent") return "";
    if ((l.type === "plot" || l.type === "farm") && l.plotCents) return money(l.price / l.plotCents) + t("per_cent");
    if (l.areaSqft) return "₹" + num(Math.round(l.price / l.areaSqft)) + t("per_sqft");
    return "";
  }
  function sizeLine(l) {
    if ((l.type === "plot" || l.type === "farm") && l.plotCents)
      return num(l.plotCents) + " " + t("cents") + " (" + num(Math.round(l.plotCents * CENT)) + " " + t("sqft") + ")";
    if (l.areaSqft) return num(l.areaSqft) + " " + t("sqft");
    return "";
  }
  function describe(l) {
    const w = (l.water || []).map(x => t("w_" + x)).join(", ");
    const ap = (l.approval || []).join(" / ");
    if (lang === "ta") {
      return [
        locName(l.locality) + " பகுதியில் உள்ள " + (l.bhk ? l.bhk + " BHK " : "") + t("t_" + l.type) + ".",
        sizeLine(l) ? "பரப்பு: " + sizeLine(l) + "." : "",
        l.facing ? "திசை: " + l.facing + "." : "",
        ap ? ap + " அனுமதி பெற்றது." : "",
        w ? "தண்ணீர்: " + w + "." : "",
        l.roadFt ? l.roadFt + " அடி சாலை." : "",
        l.notes || ""
      ].filter(Boolean).join(" ");
    }
    return [
      (l.bhk ? l.bhk + " BHK " : "") + t("t_" + l.type).toLowerCase() + " in " + locName(l.locality) + ".",
      sizeLine(l) ? "Area: " + sizeLine(l) + "." : "",
      l.facing ? l.facing + " facing." : "",
      ap ? ap + " approved." : "",
      w ? "Water: " + w + "." : "",
      l.roadFt ? l.roadFt + " ft road." : "",
      l.notes || ""
    ].filter(Boolean).join(" ").replace(/^./, c => c.toUpperCase());
  }

  /* ---------- placeholder artwork (no stock photos needed) ---------- */
  function art(type, seed) {
    let h = 0; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const sky = ["#cfe8ff", "#ffe7c2", "#d8f3dc", "#e9d8fd", "#fde2e4"][h % 5];
    const hill = ["#7fb77e", "#5a8f5a", "#8fbf8f"][h % 3];
    let body = "";
    if (type === "plot" || type === "farm") {
      body = `<rect x="0" y="120" width="400" height="80" fill="#c97b4a"/>` +
        Array.from({ length: 5 }, (_, i) => `<line x1="${40 + i * 80}" y1="120" x2="${10 + i * 90}" y2="200" stroke="#f4e1c1" stroke-width="2"/>`).join("") +
        `<line x1="0" y1="150" x2="400" y2="150" stroke="#f4e1c1" stroke-width="2"/>` +
        (type === "farm" ? Array.from({ length: 8 }, (_, i) => `<circle cx="${30 + i * 48}" cy="${112}" r="14" fill="#3f7d3f"/>`).join("") : `<rect x="150" y="128" width="8" height="18" fill="#fff"/><rect x="146" y="124" width="16" height="6" fill="var(--accent)"/>`);
    } else if (type === "apartment" || type === "commercial") {
      body = `<rect x="0" y="160" width="400" height="40" fill="#9aa5b1"/>` +
        `<rect x="120" y="40" width="90" height="125" fill="var(--primary)"/><rect x="215" y="70" width="70" height="95" fill="var(--primary-2)"/>` +
        Array.from({ length: 12 }, (_, i) => `<rect x="${132 + (i % 3) * 25}" y="${52 + Math.floor(i / 3) * 27}" width="14" height="14" fill="#ffe9a8"/>`).join("") +
        Array.from({ length: 6 }, (_, i) => `<rect x="${227 + (i % 2) * 27}" y="${82 + Math.floor(i / 2) * 27}" width="14" height="14" fill="#ffe9a8"/>`).join("");
    } else if (type === "pg") {
      body = `<rect x="0" y="160" width="400" height="40" fill="#9aa5b1"/><rect x="140" y="70" width="120" height="95" fill="var(--primary)"/>` +
        Array.from({ length: 6 }, (_, i) => `<rect x="${155 + (i % 3) * 35}" y="${85 + Math.floor(i / 3) * 35}" width="20" height="20" fill="#ffe9a8"/>`).join("");
    } else {
      const wide = type === "villa";
      body = `<rect x="0" y="160" width="400" height="40" fill="#8bbf73"/>` +
        `<rect x="${wide ? 110 : 140}" y="100" width="${wide ? 180 : 120}" height="65" fill="#fffaf0"/>` +
        `<polygon points="${wide ? 95 : 125},102 200,${wide ? 50 : 55} ${wide ? 305 : 275},102" fill="var(--primary)"/>` +
        `<rect x="188" y="125" width="24" height="40" fill="var(--accent)"/>` +
        `<rect x="${wide ? 130 : 152}" y="118" width="22" height="20" fill="#bfe3ff"/><rect x="${wide ? 248 : 226}" y="118" width="22" height="20" fill="#bfe3ff"/>`;
    }
    return `<svg class="art" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="200" fill="${sky}"/><circle cx="${300 + (h % 60)}" cy="45" r="18" fill="#fff6c8"/>
      <path d="M0 130 L60 85 L110 115 L170 70 L240 120 L300 80 L360 110 L400 90 L400 200 L0 200Z" fill="${hill}" opacity=".7"/>
      ${body}</svg>`;
  }

  /* ---------- shortlist ---------- */
  const shortlist = () => store.get("kr_shortlist", []);
  function toggleShort(id) {
    const s = shortlist(); const i = s.indexOf(id);
    if (i >= 0) s.splice(i, 1); else s.push(id);
    store.set("kr_shortlist", s); return i < 0;
  }

  /* ---------- listing card ---------- */
  function card(l) {
    const isShort = shortlist().includes(l.id);
    const stateBadge = l.db && l.state !== "approved" ? `<span class="badge st-${l.state}">${t("st_" + l.state)}</span>` : "";
    const badges = [
      stateBadge,
      (l.sample && B()) ? `<span class="badge sample">${t("sample_badge")}</span>` : "",
      l.mine ? `<span class="badge mine">${l.db ? t("your_listing").replace(/\s*\(.*\)$/, "") : t("your_listing")}</span>` : "",
      l.featured ? `<span class="badge feat">${t("featured")}</span>` : "",
      (l.approval || []).includes("RERA") ? `<span class="badge">RERA</span>` : "",
      (l.approval || []).includes("DTCP") ? `<span class="badge">DTCP</span>` : "",
      (l.verified && !l.sample) ? `<span class="badge ok">✓ ${t("verified")}</span>` : "",
      l.postedBy === "dealer" ? (l.agent && l.agent.verify_status === "verified" ? `<span class="badge agent ok">✓ ${t("verified_agent")}</span>` : `<span class="badge agent">${t("agent_badge")}</span>`) : ""
    ].join("");
    const facts = [
      l.bhk ? `<span>🛏 ${l.bhk} ${t("bhk")}</span>` : "",
      sizeLine(l) ? `<span>📐 ${sizeLine(l)}</span>` : "",
      l.facing ? `<span>🧭 ${l.facing}</span>` : "",
      (l.water || []).length ? `<span>💧 ${t("w_" + l.water[0])}</span>` : "",
      l.roadFt ? `<span>🛣 ${l.roadFt} ft</span>` : ""
    ].join("");
    const photo = l.photos && l.photos[0] ? `<img src="${esc(l.photos[0])}" alt="" loading="lazy">` : art(l.type, l.id);
    return `<article class="card" data-id="${l.id}">
      <a class="card-media" href="property.html?id=${encodeURIComponent(l.id)}">${photo}<div class="badges">${badges}</div></a>
      <button class="heart ${isShort ? "on" : ""}" data-short="${l.id}" aria-label="${t("shortlist")}">♥</button>
      <div class="card-body">
        <div class="card-price"><strong>${money(l.price, l.purpose)}</strong>${l.purpose === "rent" ? `<small>${t("per_month")}</small>` : ""}<span class="rate">${rate(l)}</span></div>
        <a class="card-title" href="property.html?id=${encodeURIComponent(l.id)}">${esc(title(l))}</a>
        ${l.project ? `<div class="card-project">${esc(l.project)}</div>` : ""}
        <div class="facts">${facts}</div>
        <p class="card-desc">${esc(describe(l))}</p>
        <div class="card-foot">
          <span class="by">${l.agent && l.agent.business_name ? `<a href="agent.html?id=${encodeURIComponent(l.ownerId)}">${esc(l.agent.business_name)}</a>` : t("pb_" + l.postedBy)} · ${l.days ? l.days + t("days_ago") : t("today")}</span>
          <span class="acts"><a class="btn sm ghost" href="property.html?id=${encodeURIComponent(l.id)}#contact">${t("view_number")}</a>
          <a class="btn sm" href="property.html?id=${encodeURIComponent(l.id)}#contact">${t("contact")}</a></span>
        </div>
      </div>
    </article>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-short]"); if (!b) return;
    e.preventDefault(); const on = toggleShort(b.dataset.short); b.classList.toggle("on", on);
  });

  /* ---------- header ---------- */
  function accountHtml() {
    const be = B();
    if (be && be.user) {
      const name = esc((be.profile && be.profile.full_name) || (be.user.email || "").split("@")[0]);
      return `<div class="dd acct"><button class="dd-btn" type="button">👤 ${name} <span class="car">▾</span></button>
        <div class="dd-menu" style="right:0;left:auto"><a href="dashboard.html">${t("dashboard")}</a>${be.isAdmin() ? `<a href="admin.html">🛡 ${t("admin")}</a>` : ""}<a href="#" data-signout>${t("sign_out")}</a></div></div>`;
    }
    if (be) return `<a class="link login-btn" href="login.html?next=${encodeURIComponent(location.pathname.split("/").pop() + location.search)}" title="${t("login")}">👤 <span class="lbl">${t("login")}</span></a>`;
    return `<button type="button" class="link login-btn" title="${t("login")}">👤 <span class="lbl">${t("login")}</span></button>`;
  }
  function renderPreview() {
    if (!S.preview) return;
    let b = document.getElementById("preview-bar");
    if (!b) { b = document.createElement("div"); b.id = "preview-bar"; document.body.insertBefore(b, document.body.firstChild); }
    b.textContent = "🚧 " + t("preview_bar");
  }
  function renderHeader() {
    renderPreview();
    const el = document.getElementById("site-header"); if (!el) return;
    const dd = (label, items) => `<div class="dd"><button class="dd-btn" type="button">${t(label)} <span class="car">▾</span></button>
      <div class="dd-menu">${items.map(([href, k]) => `<a href="${href}">${t(k)}</a>`).join("")}</div></div>`;
    el.innerHTML = `<div class="hdr container">
      <a class="logo" href="index.html"><span class="logo-badge">${S.shortLogo}</span><span class="logo-text">${L(S.brand)}<small>${t("tagline_short")}</small></span></a>
      <button class="burger" type="button" aria-label="Menu">☰</button>
      <nav class="nav">
        ${dd("nav_buy", [["search.html?purpose=buy", "menu_buy_homes"], ["search.html?purpose=buy&type=plot", "menu_buy_plots"], ["search.html?purpose=buy&status=new", "menu_new_projects"], ["search.html?purpose=buy&type=commercial", "tile_comm_buy"]])}
        ${dd("nav_rent", [["search.html?purpose=rent", "menu_rent_homes"], ["search.html?purpose=rent&type=pg", "menu_pg"], ["search.html?purpose=rent&type=commercial", "menu_rent_commercial"]])}
        <a class="nav-link" href="search.html?purpose=buy&type=plot">${t("tab_plots")}</a>
        <a class="nav-link" href="post.html">${t("nav_sell")}</a>
        ${dd("nav_more", [["localities.html", "nav_localities"], ["tools.html", "nav_tools"], ["premium.html", "nav_premium"]])}
      </nav>
      <div class="hdr-right">
        <div class="langs"><button type="button" data-lang="en" class="${lang === "en" ? "on" : ""}">EN</button><button type="button" data-lang="ta" class="${lang === "ta" ? "on" : ""}">தமிழ்</button></div>
        ${accountHtml()}
        <a class="btn post-btn" href="post.html">${t("post_free")} <span class="free">${t("free")}</span></a>
      </div>
    </div>`;
    el.querySelector(".burger").onclick = () => el.classList.toggle("open");
    el.querySelectorAll(".dd-btn").forEach(b => b.onclick = () => {
      const d = b.parentElement, was = d.classList.contains("open");
      el.querySelectorAll(".dd").forEach(x => x.classList.remove("open"));
      if (!was) d.classList.add("open");
    });
    el.querySelectorAll("[data-lang]").forEach(b => b.onclick = () => setLang(b.dataset.lang));
    const lb = el.querySelector(".login-btn"); if (lb && !B()) lb.onclick = () => toast(t("login_soon"));
    const so = el.querySelector("[data-signout]"); if (so) so.onclick = (e) => { e.preventDefault(); B().signOut(); };
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".dd")) document.querySelectorAll(".dd.open").forEach(x => x.classList.remove("open"));
  });

  /* ---------- footer ---------- */
  function renderFooter() {
    const el = document.getElementById("site-footer"); if (!el) return;
    el.innerHTML = `<div class="container ftr">
      <div><a class="logo" href="index.html"><span class="logo-badge">${S.shortLogo}</span><span class="logo-text">${L(S.brand)}</span></a>
        <p><b>${t("tagline_full")}</b></p><p>${t("footer_about")}</p></div>
      <div><h4>${t("footer_explore")}</h4><a href="search.html?purpose=buy">${t("menu_buy_homes")}</a><a href="search.html?purpose=buy&type=plot">${t("menu_buy_plots")}</a><a href="search.html?purpose=rent">${t("menu_rent_homes")}</a><a href="post.html">${t("menu_post")}</a><a href="localities.html">${t("nav_localities")}</a></div>
      <div><h4>${t("nav_tools")}</h4><a href="tools.html#emi">${t("menu_emi")}</a><a href="tools.html#area">${t("menu_area")}</a><a href="tools.html#reg">${t("menu_regcost")}</a></div>
      <div><h4>${t("footer_company")}</h4><a href="premium.html">${t("nav_premium")}</a><a href="#" data-soon>${t("about")}</a><a href="mailto:${S.email}">${t("contact_us")}</a><a href="#" data-soon>${t("terms")}</a><a href="#" data-soon>${t("privacy")}</a>
        <p class="muted small">📞 ${S.phone}</p></div>
    </div>
    <div class="container ftr-bottom"><span>© ${new Date().getFullYear()} ${L(S.brand)}. ${t("rights")}</span>
      <span class="ftr-style">${t("theme")}: ${THEMES.map(x => `<button type="button" class="theme-dot ${x.id === theme ? "on" : ""}" data-theme="${x.id}" title="${L(x.name)}" style="--a:${x.sw[0]};--b:${x.sw[1]}"></button>`).join("")}</span></div>`;
    el.querySelectorAll(".theme-dot").forEach(b => b.onclick = () => setTheme(b.dataset.theme));
    el.querySelectorAll("[data-soon]").forEach(a => a.onclick = (e) => { e.preventDefault(); toast(t("phase_note")); });
  }

  /* ---------- toast ---------- */
  function toast(msg) {
    let tEl = document.querySelector(".toast");
    if (!tEl) { tEl = document.createElement("div"); tEl.className = "toast"; document.body.appendChild(tEl); }
    tEl.textContent = msg; tEl.classList.add("show");
    clearTimeout(tEl._t); tEl._t = setTimeout(() => tEl.classList.remove("show"), 4200);
  }

  const qs = (k) => new URLSearchParams(location.search).get(k);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  window.KR = { ready: Promise.resolve(), renderHeader, store, t, L, get lang() { return lang; }, setLang, setTheme, THEMES, money, num, trim, CENT, SQM, loc, locName, km,
    allListings, getListing, myListings, saveMyListings, title, rate, sizeLine, describe, art, card, shortlist, toast, qs, esc };

  document.addEventListener("DOMContentLoaded", () => { renderHeader(); renderFooter(); applyI18n(); });
  document.addEventListener("kr:auth", () => {
    renderHeader(); applyI18n(document.getElementById("site-header"));
    if (window.BACKEND && window.BACKEND.error) toast(t("backend_error"));
  });
})();
