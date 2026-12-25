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

create or replace function public.limit_book_requests() returns trigger language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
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
