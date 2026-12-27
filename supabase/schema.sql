-- =====================================================================
-- Kovai Home Connect — Supabase database setup (Phase 2)
-- Run this once in Supabase: Dashboard → SQL Editor → New query → Run.
-- Safe to re-run: it only creates what is missing and replaces functions,
-- triggers and policies.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. PROFILES — one row per signed-in user
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 80),
  whatsapp    text check (whatsapp ~ '^[6-9][0-9]{9}$'),
  role        text not null default 'user'  check (role in ('user', 'admin')),
  plan        text not null default 'free'  check (plan in ('free', 'premium')),
  created_at  timestamptz not null default now()
);
-- Owner or agent, chosen once at sign-up (builder accounts arrive in Phase 3)
alter table public.profiles add column if not exists account_type text
  check (account_type in ('owner', 'agent', 'builder'));

-- Create a profile automatically when someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 80))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helpers used by the security rules
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.my_plan()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select plan from public.profiles where id = auth.uid()), 'free');
$$;

create or replace function public.my_account_type()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select account_type from public.profiles where id = auth.uid()), 'owner');
$$;

-- Users may edit their name and number, never their role or plan
-- (Rules apply to requests from the website. The SQL editor and the
--  service role are trusted and skip them, so you can fix data by hand.)
create or replace function public.guard_profile()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user not in ('anon', 'authenticated') then return new; end if;
  if not public.is_admin() then
    new.role := old.role;
    new.plan := old.plan;
    new.id   := old.id;
    -- account type can be chosen once (owner or agent); after that only the admin changes it
    if old.account_type is not null or new.account_type = 'builder' then
      new.account_type := old.account_type;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

-- Photos must be files in this project's own photo bucket
create or replace function public.valid_photo_urls(urls text[])
returns boolean language sql immutable as $$
  select coalesce(bool_and(u ~ '^https://[a-z0-9.-]+/storage/v1/object/public/listing-photos/[0-9a-f-]{36}/[A-Za-z0-9_.-]+$'), true)
  from unnest(urls) as u;
$$;

-- ---------------------------------------------------------------------
-- 2. LISTINGS
-- status: pending → approved (live) / rejected;  approved → sold
-- ---------------------------------------------------------------------
create table if not exists public.listings (
  id            uuid primary key default gen_random_uuid(),
  code          text unique not null default ('KH' || upper(substr(md5(gen_random_uuid()::text), 1, 7))),
  owner_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'sold')),
  reject_reason text check (char_length(reject_reason) <= 300),
  verified      boolean not null default false,
  featured      boolean not null default false,

  purpose       text not null check (purpose in ('buy', 'rent')),
  type          text not null check (type in ('plot', 'house', 'villa', 'apartment', 'commercial', 'pg', 'farm')),
  posted_by     text not null default 'owner' check (posted_by in ('owner', 'dealer', 'builder')),
  locality      text not null check (locality ~ '^[a-z0-9-]{2,40}$'),
  heading       text check (char_length(heading) <= 90),
  project       text check (char_length(project) <= 80),
  address       text check (char_length(address) <= 120),
  price         bigint not null check (price between 1000 and 100000000000),
  bhk           smallint check (bhk between 0 and 20),
  baths         smallint check (baths between 0 and 20),
  area_sqft     numeric(10, 2) check (area_sqft > 0),
  plot_cents    numeric(10, 2) check (plot_cents > 0),
  facing        text check (facing in ('N', 'E', 'S', 'W', 'NE', 'NW', 'SE', 'SW')),
  road_ft       smallint check (road_ft between 0 and 300),
  soil          text check (soil in ('red', 'black', 'mixed')),
  possession    text not null default 'ready' check (possession in ('ready', 'under', 'new')),
  furnishing    text check (furnishing in ('unfurnished', 'semi', 'full')),
  approval      text[] not null default '{}' check (approval <@ array['DTCP', 'RERA']),
  water         text[] not null default '{}' check (water <@ array['siruvani', 'borewell', 'corporation']),
  amenities     text[] not null default '{}' check (amenities <@ array['gated', 'parking', 'power', 'lift', 'park', 'security', 'club', 'vastu', 'compound', 'ebline']),
  notes         text check (char_length(notes) <= 400),
  photos        text[] not null default '{}' check (cardinality(photos) <= 8 and public.valid_photo_urls(photos)),
  template      text not null default 'classic' check (template in ('classic', 'modern', 'commercial', 'luxury')),
  lat           double precision,
  lng           double precision,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  approved_at   timestamptz
);
alter table public.listings add column if not exists owner_authorised boolean not null default false;
create index if not exists listings_status_idx on public.listings (status, created_at desc);
create index if not exists listings_owner_idx  on public.listings (owner_id);

