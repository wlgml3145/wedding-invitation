-- Run in Supabase SQL Editor after creating the host account.
-- Host account UUID is tied to the invited account in Authentication > Users.
create extension if not exists pgcrypto;

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 60),
  attending boolean not null,
  guest_count smallint not null default 0 check (guest_count between 0 and 3),
  message text not null default '' check (char_length(message) <= 500),
  consent boolean not null check (consent = true),
  created_at timestamptz not null default now()
);

alter table public.rsvps enable row level security;
revoke all on public.rsvps from anon, authenticated;
grant insert on public.rsvps to anon, authenticated;
grant select, delete on public.rsvps to authenticated;

drop policy if exists "Guests can submit RSVP" on public.rsvps;
create policy "Guests can submit RSVP"
  on public.rsvps for insert to anon, authenticated
  with check (consent = true);

drop policy if exists "Only host can view RSVP" on public.rsvps;
create policy "Only host can view RSVP"
  on public.rsvps for select to authenticated
  using (auth.uid() = '9a52927c-6eb2-4f59-8bc7-bdd56303dcb6'::uuid);

drop policy if exists "Only host can delete RSVP" on public.rsvps;
create policy "Only host can delete RSVP"
  on public.rsvps for delete to authenticated
  using (auth.uid() = '9a52927c-6eb2-4f59-8bc7-bdd56303dcb6'::uuid);

-- No public update policy is created. Anonymous visitors cannot select or delete rows.
