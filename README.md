# Kovai Home Connect — Coimbatore's direct property portal (Phase 1)

A property portal for **Coimbatore (Kovai)** with features modelled on big portals like 99acres: search tabs, filters, listing cards, property pages and free posting. It also adds Kovai-specific details that those portals miss.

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
- No build step: plain HTML, CSS and JavaScript, hosted free on GitHub Pages.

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

## Roadmap

- **Phase 2:** a real backend (e.g. Supabase) for login, public listings, photo uploads, admin approval of posts and enquiries delivered to the advertiser.
- **Phase 3:** premium or featured listings with payments, lead tracking and builder project pages.