-- How many active posts each kind of account may have, and whether the
-- premium poster designs are included. Change these rows to change the plans.
create table if not exists public.plan_limits (
  account_type      text not null check (account_type in ('owner', 'agent', 'builder')),
  plan              text not null check (plan in ('free', 'premium')),
  max_active        int,               -- null = unlimited
  premium_templates boolean not null default false,
  primary key (account_type, plan)
);
insert into public.plan_limits values
  ('owner', 'free', 2, false), ('owner', 'premium', null, true),
  ('agent', 'free', 3, false), ('agent', 'premium', null, true),
  ('builder', 'free', 3, false), ('builder', 'premium', null, true)
on conflict (account_type, plan) do nothing;
alter table public.plan_limits enable row level security;
drop policy if exists "plan limits read" on public.plan_limits;
create policy "plan limits read" on public.plan_limits for select using (true);
grant select on public.plan_limits to anon, authenticated;

-- Rules owners cannot bypass: new posts wait for approval, only admins
-- verify/feature/approve, any content edit sends a live post back for review,
-- and the Free plan allows 2 active posts and the 2 free poster designs.
create or replace function public.guard_listing()
returns trigger language plpgsql set search_path = public as $$
declare
  active_count int;
  limit_n int;
  content_changed boolean;
begin
  new.updated_at := now();
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    if new.status = 'approved' and (tg_op = 'INSERT' or old.status <> 'approved') then
      new.approved_at := now();
    end if;
    return new;
  end if;

  -- the label comes from the account, so an agent can never appear as an owner
  new.posted_by := case public.my_account_type() when 'agent' then 'dealer' when 'builder' then 'builder' else 'owner' end;
  if new.posted_by <> 'owner' and not new.owner_authorised then
    raise exception 'AUTH_REQUIRED: confirm the owner has authorised this listing' using errcode = 'P0001';
  end if;

  if tg_op = 'INSERT' then
    new.owner_id := auth.uid();
    new.status := 'pending';
    new.verified := false;
    new.featured := false;
    new.reject_reason := null;
    new.approved_at := null;
    select max_active into limit_n from public.plan_limits
      where account_type = public.my_account_type() and plan = public.my_plan();
    if limit_n is not null then
      select count(*) into active_count from public.listings
        where owner_id = auth.uid() and status in ('pending', 'approved');
      if active_count >= limit_n then
        raise exception 'FREE_LIMIT: your plan allows % active posts', limit_n using errcode = 'P0001';
      end if;
    end if;
  else
    new.id := old.id; new.code := old.code; new.owner_id := old.owner_id;
    new.verified := old.verified; new.featured := old.featured;
    new.created_at := old.created_at; new.approved_at := old.approved_at;
    new.reject_reason := old.reject_reason;
    content_changed := (to_jsonb(new) - array['status', 'updated_at', 'reject_reason'])
                    <> (to_jsonb(old) - array['status', 'updated_at', 'reject_reason']);
    if new.status <> old.status and not (new.status = 'sold' and old.status = 'approved') then
      new.status := old.status;               -- owners may only mark a live post as sold
    end if;
    if content_changed and old.status in ('approved', 'rejected') then
      new.status := 'pending';                -- edited posts go back for review
      new.reject_reason := null;
    end if;
  end if;

  if new.template in ('commercial', 'luxury') and not coalesce((select premium_templates from public.plan_limits
       where account_type = public.my_account_type() and plan = public.my_plan()), false) then
    raise exception 'PREMIUM_TEMPLATE: this poster design needs the Premium plan' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists guard_listing on public.listings;
