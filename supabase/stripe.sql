alter table public.profiles add column if not exists stripe_customer text;
grant select, update on public.profiles to service_role;
grant select on public.profiles to authenticated;
