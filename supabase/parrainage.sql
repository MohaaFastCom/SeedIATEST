-- À exécuter après tokens.sql (relançable)
alter table profiles add column if not exists ref_code text unique default substr(md5(gen_random_uuid()::text),1,8);
alter table profiles add column if not exists referred_by uuid references auth.users on delete set null;
alter table profiles add column if not exists referred_at timestamptz;
alter table token_ledger drop constraint if exists token_ledger_reason_check;
alter table token_ledger add constraint token_ledger_reason_check check (reason in ('signup','migration','usage','refund','pack','sub','referral'));

create or replace function claim_referral(p_code text) returns void language sql security definer set search_path=public as $$
  update profiles p set referred_by=r.id, referred_at=now() from profiles r, auth.users u
  where p.id=auth.uid() and u.id=p.id and u.created_at>now()-interval '7 days'
    and r.ref_code=p_code and r.id<>p.id and p.referred_by is null;
$$;

-- 10 % de chaque achat du filleul, pendant 12 mois
create or replace function referral_bonus() returns trigger language plpgsql security definer set search_path=public as $$
declare parrain uuid;
begin
  select referred_by into parrain from profiles where id=new.user_id and referred_at>now()-interval '12 months';
  if parrain is not null then perform token_move(parrain, new.delta/10, 'referral', 'referral:'||new.user_id||':'||new.ref); end if;
  return new;
end $$;
drop trigger if exists on_purchase on token_ledger;
create trigger on_purchase after insert on token_ledger for each row when (new.reason in ('pack','sub')) execute function referral_bonus();

create or replace function referral_stats() returns json language sql security definer set search_path=public as $$
  select json_build_object('code',(select ref_code from profiles where id=auth.uid()),
    'signups',(select count(*) from profiles where referred_by=auth.uid()),
    'paying',(select count(distinct split_part(ref,':',2)) from token_ledger where user_id=auth.uid() and reason='referral'),
    'earned',(select coalesce(sum(delta),0) from token_ledger where user_id=auth.uid() and reason='referral'));
$$;
revoke execute on function claim_referral(text), referral_stats(), referral_bonus() from public, anon;
grant execute on function claim_referral(text), referral_stats() to authenticated;
