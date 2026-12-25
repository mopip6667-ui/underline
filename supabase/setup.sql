-- Eerah accounts: run once in Supabase → SQL Editor → New query → Run. Safe to run again.

create table if not exists public.user_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  saved      jsonb not null default '[]'::jsonb,
  reads      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_data_shape check (jsonb_typeof(saved) = 'array' and jsonb_typeof(reads) = 'object'),
  constraint user_data_size  check (octet_length(saved::text) <= 262144 and octet_length(reads::text) <= 262144)
);

-- Each person can reach only their own row.
alter table public.user_data enable row level security;
revoke all on public.user_data from public, anon, authenticated;
grant select, insert, update on public.user_data to authenticated;

drop policy if exists "read own" on public.user_data;
drop policy if exists "add own" on public.user_data;
drop policy if exists "change own" on public.user_data;
create policy "read own"   on public.user_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own"    on public.user_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own" on public.user_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create or replace function public.touch_user_data() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists touch_user_data on public.user_data;
create trigger touch_user_data before insert or update on public.user_data for each row execute function public.touch_user_data();

-- "Delete account" in the app: removes the caller's own login and, through the link above, their data.
create or replace function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- Interests (which topics a person picked).
alter table public.user_data add column if not exists interests jsonb not null default '{}'::jsonb;
alter table public.user_data drop constraint if exists user_data_interests;
alter table public.user_data add constraint user_data_interests check (jsonb_typeof(interests) = 'object' and octet_length(interests::text) <= 8192);

-- Book requests. gutenberg_id is set when a free public-domain copy exists; empty means the person asked for a book that isn't free.
create table if not exists public.book_requests (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null check (length(title) between 1 and 300),
  author       text not null default '' check (length(author) <= 200),
  gutenberg_id integer check (gutenberg_id > 0),
  created_at   timestamptz not null default now(),
  unique (user_id, gutenberg_id)
);
create index if not exists book_requests_by_user on public.book_requests (user_id, created_at desc);
alter table public.book_requests enable row level security;
revoke all on public.book_requests from public, anon, authenticated;
grant select on public.book_requests to authenticated;
grant insert (title, author, gutenberg_id) on public.book_requests to authenticated;
drop policy if exists "read own requests" on public.book_requests;
drop policy if exists "add own requests" on public.book_requests;
create policy "read own requests" on public.book_requests for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own requests"  on public.book_requests for insert to authenticated with check ((select auth.uid()) = user_id);

-- Eerah Pro and the free plan. Full books are Pro; the free plan gets a few a month. Change the number here, then run this file again.
create or replace function public.free_books_per_month() returns integer language sql immutable set search_path = '' as $$ select 2 $$;

-- Who has Pro, and until when. People can see their own row; only you (or the payment system, later) can write here.
create table if not exists public.plans (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  pro_until timestamptz not null
);
-- Full books a free user has picked. They keep them.
create table if not exists public.book_unlocks (
  user_id    uuid not null references auth.users (id) on delete cascade,
  file       text not null check (file ~ '^[a-z0-9-]{1,120}[.]json$'),
  created_at timestamptz not null default now(),
  primary key (user_id, file)
);
alter table public.plans enable row level security;
alter table public.book_unlocks enable row level security;
revoke all on public.plans, public.book_unlocks from public, anon, authenticated;
grant select on public.plans, public.book_unlocks to authenticated;
drop policy if exists "read own plan" on public.plans;
drop policy if exists "read own unlocks" on public.book_unlocks;
create policy "read own plan"    on public.plans        for select to authenticated using ((select auth.uid()) = user_id);
create policy "read own unlocks" on public.book_unlocks for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.has_pro(who uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plans p where p.user_id = who and p.pro_until > now())
$$;
-- A free book someone asked for is held for them for 7 days. If it could not be added, the free book comes back after that.
create or replace function public.held_books(who uuid) returns table (file text, asked timestamptz) language sql stable security definer set search_path = '' as $$
  select 'pg-' || r.gutenberg_id || '.json', r.created_at from public.book_requests r
  where r.user_id = who and r.gutenberg_id is not null and r.created_at > now() - interval '7 days'
    and not exists (select 1 from public.book_unlocks u where u.user_id = who and u.file = 'pg-' || r.gutenberg_id || '.json')
$$;
create or replace function public.books_used(who uuid) returns integer language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.book_unlocks u where u.user_id = who and u.created_at >= date_trunc('month', now(), 'UTC'))::integer
       + (select count(*) from public.held_books(who) h where h.asked >= date_trunc('month', now(), 'UTC'))::integer
$$;
create or replace function public.my_plan() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not logged in'; end if;
  return jsonb_build_object(
    'pro_until', (select p.pro_until from public.plans p where p.user_id = me),
    'used', public.books_used(me), 'limit', public.free_books_per_month(),
    'files', coalesce((select jsonb_agg(u.file) from public.book_unlocks u where u.user_id = me), '[]'::jsonb),
    'reserved', coalesce((select jsonb_agg(h.file) from public.held_books(me) h), '[]'::jsonb));
end $$;
create or replace function public.unlock_book(book text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); asked_at timestamptz;
begin
  if me is null then raise exception 'not logged in'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if not public.has_pro(me) and not exists (select 1 from public.book_unlocks u where u.user_id = me and u.file = book) then
    select h.asked into asked_at from public.held_books(me) h where h.file = book;
    if asked_at is null and public.books_used(me) >= public.free_books_per_month() then raise exception 'free limit reached'; end if;
    insert into public.book_unlocks (user_id, file, created_at) values (me, book, coalesce(asked_at, now()));
  end if;
  return public.my_plan();
end $$;
revoke all on function public.has_pro(uuid), public.held_books(uuid), public.books_used(uuid), public.my_plan(), public.unlock_book(text) from public, anon, authenticated;
grant execute on function public.my_plan(), public.unlock_book(text) to authenticated;

create or replace function public.limit_book_requests() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if new.gutenberg_id is not null and not public.has_pro(new.user_id)
     and not exists (select 1 from public.book_requests r where r.user_id = new.user_id and r.gutenberg_id = new.gutenberg_id)
     and not exists (select 1 from public.book_unlocks u where u.user_id = new.user_id and u.file = 'pg-' || new.gutenberg_id || '.json')
     and public.books_used(new.user_id) >= public.free_books_per_month() then
    raise exception 'free limit reached';
  end if;
  if (select count(*) from public.book_requests r where r.user_id = new.user_id and r.created_at > now() - interval '1 day') >= 5 then
    raise exception 'request limit reached';
  end if;
  return new;
end $$;
drop trigger if exists limit_book_requests on public.book_requests;
create trigger limit_book_requests before insert on public.book_requests for each row execute function public.limit_book_requests();

-- For the GitHub job that adds free books. Returns catalogue numbers only: no people, no typed text.
create or replace function public.wanted_books() returns integer[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct gutenberg_id), '{}') from public.book_requests where gutenberg_id is not null
$$;
revoke all on function public.wanted_books() from public;
grant execute on function public.wanted_books() to anon, authenticated;
