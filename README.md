# Kovai Home Connect — Coimbatore's direct property portal (Phase 1)

A property portal for **Coimbatore (Kovai)** with features modelled on big portals like 99acres: search tabs, filters, listing cards, property pages and free posting. It also adds Kovai-specific details that those portals miss.

> **Live site: https://kovai.app**, hosted free on Cloudflare Pages. Every push to `main` deploys automatically.
> The old GitHub Pages address forwards to kovai.app.
>
> Brand and core content come from [kovai.app](https://kovai.app/) (Kovai Home Connect). Brand settings live in `assets/js/config.js`.
> **All listings, prices and phone numbers are sample data** for the demo.

## Pages

| Page | File | What it does |
|---|---|---|
| Home | `index.html` | Search tabs (Buy / Rent / Plots / New Projects / Commercial / PG), locality suggestions, "use my location", featured listings, popular localities, browse by budget |
| Search results | `search.html` | 99acres-style filters plus Kovai ones (DTCP / RERA, Siruvani / borewell water, plot cents, road width, facing), quick chips, sorting, grid or list view, shareable URLs |
| Property details | `property.html?id=…` | **WhatsApp poster generator** (4 templates, 1080×1350 PNG, download or share), the owner's WhatsApp number hidden until the buyer taps, gallery, price per cent or per sq.ft, "Kovai checks", map, distance to the airport, junction and IT parks, EMI, WhatsApp contact, similar properties |
| Post property | `post.html` | **Quick post** (six fields, about 60 seconds) or a **detailed** 5-step form. Both take the owner's WhatsApp number and a poster template. **Phase 1 saves only in the visitor's browser** |
| Premium | `premium.html` | Free (2 posts, 2 poster templates) vs Premium ₹499/mo (all 4 templates, unlimited posts, featured). Upgrades go through the admin's WhatsApp for now |
| Locality guide | `localities.html` | 20 localities with zones, ratings, indicative ₹/cent and ₹/sq.ft, plus a detail page with map |
| Tools | `tools.html` | EMI calculator, cents ↔ sq.ft ↔ acre ↔ ground converter, Tamil Nadu stamp duty and registration estimate |

## Features

- **English / தமிழ்** toggle in the header. All text is in `assets/js/i18n.js`.
- **3 switchable styles** (dots in the header). They're defined in `assets/css/style.css`:
  - `classic`: Kovai Classic (blue + saffron)
  - `ghats`: Western Ghats (green + gold)
  - `heritage`: Kovai Heritage (terracotta + cream, serif headings)
  Set the default in `config.js` → `defaultTheme`.
- Mobile-first layout with a collapsible menu and a filter drawer.
- No build step: plain HTML, CSS and JavaScript, hosted free on Cloudflare Pages.

## File layout

```
index.html  search.html  property.html  post.html  localities.html  tools.html
assets/css/style.css        all styles + 3 themes
assets/js/config.js         brand name, contacts, defaults  ← edit this
assets/js/i18n.js           English + Tamil text
assets/js/data.js           sample localities + listings
assets/js/app.js            header, footer, language, themes, listing cards
assets/js/poster.js         WhatsApp poster templates (Classic, Modern Minimal, Premium Commercial, Premium Luxury)
assets/js/<page>.js         one script per page
```

## Run locally

Open `index.html` in a browser, or serve the folder:

```
python -m http.server 8000
```

## Phase 2: accounts and database (Supabase)

The site switches from demo mode to real accounts as soon as `assets/js/config.js` has the Supabase URL and key. See **[SETUP-SUPABASE.md](SETUP-SUPABASE.md)**.

| Page | What it does |
|---|---|
| `login.html` | Google sign-in or a 6-digit email code, then name and WhatsApp on first sign-in |
| `post.html` | Posts save to the database with photos and start as **Pending** |
| `dashboard.html` | My listings with status and any rejection reason, mark as sold, delete, enquiries, profile |
| `admin.html` | Admin only: approve, approve + verify, reject with a reason, verify / feature, sold; reports; set users to Premium |
| `property.html` | The owner's number is revealed only to signed-in buyers (logged), and enquiries go to the owner |

**Agents and brokers:** at sign-up people choose **Owner** or **Agent**, and only the admin can change it later.
- Agents fill in an agent profile (business, TN RERA no., areas, logo), and get a public page at `agent.html?id=…`.
- The admin verifies the RERA number on rera.tn.gov.in, which gives the agent a **✓ Verified Agent** badge.
- Agent listings are always labelled Agent, need an "owner has authorised me" tick, and rank after owner listings.
- Leads (enquiries + who viewed the number) appear in the dashboard. Plans: owners 2 free posts, agents 3, Owner Premium ₹499 and Agent Pro ₹799 unlimited (limits in the `plan_limits` table).
- The admin page also flags possible duplicate listings.

Database setup is in `supabase/schema.sql`. A keep-alive job is in `.github/workflows/keepalive.yml`.

## Roadmap

- **Phase 2 (built, waiting for the Supabase project):** login, real posting with photos, admin approval, owner dashboard, protected owner numbers and enquiries.
- **Phase 2b:** edit a listing, report a listing, email alerts for new enquiries, privacy policy page and consent checkbox.
- **Phase 3:** premium or featured listings with payments, lead tracking and builder project pages.
