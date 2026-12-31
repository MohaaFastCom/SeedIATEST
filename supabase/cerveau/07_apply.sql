-- Applique la base de connaissances (relançable). Exécuter après 01 à 06.

-- Reprend les anciennes fiches de conception, si elles existent
do $do$
begin
  if to_regclass('public.mc_knowledge') is not null then
    insert into public.mc_knowledge_chunks (slug, topic, always, content, tags)
    select slug, 'conception', always, content, keywords from public.mc_knowledge
    on conflict (slug) do update set content = excluded.content, always = excluded.always, tags = excluded.tags;
  end if;
end $do$;

-- Un seul appel du site : le dossier utile à la demande
create or replace function public.mc_context(q text, server_version text default '1.21.11')
returns jsonb language sql stable as $$
  with ver as (select * from public.mc_version_for(coalesce(server_version, '1.21.11'))),
  mots as (select regexp_split_to_array(lower(q), '[^[:alnum:]]+') as w),
  quete as (select nullif(replace(plainto_tsquery('french', q)::text, '&', '|'), '')::tsquery as t),
  modes as (
    select g.* from public.mc_gamemodes g, quete
    where g.search @@ quete.t order by ts_rank(g.search, quete.t) desc limit 3),
  plans as (
    select b.name, b.structure_type, b.theme, b.width, b.height, b.depth, b.relief, b.primitives, b.build_notes
    from public.mc_map_blueprints b, quete
    where to_tsvector('french', b.name || ' ' || b.structure_type || ' ' || b.theme || ' ' || public.mc_join(b.tags)) @@ quete.t
    order by ts_rank(to_tsvector('french', b.name || ' ' || b.theme || ' ' || public.mc_join(b.tags)), quete.t) desc limit 3),
  plugins as (
    select p.name, p.role, p.depends, p.commands, m.plugin_branch as branch, m.verified
    from public.mc_plugins p
    join public.mc_plugin_version_matrix m on m.plugin_slug = p.slug and (select ord from ver) between m.ord_from and m.ord_to
    cross join mots
    where p.slug = any (mots.w) or lower(p.name) in (select lower(x) from modes, unnest(modes.plugins) as x)
      or to_tsvector('french', p.role || ' ' || p.category) @@ (select t from quete)
    order by (p.slug = any (mots.w)) desc limit 6),
  commandes as (
    select c.command, c.args, c.permission, c.native_support, c.fallback
    from public.mc_commands_systems c, mots
    where c.command = any (mots.w) or c.aliases && mots.w limit 8),
  interfaces as (
    select u.ui_type, u.intent, u.structure, u.adapt_rules
    from public.mc_ui_templates u, quete, mots
    where u.ui_type = any (mots.w) or ('menu' = any (mots.w) and u.ui_type = 'gui')
      or to_tsvector('french', u.intent || ' ' || replace(u.slug, '-', ' ')) @@ quete.t limit 4),
  profils as (
    select r.slug, r.gamerules, r.protections from public.mc_world_rules_profiles r, mots
    where r.slug = any (mots.w) or r.slug in (select slug from modes) or (r.slug = 'lobby' and 'hub' = any (mots.w)) limit 3)
  select jsonb_build_object(
    'version', (select to_jsonb(ver) - 'notes' from ver),
    'modes', (select coalesce(jsonb_agg(to_jsonb(modes) - 'search'), '[]') from modes),
    'plans', (select coalesce(jsonb_agg(plans), '[]') from plans),
    'plugins', (select coalesce(jsonb_agg(plugins), '[]') from plugins),
    'commandes', (select coalesce(jsonb_agg(commandes), '[]') from commandes),
    'interfaces', (select coalesce(jsonb_agg(interfaces), '[]') from interfaces),
    'profils', (select coalesce(jsonb_agg(profils), '[]') from profils),
    'fiches', (select coalesce(jsonb_agg(f.content), '[]') from public.mc_search(q, (select ord from ver), 6) f))
$$;
revoke execute on function public.mc_context(text, text) from public, anon, authenticated;
grant execute on function public.mc_context(text, text) to service_role;
notify pgrst, 'reload schema';

-- Contrôle
select c->'version'->>'version' as version, jsonb_array_length(c->'modes') as modes, jsonb_array_length(c->'plans') as plans
from (select public.mc_context('crée un serveur bedwars avec un lobby et une commande kit') as c) t;
