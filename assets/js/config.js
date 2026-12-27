/* =========================================================
   SITE CONFIG — change the brand here, and it updates everywhere.
   ========================================================= */
window.SITE = {
  brand:   { en: "Kovai Home Connect", ta: "கோவை ஹோம் கனெக்ட்" },
  shortLogo: "KH",                         // letters shown in the logo badge
  tagline: {
    en: "Coimbatore's direct property portal",
    ta: "கோயம்புத்தூரின் நேரடி சொத்து தளம்"
  },
  // Sample contact details (dummy) — replace before going live
  phone:    "+91 90000 00000",
  whatsapp: "919000000000",
  email:    "hello@example.com",

  // Shows the "Preview — launching soon" bar on every page. Set to false at launch.
  preview: true,
  // Locality average prices / ratings in data.js are placeholders. Turn on only after real figures are added.
  showLocalityStats: false,

  // Default look: "classic" | "ghats" | "heritage"
  defaultTheme: "classic",
  // Default language: "en" | "ta"
  defaultLang:  "en",

  // Tamil Nadu registration cost defaults (estimate only — verify current rates)
  stampDutyPct:   7,
  registrationPct: 2,

  // Supabase (Phase 2). Leave empty for demo mode.
  // Paste the Project URL and the *anon public* key from
  // Supabase → Project Settings → API. Never put the service_role key here.
  supabase: { url: "", anonKey: "" },
  // Sample listings stay visible until this many real listings are live
  showSamplesUntil: 10,

  // Plans (Premium page). Free users get the first two poster templates.
  // (the real limits live in the plan_limits table; these are for the pages)
  plans: { freePosts: 2, freeTemplates: 2, premiumPrice: 499, agentFreePosts: 3, agentPrice: 799 }
};
