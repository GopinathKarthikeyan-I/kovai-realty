# Connecting the database (Phase 2) — step by step

The site runs in **demo mode** until these steps are done: sample listings, and posts saved only in the visitor's browser.
After this, real people can sign in and post, you approve every post, and owner numbers are protected.

Time needed: about 30 minutes. Google sign-in (step 5) is optional and can come later.

---

## 1. Create the project (you do this — it's your account)

1. Sign up at **https://supabase.com** and click **New project**.
2. Name: `kovai-home-connect`. Region: **South Asia (Mumbai)**. Choose a strong database password and keep it in your password manager. **Never paste it in chat or in the repo.**
3. Wait about 2 minutes for the project to start.

## 2. Create the tables and security rules

1. Open **SQL Editor → New query**.
2. Paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. It should finish with "Success. No rows returned".
   The script is safe to run again later. It only adds what is missing.

## 3. Sign-in settings

**Authentication → URL Configuration**
- **Site URL:** `https://kovai.app`
- **Redirect URLs:** add all of these (Cloudflare serves `login.html` as `login`):
  - `https://kovai.app/login.html`
  - `https://kovai.app/login`
  - `https://www.kovai.app/login.html`
  - `https://www.kovai.app/login`

**Authentication → Emails → Magic Link** template: make sure the email shows the 6-digit code. Add this line to the template body:

```
Your Kovai Home Connect code: <b>{{ .Token }}</b>
```

The link in the email works too. The code is easier on phones.

> Supabase's built-in email sender has a low hourly limit and is meant for testing.
> Before launch, set up a free SMTP sender (e.g. Brevo or Resend) under **Authentication → Emails → SMTP Settings**.

## 4. Connect the website

1. Go to **Project Settings → API** and copy:
   - **Project URL** (looks like `https://abcdefgh.supabase.co`)
   - **anon public** key (a long text starting with `eyJ…`)
2. Put them in `assets/js/config.js`:
   ```js
   supabase: { url: "https://abcdefgh.supabase.co", anonKey: "eyJ..." },
   ```
   The anon key is meant to be public, and the security rules protect the data.
   **Never use the `service_role` key anywhere in this repo.**
3. Commit. Cloudflare Pages deploys kovai.app in about a minute.

## 5. Google sign-in (optional)

1. In **Google Cloud Console → APIs & Services → Credentials**, create an **OAuth client ID** (type: Web application).
   - Authorised redirect URI: `https://abcdefgh.supabase.co/auth/v1/callback` (your Project URL + `/auth/v1/callback`)
2. In Supabase, go to **Authentication → Providers → Google**. Turn it on and paste the Client ID and Client secret.

Until this is done, the "Continue with Google" button shows an error, and email sign-in works on its own.

## 6. Make yourself the admin

1. Open **https://kovai.app**, click **Login**, and sign in with your admin email once.
2. In **SQL Editor**, run (with your email):
   ```sql
   update public.profiles set role = 'admin', plan = 'premium'
     where id = (select id from auth.users where email = 'you@example.com');
   ```
3. Reload the site. Your account menu now shows **Admin**.

## 7. Keep the free project awake

Free Supabase projects pause after a week with no activity. A scheduled GitHub job in this repo pings the database every 3 days.

**GitHub repo → Settings → Secrets and variables → Actions → Variables → New repository variable**
- `SUPABASE_URL` = your Project URL
- `SUPABASE_ANON_KEY` = the anon public key

Then **Actions → Supabase keep-alive → Run workflow** once to check that it shows green.

---

## What the security rules guarantee

- **New posts:** every new post starts as **Pending**. Only the admin can approve, verify, feature or unpublish.
- **Edits:** if an owner edits a live post, it goes back to Pending for review.
- **Free plan:** allows 2 active posts and the 2 free poster designs. The database enforces this, not just the page.
- **Owner numbers:** these are kept in a separate protected table. Buyers must sign in to see one. Each reveal is logged, and a buyer can reveal at most 30 numbers a day.
- **Photos:** each user can upload only into their own photo folder. Photo links must point to this project's own storage.
- **Profiles:** users can't change their own role or plan.

These rules were tested on PostgreSQL 16 with the same Supabase setup: owner, admin, buyer and visitor roles.
