-- Parrainage. À exécuter APRÈS tokens.sql (peut être relancé).
begin;
alter table public.profiles add column if not exists stripe_customer text;
alter table public.profiles add column if not exists referred_by uuid references auth.users on delete set null;
alter table public.profiles add column if not exists referred_at timestamptz;
alter table public.token_ledger drop constraint if exists token_ledger_reason_check;
alter table public.token_ledger add constraint token_ledger_reason_check check (reason in ('signup','migration','usage','refund','pack','sub','parrainage'));

-- Rattache un compte récent, qui n'a jamais payé, à son parrain
create or replace function public.claim_referral(p_code text) returns boolean language plpgsql security definer set search_path = public as $$
declare parrain uuid;
begin
  if auth.uid() is null or p_code !~ '^[0-9a-f]{10}$' then return false; end if;
  select id into parrain from profiles where left(replace(id::text,'-',''),10) = p_code limit 1;
  if parrain is null or parrain = auth.uid() then return false; end if;
  if (select created_at from auth.users where id = auth.uid()) < now() - interval '7 days' then return false; end if;
  if exists (select 1 from token_ledger where user_id = auth.uid() and reason in ('pack','sub')) then return false; end if;
  update profiles set referred_by = parrain, referred_at = now() where id = auth.uid() and referred_by is null;
  return found;
end $$;

-- 20 % au parrain à chaque achat du filleul pendant 12 mois
create or replace function public.pay_referrer() returns trigger language plpgsql security definer set search_path = public as $$
declare parrain uuid;
begin
  select referred_by into parrain from profiles where id = new.user_id and referred_at > now() - interval '12 months';
  if parrain is not null then perform token_move(parrain, floor(new.delta * 0.2)::int, 'parrainage', 'parrain:' || new.ref); end if;
  return new;
end $$;
drop trigger if exists on_purchase on public.token_ledger;
create trigger on_purchase after insert on public.token_ledger for each row when (new.reason in ('pack','sub')) execute function public.pay_referrer();

create or replace function public.referral_stats() returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'friends', (select count(*) from profiles where referred_by = auth.uid()),
    'paying', (select count(distinct p.id) from profiles p join token_ledger l on l.user_id = p.id and l.reason in ('pack','sub') where p.referred_by = auth.uid()),
    'earned', (select coalesce(sum(delta),0) from token_ledger where user_id = auth.uid() and reason = 'parrainage'))
$$;

revoke execute on function public.claim_referral(text), public.referral_stats(), public.pay_referrer() from public, anon;
grant execute on function public.claim_referral(text), public.referral_stats() to authenticated;
commit;
