-- Run once in the SQL Editor of a new Supabase project.
begin;
create table if not exists public.rl_workspaces (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  payload text not null check (octet_length(payload) <= 5242880
    and jsonb_typeof(payload::jsonb) = 'object'
    and (payload::jsonb) ? 'projects'
    and jsonb_typeof(payload::jsonb -> 'projects') = 'array')
);

alter table public.rl_workspaces enable row level security;
revoke all on public.rl_workspaces from public, anon, authenticated;
grant select, insert on public.rl_workspaces to authenticated;
grant update (payload, revision) on public.rl_workspaces to authenticated;

drop policy if exists workspace_owner on public.rl_workspaces;
create policy workspace_owner on public.rl_workspaces
  for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
commit;
