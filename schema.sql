-- Run in Supabase SQL Editor. This is the starting database schema.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'member' check (role in ('admin','member')),
  created_at timestamptz not null default now()
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  token_hash text not null unique,
  invited_by uuid references auth.users(id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.watch_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tmdb_id bigint not null,
  media_type text not null check (media_type in ('movie','tv')),
  progress_seconds integer not null default 0,
  updated_at timestamptz not null default now(),
  unique(user_id, tmdb_id, media_type)
);

alter table public.profiles enable row level security;
alter table public.invitations enable row level security;
alter table public.watch_progress enable row level security;

create policy "members read own profile" on public.profiles
for select using (auth.uid() = id);
create policy "members update own profile" on public.profiles
for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "members manage own progress" on public.watch_progress
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- IMPORTANT:
-- Create the first admin manually after signing up, from trusted SQL:
-- update public.profiles set role='admin' where id='YOUR_AUTH_USER_UUID';
-- Do not expose the Supabase service role key in browser code.
-- Invitation creation/acceptance endpoints and admin-only RLS policies must be added before public deployment.
