/* =========================================================
   BACKEND (Supabase) — login, listings, photos, admin.
   If SITE.supabase.url is empty the site stays in demo mode:
   sample listings + posts saved only in this browser.
   ========================================================= */
(function () {
  const cfg = (window.SITE && SITE.supabase) || {};
  const B = window.BACKEND = {
    enabled: !!(cfg.url && cfg.anonKey),
    client: null, user: null, profile: null,
    live: [], mine: [], error: null, agents: {}, myAgent: null, limits: []
  };
  if (!B.enabled) { KR.ready = Promise.resolve(); return; }

  const SDK = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js";
  const DAY = 86400000;
  const num = (v) => (v == null ? undefined : Number(v));

  const PHOTO_RE = /^https:\/\/[a-z0-9.-]+\/storage\/v1\/object\/public\/listing-photos\/[0-9a-f-]{36}\/[A-Za-z0-9_.-]+$/;
  const only = (arr, allowed) => (arr || []).filter(x => allowed.includes(x));
  // database row  →  object the pages already understand
  function fromRow(r) {
    const contact = Array.isArray(r.contact) ? r.contact[0] : r.contact;
    return {
      id: r.code, uuid: r.id, db: true, state: r.status, rejectReason: r.reject_reason,
      mine: !!(B.user && r.owner_id === B.user.id), ownerId: r.owner_id,
      owner: r.owner || null, ownerWa: contact ? contact.whatsapp : undefined,
      purpose: r.purpose, type: r.type, postedBy: r.posted_by, locality: r.locality,
      heading: r.heading || undefined, project: r.project || undefined, address: r.address || undefined,
      price: Number(r.price), bhk: num(r.bhk), baths: num(r.baths), areaSqft: num(r.area_sqft), plotCents: num(r.plot_cents),
      facing: r.facing || undefined, roadFt: num(r.road_ft), soil: r.soil || undefined, status: r.possession,
      furnishing: r.furnishing || undefined, approval: only(r.approval, ["DTCP", "RERA"]), water: only(r.water, ["siruvani", "borewell", "corporation"]),
      amenities: only(r.amenities, ["gated", "parking", "power", "lift", "park", "security", "club", "vastu", "compound", "ebline"]),
      notes: r.notes || undefined, photos: (r.photos || []).filter(u => PHOTO_RE.test(u)), template: r.template, lat: r.lat, lng: r.lng,
      verified: r.verified, featured: r.featured, createdAt: r.created_at, ownerAuthorised: r.owner_authorised,
      agent: r.posted_by === "dealer" ? (B.agents[r.owner_id] || null) : null,
      days: Math.max(0, Math.floor((Date.now() - new Date(r.created_at).getTime()) / DAY))
    };
  }
  // object from the post form  →  database row
  function toRow(l) {
    const row = {
      purpose: l.purpose, type: l.type, posted_by: l.postedBy || "owner", locality: l.locality,
      heading: l.heading || null, project: l.project || null, address: l.address || null, price: l.price,
      bhk: l.bhk ?? null, baths: l.baths ?? null, area_sqft: l.areaSqft ?? null, plot_cents: l.plotCents ?? null,
      facing: l.facing || null, road_ft: l.roadFt ?? null, soil: l.soil || null, possession: l.status || "ready",
      furnishing: l.furnishing || null, approval: l.approval || [], water: l.water || [], amenities: l.amenities || [],
      notes: l.notes || null, template: l.template || "classic", lat: l.lat ?? null, lng: l.lng ?? null,
      owner_authorised: !!l.ownerAuthorised
    };
    return row;
  }
  function friendly(err) {
    const m = (err && (err.message || err.error_description)) || String(err);
    if (m.includes("FREE_LIMIT")) return KR.t("free_limit");
    if (m.includes("PREMIUM_TEMPLATE")) return KR.t("err_premium_tpl");
    if (m.includes("REVEAL_LIMIT")) return KR.t("err_reveal_limit");
    if (m.includes("LOGIN_REQUIRED")) return KR.t("login_needed");
    if (m.includes("AUTH_REQUIRED")) return KR.t("auth_required");
    if (m.includes("AGENTS_ONLY")) return KR.t("agents_only");
    if (/fetch|network/i.test(m)) return KR.t("err_network");
    return m;
  }
  B.friendly = friendly;

  function loadSdk() {
    return new Promise((res, rej) => {
      if (window.supabase && window.supabase.createClient) return res();
      const s = document.createElement("script"); s.src = SDK; s.onload = res; s.onerror = () => rej(new Error("network"));
      document.head.appendChild(s);
    });
  }

  async function refreshProfile() {
    const { data } = await B.client.auth.getSession();
    B.user = data.session ? data.session.user : null;
    B.profile = null;
    if (B.user) {
      const r = await B.client.from("profiles").select("*").eq("id", B.user.id).maybeSingle();
      B.profile = r.data || { id: B.user.id, role: "user", plan: "free" };
    }
  }
  const SEL = "*, contact:listing_contacts(whatsapp)";
  async function loadAgents(userIds) {
    const ids = [...new Set(userIds)].filter(id => id && !B.agents[id]);
    if (!ids.length) return;
    const r = await B.client.from("agent_profiles").select("user_id, business_name, verify_status, rera_no, areas, logo_url").in("user_id", ids);
    (r.data || []).forEach(a => { B.agents[a.user_id] = a; });
  }
  B.loadAgents = loadAgents;
  async function loadListings() {
    const live = await B.client.from("listings").select("*").eq("status", "approved").order("created_at", { ascending: false }).limit(1000);
    if (live.error) throw live.error;
    await loadAgents(live.data.filter(r => r.posted_by === "dealer").map(r => r.owner_id));
    B.live = live.data.map(fromRow);
    B.mine = [];
    if (!B.limits.length) { const lim = await B.client.from("plan_limits").select("*"); B.limits = lim.data || []; }
    if (B.user) {
      const ag = await B.client.from("agent_profiles").select("*").eq("user_id", B.user.id).maybeSingle();
      B.myAgent = ag.data || null; if (B.myAgent) B.agents[B.user.id] = B.myAgent;
      const mine = await B.client.from("listings").select(SEL).eq("owner_id", B.user.id).order("created_at", { ascending: false });
      if (!mine.error) B.mine = mine.data.map(fromRow);
    }
  }

  // Never leave the page blank: if the server is slow or down, carry on
  // after 6 seconds with sample listings and a notice.
  const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error("network timeout")), ms));
  KR.ready = (async () => {
    try {
      await Promise.race([(async () => {
        await loadSdk();
        B.client = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, detectSessionInUrl: true } });
        await refreshProfile();
        await loadListings();
      })(), timeout(6000)]);
    } catch (e) {
      B.error = friendly(e); console.error("Backend:", e);
      if (!B.profile && B.user) B.profile = { id: B.user.id, role: "user", plan: "free" };
    }
    document.dispatchEvent(new Event("kr:auth"));
  })();

  /* ---------- auth ---------- */
  const here = (page) => new URL(page, location.href).href;
  B.signInGoogle = (next) => B.client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: here("login.html?next=" + encodeURIComponent(next || "index.html")) } });
  B.sendEmailCode = (email, next) => B.client.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: here("login.html?next=" + encodeURIComponent(next || "index.html")) } });
  B.verifyEmailCode = async (email, token) => { const r = await B.client.auth.verifyOtp({ email, token, type: "email" }); if (!r.error) { await refreshProfile(); await loadListings(); } return r; };
  B.signOut = async () => { await B.client.auth.signOut(); location.href = "index.html"; };
  B.saveProfile = async (fields) => {
    const r = await B.client.from("profiles").update(fields).eq("id", B.user.id).select().single();
    if (!r.error) B.profile = r.data; return r;
  };
  B.reload = async () => { await refreshProfile(); await loadListings(); };

  /* ---------- listings ---------- */
  B.fetchOne = async (code) => {
    const r = await B.client.from("listings").select("*").eq("code", code).maybeSingle();
    return r.data ? fromRow(r.data) : null;
  };
  function dataUrlToBlob(u) {
    const [head, body] = u.split(","); const mime = head.match(/:(.*?);/)[1];
    const bin = atob(body); const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  B.createListing = async (l) => {
    if (!B.user) throw new Error("LOGIN_REQUIRED");
    const urls = [];
    for (let i = 0; i < (l.photos || []).length; i++) {
      const path = B.user.id + "/" + Date.now().toString(36) + "-" + i + ".jpg";
      const up = await B.client.storage.from("listing-photos").upload(path, dataUrlToBlob(l.photos[i]), { contentType: "image/jpeg", upsert: false });
      if (up.error) throw up.error;
      urls.push(B.client.storage.from("listing-photos").getPublicUrl(path).data.publicUrl);
    }
    const row = Object.assign(toRow(l), { photos: urls });
    const ins = await B.client.from("listings").insert(row).select().single();
    if (ins.error) throw ins.error;
    if (l.ownerWa) {
      const c = await B.client.from("listing_contacts").insert({ listing_id: ins.data.id, whatsapp: l.ownerWa });
      if (c.error) throw c.error;
      if (!B.profile.whatsapp) await B.saveProfile({ whatsapp: l.ownerWa });
    }
    await loadListings();
    return fromRow(ins.data);
  };
  B.markSold = (uuid) => B.client.from("listings").update({ status: "sold" }).eq("id", uuid);
  B.deleteListing = (uuid) => B.client.from("listings").delete().eq("id", uuid);
  B.revealContact = async (uuid) => {
    const r = await B.client.rpc("reveal_contact", { p_listing: uuid });
    if (r.error) throw r.error; return r.data;
  };
  B.sendEnquiry = (uuid, name, phone, message) =>
    B.client.from("enquiries").insert({ listing_id: uuid, name, phone, message: message || null });
  B.myEnquiries = async () => {
    const r = await B.client.from("enquiries").select("*, listing:listings!inner(code, owner_id, heading, type, locality, bhk, purpose)").eq("listing.owner_id", B.user.id).order("created_at", { ascending: false }).limit(200);
    return r.data || [];
  };

  /* ---------- accounts and agents ---------- */
  B.accountType = () => (B.profile && B.profile.account_type) || "owner";
  B.isAgent = () => B.accountType() === "agent";
  B.maxActive = () => {
    const row = B.limits.find(x => x.account_type === B.accountType() && x.plan === ((B.profile && B.profile.plan) || "free"));
    return row ? row.max_active : (B.isAgent() ? SITE.plans.agentFreePosts : SITE.plans.freePosts);
  };
  B.premiumTemplates = () => {
    const row = B.limits.find(x => x.account_type === B.accountType() && x.plan === ((B.profile && B.profile.plan) || "free"));
    return row ? row.premium_templates : (B.profile && B.profile.plan === "premium");
  };
  B.uploadImage = async (dataUrl, name) => {
    const path = B.user.id + "/" + name + "-" + Date.now().toString(36) + ".jpg";
    const up = await B.client.storage.from("listing-photos").upload(path, dataUrlToBlob(dataUrl), { contentType: "image/jpeg", upsert: false });
    if (up.error) throw up.error;
    return B.client.storage.from("listing-photos").getPublicUrl(path).data.publicUrl;
  };
  B.saveAgentProfile = async (fields) => {
    const row = Object.assign({ user_id: B.user.id }, fields);
    const r = await B.client.from("agent_profiles").upsert(row, { onConflict: "user_id" }).select().single();
    if (!r.error) { B.myAgent = r.data; B.agents[B.user.id] = r.data; }
    return r;
  };
  B.fetchAgent = async (userId) => {
    const a = await B.client.from("agent_profiles").select("*").eq("user_id", userId).maybeSingle();
    if (!a.data) return null;
    B.agents[userId] = a.data;
    const l = await B.client.from("listings").select("*").eq("owner_id", userId).eq("status", "approved").order("created_at", { ascending: false });
    return { card: a.data, listings: (l.data || []).map(fromRow) };
  };
  B.myLeads = async () => { const r = await B.client.rpc("my_leads"); return r.data || []; };

  /* ---------- admin ---------- */
  B.isAdmin = () => !!(B.profile && B.profile.role === "admin");
  B.adminListings = async (status) => {
    const r = await B.client.from("listings").select(SEL + ", owner:profiles(full_name, whatsapp, plan, account_type)").eq("status", status).order("created_at", { ascending: status !== "pending" ? false : true }).limit(500);
    if (r.error) throw r.error;
    await loadAgents(r.data.filter(x => x.posted_by === "dealer").map(x => x.owner_id));
    return r.data.map(fromRow);
  };
  B.adminCounts = async () => {
    const out = {};
    for (const s of ["pending", "approved", "rejected", "sold"]) {
      const r = await B.client.from("listings").select("id", { count: "exact", head: true }).eq("status", s);
      out[s] = r.count || 0;
    }
    const rep = await B.client.from("reports").select("id", { count: "exact", head: true }).eq("resolved", false);
    out.reports = rep.count || 0;
    const ag = await B.client.from("agent_profiles").select("user_id", { count: "exact", head: true }).eq("verify_status", "pending");
    out.agents = ag.count || 0;
    return out;
  };
  B.adminUpdate = (uuid, fields) => B.client.from("listings").update(fields).eq("id", uuid);
  B.adminUsers = async () => { const r = await B.client.from("profiles").select("*").order("created_at", { ascending: false }).limit(500); return r.data || []; };
  B.adminSetPlan = (id, plan) => B.client.from("profiles").update({ plan }).eq("id", id);
  B.adminAgents = async () => {
    const r = await B.client.from("agent_profiles").select("*, profile:profiles(full_name, whatsapp, plan, account_type)").order("updated_at", { ascending: false }).limit(500);
    return r.data || [];
  };
  B.adminVerifyAgent = (userId, status, reason) => B.client.from("agent_profiles").update({ verify_status: status, reject_reason: reason || null }).eq("user_id", userId);
  B.adminSetAccountType = (id, type) => B.client.from("profiles").update({ account_type: type }).eq("id", id);
  B.adminDuplicates = async () => { const r = await B.client.rpc("admin_possible_duplicates"); return r.data || []; };
  B.adminReports = async () => { const r = await B.client.from("reports").select("*, listing:listings(code, heading, type, locality, bhk, purpose)").eq("resolved", false).order("created_at", { ascending: false }); return r.data || []; };
  B.resolveReport = (id) => B.client.from("reports").update({ resolved: true }).eq("id", id);
})();
