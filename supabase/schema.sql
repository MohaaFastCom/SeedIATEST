create table profiles (
  id uuid primary key references auth.users on delete cascade,
  free int not null default 1, pack int not null default 0,
  pro_used int not null default 0, pro_until timestamptz,
  marketing boolean not null default false, welcomed boolean not null default false
);
create table paiements (id text primary key);
alter table profiles enable row level security;
alter table paiements enable row level security;
create policy lecture on profiles for select using (auth.uid() = id);

create function new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into profiles (id, marketing) values (new.id, coalesce(new.raw_user_meta_data->>'marketing' = 'true', false)); return new; end $$;
create trigger on_new_user after insert on auth.users for each row execute function new_user();

create function consume_credit(uid uuid) returns text language plpgsql security definer set search_path = public as $$
declare p profiles;
begin
  select * into p from profiles where id = uid for update;
  if p.pro_until > now() and p.pro_used < 20 then update profiles set pro_used = pro_used + 1 where id = uid; return 'pro';
  elsif p.pack > 0 then update profiles set pack = pack - 1 where id = uid; return 'pack';
  elsif p.free > 0 then update profiles set free = free - 1 where id = uid; return 'free';
  end if;
  return null;
end $$;

create function refund_credit(uid uuid, source text) returns void language sql security definer set search_path = public as $$
  update profiles set free = free + (source = 'free')::int, pack = pack + (source = 'pack')::int, pro_used = pro_used - (source = 'pro')::int where id = uid;
$$;

create function grant_plan(uid uuid, plan text, payment text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into paiements values (payment) on conflict do nothing;
  if not found then return false; end if;
  if plan = 'pack' then update profiles set pack = pack + 5 where id = uid;
  else update profiles set pro_used = 0, pro_until = now() + interval '1 month' where id = uid; end if;
  return true;
end $$;

revoke execute on function consume_credit(uuid), refund_credit(uuid, text), grant_plan(uuid, text, text) from public, anon, authenticated;
grant execute on function consume_credit(uuid), refund_credit(uuid, text), grant_plan(uuid, text, text) to service_role;

-- Dashboard : serveurs sauvegardés (écriture réservée à l'API)
create table if not exists public.servers (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete cascade, pack jsonb not null, edits int not null default 0, created_at timestamptz not null default now());
alter table public.servers enable row level security;
drop policy if exists lecture_serveurs on public.servers;
create policy lecture_serveurs on public.servers for select to authenticated using (auth.uid() = user_id);
grant select on public.servers to authenticated;
grant select, insert, update on public.servers to service_role;
