-- ============================================================================
-- GiftLoop — initial schema
-- Run once in the Supabase SQL editor (or `supabase db push`).
-- Every table is protected by RLS; the anon key can only ever reach a row
-- that belongs to the signed-in user, or a card that was explicitly shared.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- profiles --
create table if not exists public.profiles (
  id                          uuid primary key references auth.users(id) on delete cascade,
  email                       text,
  display_name                text,
  avatar_url                  text,
  avatar_kind                 text check (avatar_kind in ('memoji', 'upload')),
  plan                        text not null default 'free' check (plan in ('free', 'plus', 'studio')),
  cards_generated_this_month  int  not null default 0,
  quota_period                date not null default date_trunc('month', now())::date,
  stripe_customer_id          text,
  created_at                  timestamptz not null default now()
);

-- Mint a profile the moment someone signs up, so the app never has to
-- special-case "logged in but no row yet".
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------- friends --
create table if not exists public.friends (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references public.profiles(id) on delete cascade,
  name           text not null,
  category       text not null default 'Friend',
  mbti           text,
  fun_facts      text,
  birthday       date not null,
  budget         numeric(10,2),
  phone          text,
  email          text,
  avatar_url     text,
  -- Set when the friend accepts an invite and captures their own memoji.
  linked_user_id uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists friends_owner_idx on public.friends (owner_id);
-- Upcoming-birthday queries sort on month/day, never on the birth year.
create index if not exists friends_bday_idx
  on public.friends (owner_id, (extract(month from birthday)), (extract(day from birthday)));

-- ------------------------------------------------------------------- cards --
create table if not exists public.cards (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null references public.profiles(id) on delete cascade,
  friend_id          uuid references public.friends(id) on delete set null,
  slug               text not null unique,
  recipient_name     text not null,
  message            text not null,
  color_start        text not null default '#1E3D33',
  color_end          text not null default '#BC5F3C',
  emoji              text not null default '🎁',
  avatar_url         text,
  hero_image_url     text,
  decorations        jsonb not null default '[]'::jsonb,
  gift               jsonb,
  gift_delay_seconds int not null default 9,
  view_count         int not null default 0,
  created_at         timestamptz not null default now()
);

create index if not exists cards_owner_idx on public.cards (owner_id, created_at desc);
create index if not exists cards_slug_idx  on public.cards (slug);

-- -------------------------------------------------------------- card notes --
-- The "say anything" guestbook on a shared card.
create table if not exists public.card_notes (
  id             uuid primary key default gen_random_uuid(),
  card_id        uuid not null references public.cards(id) on delete cascade,
  author_name    text not null,
  author_user_id uuid references public.profiles(id) on delete set null,
  body           text not null check (char_length(body) between 1 and 600),
  created_at     timestamptz not null default now()
);

create index if not exists card_notes_card_idx on public.card_notes (card_id, created_at);

-- ---------------------------------------------------------- gallery items --
-- A gift the signed-in user RECEIVED. Front of the tile is the gift;
-- back is an AI-generated soft-style illustration.
create table if not exists public.gallery_items (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references public.profiles(id) on delete cascade,
  card_id        uuid references public.cards(id) on delete set null,
  from_name      text not null,
  gift_title     text not null,
  gift_note      text,
  gift_url       text,
  received_on    date not null default current_date,
  back_image_url text,
  back_prompt    text,
  created_at     timestamptz not null default now()
);

create index if not exists gallery_owner_idx on public.gallery_items (owner_id, received_on desc);
-- Saving the same card twice from the gallery prompt is a no-op, not a duplicate tile.
-- Deliberately NOT a partial index: ON CONFLICT (owner_id, card_id) can only
-- infer a partial index if the statement repeats its WHERE clause, and the
-- upsert in /api/gallery does not. Postgres treats NULLs as distinct here, so
-- rows added by hand with no card still coexist freely.
create unique index if not exists gallery_owner_card_uniq
  on public.gallery_items (owner_id, card_id);

-- ----------------------------------------------------------------- invites --
create table if not exists public.invites (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.profiles(id) on delete cascade,
  friend_id  uuid references public.friends(id) on delete cascade,
  token      text not null unique,
  status     text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);

create index if not exists invites_owner_idx on public.invites (owner_id, created_at desc);

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.profiles      enable row level security;
alter table public.friends       enable row level security;
alter table public.cards         enable row level security;
alter table public.card_notes    enable row level security;
alter table public.gallery_items enable row level security;
alter table public.invites       enable row level security;

-- profiles: you read and write only your own row.
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select using (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert with check (auth.uid() = id);

-- friends / gallery_items / invites: plain owner-scoped CRUD.
drop policy if exists friends_owner_all on public.friends;
create policy friends_owner_all on public.friends
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists gallery_owner_all on public.gallery_items;
create policy gallery_owner_all on public.gallery_items
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists invites_owner_all on public.invites;
create policy invites_owner_all on public.invites
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- cards: the owner manages them. Public reads by slug are deliberately NOT a
-- policy here — an anon policy on `cards` would let anyone enumerate the table.
-- The share page fetches through the service role, which filters by exact slug.
drop policy if exists cards_owner_all on public.cards;
create policy cards_owner_all on public.cards
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- card_notes: the card owner reads every note on their own cards.
-- Writes from visitors go through the service role after slug validation.
drop policy if exists card_notes_owner_select on public.card_notes;
create policy card_notes_owner_select on public.card_notes
  for select using (
    exists (select 1 from public.cards c where c.id = card_id and c.owner_id = auth.uid())
  );

-- ============================================================================
-- Storage
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true), ('card-art', 'card-art', true)
on conflict (id) do nothing;

-- Anyone can view (these URLs are embedded in shared cards);
-- only the owning user can write, and only inside their own uid/ prefix.
drop policy if exists "public read avatars" on storage.objects;
create policy "public read avatars" on storage.objects
  for select using (bucket_id in ('avatars', 'card-art'));

drop policy if exists "user writes own avatar" on storage.objects;
create policy "user writes own avatar" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('avatars', 'card-art')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "user updates own avatar" on storage.objects;
create policy "user updates own avatar" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('avatars', 'card-art')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "user deletes own avatar" on storage.objects;
create policy "user deletes own avatar" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('avatars', 'card-art')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
