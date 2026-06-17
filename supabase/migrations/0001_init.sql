-- Personal CRM schema. Every table is scoped to a single user via `user_id`
-- and protected by row-level security so a user can only ever see their own rows.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, holds Google sync state.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  google_refresh_token text,
  contacts_sync_token text,
  calendar_id text default 'primary',
  last_contacts_sync_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- tags: reusable labels (seeded defaults + user-created custom tags).
-- ---------------------------------------------------------------------------
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  color text,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

-- ---------------------------------------------------------------------------
-- contacts: the core record.
-- ---------------------------------------------------------------------------
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  role text,
  company text,
  how_we_met text,
  email text,
  linkedin text,
  notes text,
  category text not null default 'business' check (category in ('personal', 'business')),
  status text default 'Active',
  last_contact_at date,
  follow_up_at date,
  google_resource_name text,
  google_etag text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists contacts_user_idx on public.contacts (user_id);
create index if not exists contacts_resource_idx on public.contacts (user_id, google_resource_name);

-- ---------------------------------------------------------------------------
-- contact_tags: many-to-many between contacts and tags.
-- ---------------------------------------------------------------------------
create table if not exists public.contact_tags (
  contact_id uuid not null references public.contacts (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (contact_id, tag_id)
);

-- ---------------------------------------------------------------------------
-- activities: timeline entries shown on the contact profile.
-- ---------------------------------------------------------------------------
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  title text not null,
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists activities_contact_idx on public.activities (contact_id);

-- ---------------------------------------------------------------------------
-- follow_ups: scheduled reminders, optionally linked to a Calendar event.
-- ---------------------------------------------------------------------------
create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid (),
  user_id uuid not null references auth.users (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  due_date date not null,
  title text not null,
  status text not null default 'pending' check (status in ('pending', 'done')),
  google_event_id text,
  created_at timestamptz not null default now()
);

create index if not exists follow_ups_user_idx on public.follow_ups (user_id);

-- ---------------------------------------------------------------------------
-- updated_at maintenance for contacts.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at ()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists contacts_set_updated_at on public.contacts;
create trigger contacts_set_updated_at
  before update on public.contacts
  for each row
  execute function public.set_updated_at ();

-- ---------------------------------------------------------------------------
-- Auto-provision a profile row + seed default tags when a user signs up.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;

  insert into public.tags (user_id, name)
  values
    (new.id, 'ML'),
    (new.id, 'Robotics'),
    (new.id, 'Recruiting'),
    (new.id, 'Research'),
    (new.id, 'Friend'),
    (new.id, 'Mentor')
  on conflict (user_id, name) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user ();

-- ---------------------------------------------------------------------------
-- Row-level security: a user can only access their own rows.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.tags enable row level security;
alter table public.contacts enable row level security;
alter table public.contact_tags enable row level security;
alter table public.activities enable row level security;
alter table public.follow_ups enable row level security;

create policy "profiles_owner" on public.profiles
  for all using (auth.uid () = id) with check (auth.uid () = id);

create policy "tags_owner" on public.tags
  for all using (auth.uid () = user_id) with check (auth.uid () = user_id);

create policy "contacts_owner" on public.contacts
  for all using (auth.uid () = user_id) with check (auth.uid () = user_id);

create policy "contact_tags_owner" on public.contact_tags
  for all using (auth.uid () = user_id) with check (auth.uid () = user_id);

create policy "activities_owner" on public.activities
  for all using (auth.uid () = user_id) with check (auth.uid () = user_id);

create policy "follow_ups_owner" on public.follow_ups
  for all using (auth.uid () = user_id) with check (auth.uid () = user_id);