create trigger guard_listing before insert or update on public.listings
  for each row execute function public.guard_listing();

-- ---------------------------------------------------------------------
-- 3. OWNER CONTACT — kept apart so the public can never read it directly
-- ---------------------------------------------------------------------
create table if not exists public.listing_contacts (
  listing_id uuid primary key references public.listings (id) on delete cascade,
  whatsapp   text not null check (whatsapp ~ '^[6-9][0-9]{9}$')
);

create table if not exists public.contact_reveals (
  id         bigint generated always as identity primary key,
  listing_id uuid not null references public.listings (id) on delete cascade,
  viewer_id  uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists contact_reveals_viewer_idx on public.contact_reveals (viewer_id, created_at);

-- Signed-in buyers call this to see the number; every reveal is logged
-- and each buyer can reveal at most 30 numbers a day.
create or replace function public.reveal_contact(p_listing uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  num text;
  today_count int;
begin
  if auth.uid() is null then
    raise exception 'LOGIN_REQUIRED' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.listings where id = p_listing and status in ('approved', 'sold')) then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  select count(*) into today_count from public.contact_reveals
    where viewer_id = auth.uid() and created_at > now() - interval '1 day';
  if today_count >= 30 then
    raise exception 'REVEAL_LIMIT' using errcode = 'P0001';
  end if;
  select whatsapp into num from public.listing_contacts where listing_id = p_listing;
  insert into public.contact_reveals (listing_id, viewer_id) values (p_listing, auth.uid());
  return num;
end $$;

-- ---------------------------------------------------------------------
-- 4. ENQUIRIES and REPORTS (screens arrive in the next stage)
-- ---------------------------------------------------------------------
create table if not exists public.enquiries (
  id         bigint generated always as identity primary key,
  listing_id uuid not null references public.listings (id) on delete cascade,
  sender_id  uuid references public.profiles (id) on delete set null default auth.uid(),
  name       text not null check (char_length(name) between 1 and 80),
  phone      text not null check (phone ~ '^[6-9][0-9]{9}$'),
  message    text check (char_length(message) <= 500),
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id          bigint generated always as identity primary key,
  listing_id  uuid not null references public.listings (id) on delete cascade,
  reporter_id uuid references public.profiles (id) on delete set null default auth.uid(),
  reason      text not null check (reason in ('sold', 'duplicate', 'fake', 'wrong_info', 'other')),
  details     text check (char_length(details) <= 300),
  resolved    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. SECURITY RULES (row level security)
-- ---------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.listings         enable row level security;
alter table public.listing_contacts enable row level security;
alter table public.contact_reveals  enable row level security;
alter table public.enquiries        enable row level security;
alter table public.reports          enable row level security;

-- profiles: you see and edit your own; admins see all
drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles update" on public.profiles;
create policy "profiles read"   on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles update" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- listings: everyone sees live and sold posts; owners see their own; admins see all
drop policy if exists "listings read"   on public.listings;
drop policy if exists "listings insert" on public.listings;
drop policy if exists "listings update" on public.listings;
drop policy if exists "listings delete" on public.listings;
create policy "listings read"   on public.listings for select using (status in ('approved', 'sold') or owner_id = auth.uid() or public.is_admin());
create policy "listings insert" on public.listings for insert to authenticated with check (owner_id = auth.uid());
create policy "listings update" on public.listings for update to authenticated using (owner_id = auth.uid() or public.is_admin());
create policy "listings delete" on public.listings for delete to authenticated using (owner_id = auth.uid() or public.is_admin());

-- contacts: only the owner and admins; buyers go through reveal_contact()
drop policy if exists "contacts owner" on public.listing_contacts;
create policy "contacts owner" on public.listing_contacts for all to authenticated
  using (public.is_admin() or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));

-- reveals: owners see who asked about their posts; admins see all
drop policy if exists "reveals read" on public.contact_reveals;
create policy "reveals read" on public.contact_reveals for select to authenticated
  using (public.is_admin() or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));

