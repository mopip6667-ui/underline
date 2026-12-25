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
