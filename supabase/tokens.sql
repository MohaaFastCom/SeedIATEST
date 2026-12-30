-- SeedAI : solde de tokens, ledger et serveurs « live ».
-- Idempotent (peut être relancé). Supabase > SQL Editor > coller tout > Run.
-- À exécuter AVANT de déployer le nouveau code.
begin;

-- ───────────── Profils et solde ─────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  free int not null default 1, pack int not null default 0,
  pro_used int not null default 0, pro_until timestamptz,
  marketing boolean not null default false, welcomed boolean not null default false
);
alter table public.profiles add column if not exists stripe_customer text;
alter table public.profiles add column if not exists tokens int not null default 100;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_tokens_positive' and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_tokens_positive check (tokens >= 0);
  end if;
end $$;
alter table public.profiles enable row level security;
drop policy if exists lecture on public.profiles;
create policy lecture on public.profiles for select using (auth.uid() = id);
grant select on public.profiles to authenticated;
grant select, insert, update on public.profiles to service_role;

-- ───────────── Ledger : une ligne par mouvement, ref unique = jamais deux fois ─────────────
create table if not exists public.token_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  delta int not null,
  balance_after int not null,
  reason text not null check (reason in ('signup', 'migration', 'usage', 'refund', 'pack', 'sub')),
  ref text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists token_ledger_user_idx on public.token_ledger (user_id, created_at desc);
alter table public.token_ledger enable row level security;
drop policy if exists lecture_ledger on public.token_ledger;
create policy lecture_ledger on public.token_ledger for select to authenticated using (auth.uid() = user_id);
grant select on public.token_ledger to authenticated, service_role;

-- Seul point d'écriture du solde. false = déjà appliqué (ref connue) ou solde insuffisant.
create or replace function public.token_move(p_uid uuid, p_delta int, p_reason text, p_ref text)
returns boolean language plpgsql security definer set search_path = public as $$
declare bal int;
begin
  select tokens into bal from profiles where id = p_uid for update;
  if not found then raise exception 'Profil introuvable : %', p_uid; end if;
  if exists (select 1 from token_ledger where ref = p_ref) then return false; end if;
  if bal + p_delta < 0 then return false; end if;
  update profiles set tokens = bal + p_delta where id = p_uid;
  insert into token_ledger (user_id, delta, balance_after, reason, ref) values (p_uid, p_delta, bal + p_delta, p_reason, p_ref);
  return true;
end $$;

-- Rend les tokens d'une tâche, seulement si elle a été débitée, et une seule fois.
create or replace function public.token_refund(p_task uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare l token_ledger;
begin
  select * into l from token_ledger where ref = 'usage:' || p_task;
  if not found then return false; end if;
  return token_move(l.user_id, -l.delta, 'refund', 'refund:' || p_task);
end $$;

revoke execute on function public.token_move(uuid, int, text, text), public.token_refund(uuid) from public, anon, authenticated;
grant execute on function public.token_move(uuid, int, text, text), public.token_refund(uuid) to service_role;

-- Nouveau compte : 100 tokens offerts, tracés dans le ledger
create or replace function public.new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, marketing, tokens)
    values (new.id, coalesce(new.raw_user_meta_data->>'marketing' = 'true', false), 100) on conflict (id) do nothing;
  insert into token_ledger (user_id, delta, balance_after, reason, ref)
    values (new.id, 100, 100, 'signup', 'signup:' || new.id) on conflict (ref) do nothing;
  return new;
end $$;
drop trigger if exists on_new_user on auth.users;
create trigger on_new_user after insert on auth.users for each row execute function public.new_user();

-- ───────────── Serveurs : un nom suffit, l'ancien « pack » devient facultatif ─────────────
create table if not exists public.servers (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
  pack jsonb, edits int not null default 0, created_at timestamptz not null default now()
);
alter table public.servers add column if not exists name text;
alter table public.servers alter column pack drop not null;
update public.servers set name = left(coalesce(nullif(trim(pack->>'projectName'), ''), 'Mon serveur'), 40) where name is null;
alter table public.servers alter column name set default 'Mon serveur';
alter table public.servers alter column name set not null;
alter table public.servers enable row level security;
drop policy if exists lecture_serveurs on public.servers;
create policy lecture_serveurs on public.servers for select to authenticated using (auth.uid() = user_id);
grant select on public.servers to authenticated;
grant select, insert, update on public.servers to service_role;

create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade,
  code text unique, token_hash text unique, created_at timestamptz not null default now(), seen_at timestamptz
);
create table if not exists public.live_tasks (
  id uuid primary key default gen_random_uuid(), session_id uuid not null references public.live_sessions on delete cascade,
  user_id uuid not null, prompt text, plan jsonb not null, status text not null default 'pending',
  results jsonb not null default '[]', created_at timestamptz not null default now()
);
alter table public.live_sessions add column if not exists server_id uuid references public.servers on delete cascade;
create index if not exists live_sessions_server_idx on public.live_sessions (server_id, created_at desc);
create index if not exists live_tasks_session_idx on public.live_tasks (session_id, created_at desc);
alter table public.live_sessions enable row level security;
alter table public.live_tasks enable row level security;
grant select, insert, update, delete on public.live_sessions, public.live_tasks to service_role;

-- ───────────── Reprise des anciens comptes (une seule fois, même si le fichier est relancé) ─────────────
create table if not exists public.app_migrations (name text primary key, done_at timestamptz not null default now());
alter table public.app_migrations enable row level security;

do $$
declare r record;
begin
  insert into public.app_migrations (name) values ('tokens_v1') on conflict do nothing;
  if not found then return; end if;
  insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;
  insert into public.token_ledger (user_id, delta, balance_after, reason, ref)
    select id, tokens, tokens, 'signup', 'signup:' || id from public.profiles on conflict (ref) do nothing;
  -- Ancien Pack Serveur : 1 crédit serveur restant = 100 tokens
  for r in select id, pack from public.profiles where pack > 0 loop
    perform public.token_move(r.id, r.pack * 100, 'migration', 'migration:pack:' || r.id);
  end loop;
  -- Abonnés Pro en cours : 1 500 tokens pour la période déjà payée
  for r in select id from public.profiles where pro_until > now() loop
    perform public.token_move(r.id, 1500, 'migration', 'migration:pro:' || r.id);
  end loop;
end $$;

commit;