-- enquiries: anyone may send one for a live post; the owner and admins read them
drop policy if exists "enquiries insert" on public.enquiries;
drop policy if exists "enquiries read"   on public.enquiries;
create policy "enquiries insert" on public.enquiries for insert
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.status = 'approved')
              and (sender_id is null or sender_id = auth.uid()));
create policy "enquiries read" on public.enquiries for select to authenticated
  using (public.is_admin() or sender_id = auth.uid() or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));

-- reports: signed-in users report; admins read and resolve
drop policy if exists "reports insert" on public.reports;
drop policy if exists "reports admin"  on public.reports;
create policy "reports insert" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "reports admin"  on public.reports for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Table permissions for the website's roles (row rules above still apply)
grant usage on schema public to anon, authenticated;
grant select on public.listings to anon, authenticated;
grant insert, update, delete on public.listings to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.listing_contacts to authenticated;
grant select on public.contact_reveals to authenticated;
grant insert on public.enquiries to anon, authenticated;
grant select on public.enquiries to authenticated;
grant select, insert, update on public.reports to authenticated;
grant usage on all sequences in schema public to anon, authenticated;
revoke execute on function public.reveal_contact(uuid) from public, anon;
grant execute on function public.reveal_contact(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 5b. AGENT PROFILES — public business card; admin verifies the RERA number
-- ---------------------------------------------------------------------
create table if not exists public.agent_profiles (
  user_id        uuid primary key references public.profiles (id) on delete cascade default auth.uid(),
  business_name  text not null check (char_length(business_name) between 2 and 80),
  rera_no        text check (char_length(rera_no) <= 40),
  office_address text check (char_length(office_address) <= 160),
  areas          text[] not null default '{}' check (cardinality(areas) <= 25),
  about          text check (char_length(about) <= 500),
  logo_url       text check (logo_url is null or public.valid_photo_urls(array[logo_url])),
  verify_status  text not null default 'none' check (verify_status in ('none', 'pending', 'verified', 'rejected')),
  reject_reason  text check (char_length(reject_reason) <= 300),
  verified_at    timestamptz,
  updated_at     timestamptz not null default now()
);

-- Agents edit their card; adding or changing the RERA number asks the admin to
-- verify it again. Only the admin can mark an agent verified.
create or replace function public.guard_agent_profile()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    if new.verify_status = 'verified' and (tg_op = 'INSERT' or old.verify_status <> 'verified') then new.verified_at := now(); end if;
    return new;
  end if;
  if public.my_account_type() <> 'agent' then
    raise exception 'AGENTS_ONLY' using errcode = 'P0001';
  end if;
  new.user_id := auth.uid();
  if tg_op = 'UPDATE' and new.rera_no is not distinct from old.rera_no then
    new.verify_status := old.verify_status; new.verified_at := old.verified_at; new.reject_reason := old.reject_reason;
  else
    new.verify_status := case when coalesce(new.rera_no, '') = '' then 'none' else 'pending' end;
    new.verified_at := null; new.reject_reason := null;
  end if;
  return new;
end $$;
drop trigger if exists guard_agent_profile on public.agent_profiles;
create trigger guard_agent_profile before insert or update on public.agent_profiles
  for each row execute function public.guard_agent_profile();

alter table public.agent_profiles enable row level security;
drop policy if exists "agents read"   on public.agent_profiles;
drop policy if exists "agents insert" on public.agent_profiles;
drop policy if exists "agents update" on public.agent_profiles;
drop policy if exists "agents delete" on public.agent_profiles;
create policy "agents read"   on public.agent_profiles for select using (true);
create policy "agents insert" on public.agent_profiles for insert to authenticated with check (user_id = auth.uid());
create policy "agents update" on public.agent_profiles for update to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "agents delete" on public.agent_profiles for delete to authenticated using (user_id = auth.uid() or public.is_admin());
grant select on public.agent_profiles to anon, authenticated;
grant insert, update, delete on public.agent_profiles to authenticated;

-- My leads: enquiries plus "who viewed my number" for my own listings.
-- A buyer's name and WhatsApp are shown to the owner or agent they contacted.
create or replace function public.my_leads()
returns table (kind text, listing_code text, listing_id uuid, name text, phone text, message text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select 'enquiry', l.code, l.id, e.name, e.phone, e.message, e.created_at
    from public.enquiries e join public.listings l on l.id = e.listing_id
   where l.owner_id = auth.uid()
  union all
  select 'reveal', l.code, l.id, p.full_name, p.whatsapp, null, r.created_at
    from public.contact_reveals r join public.listings l on l.id = r.listing_id
    left join public.profiles p on p.id = r.viewer_id
   where l.owner_id = auth.uid()
  order by 7 desc
  limit 500;
$$;
revoke execute on function public.my_leads() from public, anon;
grant execute on function public.my_leads() to authenticated;

-- Admin: listings that look like the same property posted twice
-- (same locality and type, price and size within 5%)
create or replace function public.admin_possible_duplicates()
returns table (a_code text, a_status text, a_owner text, b_code text, b_status text, b_owner text, locality text, type text, a_price bigint, b_price bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'ADMIN_ONLY' using errcode = 'P0001'; end if;
  return query
  select a.code, a.status, pa.full_name, b.code, b.status, pb.full_name, a.locality, a.type, a.price, b.price
    from public.listings a
    join public.listings b on a.id < b.id and a.locality = b.locality and a.type = b.type and a.purpose = b.purpose and a.bhk is not distinct from b.bhk
    left join public.profiles pa on pa.id = a.owner_id
    left join public.profiles pb on pb.id = b.owner_id
   where a.status in ('pending', 'approved') and b.status in ('pending', 'approved')
     and abs(a.price - b.price) <= 0.05 * greatest(a.price, b.price)
     and (coalesce(a.plot_cents, 0) = 0 or coalesce(b.plot_cents, 0) = 0 or abs(a.plot_cents - b.plot_cents) <= 0.05 * greatest(a.plot_cents, b.plot_cents))
     and (coalesce(a.area_sqft, 0) = 0 or coalesce(b.area_sqft, 0) = 0 or abs(a.area_sqft - b.area_sqft) <= 0.05 * greatest(a.area_sqft, b.area_sqft))
   order by a.created_at desc
   limit 200;
end $$;
revoke execute on function public.admin_possible_duplicates() from public, anon;
grant execute on function public.admin_possible_duplicates() to authenticated;

-- ---------------------------------------------------------------------
-- 6. PHOTO STORAGE — public bucket; each user uploads only into their own folder
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 2097152, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/webp', 'image/png'];

drop policy if exists "photos read"   on storage.objects;
drop policy if exists "photos upload" on storage.objects;
drop policy if exists "photos delete" on storage.objects;
create policy "photos read"   on storage.objects for select using (bucket_id = 'listing-photos');
create policy "photos upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------------------------------------------------------------------
-- 7. KEEP-ALIVE — a tiny public function the scheduled GitHub job calls
-- ---------------------------------------------------------------------
create or replace function public.ping()
returns text language sql stable as $$ select 'ok'::text $$;
grant execute on function public.ping() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 8. MAKE YOURSELF ADMIN — run once after your first sign-in on the site
--    (replace the email with your admin email)
-- ---------------------------------------------------------------------
-- update public.profiles set role = 'admin', plan = 'premium'
--   where id = (select id from auth.users where email = 'you@example.com');
