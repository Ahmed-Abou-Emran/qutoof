-- Qutoof reader: one private row per reader per state document (same keys as the Claude version).
create table if not exists public.progress (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  doc        text        not null check (doc ~ '^(meta|rv|tm|p[12]-\d\d-(rs|n|h))$'),
  data       jsonb       not null check (pg_column_size(data) < 400000),
  updated_at timestamptz not null default now(),
  primary key (user_id, doc)
);

alter table public.progress enable row level security;

drop policy if exists "read own"   on public.progress;
drop policy if exists "insert own" on public.progress;
drop policy if exists "update own" on public.progress;
drop policy if exists "delete own" on public.progress;
create policy "read own"   on public.progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own" on public.progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own" on public.progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own" on public.progress for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.progress from anon, public;
grant select, insert, update, delete on public.progress to authenticated;

create or replace function public.progress_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists progress_touch on public.progress;
create trigger progress_touch before update on public.progress for each row execute function public.progress_touch();
