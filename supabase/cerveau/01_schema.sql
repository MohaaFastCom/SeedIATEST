-- SeedAI · schéma de la base de connaissances (relançable sans risque)
-- L'ancienne table mc_knowledge reste en place tant que le site la lit.

create or replace function public.mc_join(t text[]) returns text
language sql immutable as $$ select array_to_string(t, ' ') $$;

create table if not exists public.mc_versions (
  version text primary key,
  ord int not null unique,            -- 1.8.8 = 10808, 1.21.4 = 12104
  branch text not null,
  protocol int not null,
  java_min int not null,
  java_recommended int not null,
  java_max int,                       -- null : pas de plafond pratique
  has_flattening boolean,
  color_format text,
  supports_hex boolean,
  supports_minimessage boolean,
  barrier_material text,
  gamerule_style text,
  title_method text,
  actionbar_method text,
  particle_method text,
  world_min_y int,
  world_max_y int,
  materials_note text,
  sidebar_note text,
  combat_note text,
  seedbridge_support text check (seedbridge_support in ('native', 'partial', 'none')),
  notes text not null default ''
);

create table if not exists public.mc_gamemodes (
  slug text primary key,
  name text not null,
  category text not null,
  summary text not null,
  core_loop text not null,
  win_condition text not null,
  teams text not null default 'solo',
  players_min int not null default 1,
  players_max int not null default 100,
  duration_minutes int,
  variants text[] not null default '{}',
  worlds jsonb not null default '[]',
  plugins text[] not null default '{}',
  native_support text not null default 'manual' check (native_support in ('native', 'partial', 'manual')),
  native_actions jsonb not null default '[]',
  version_min_ord int not null default 10808,
  version_max_ord int,
  pitfalls text not null default '',
  tags text[] not null default '{}',
  search tsvector generated always as (to_tsvector('french', name || ' ' || summary || ' ' || public.mc_join(variants) || ' ' || public.mc_join(tags))) stored
);

create table if not exists public.mc_map_blueprints (
  slug text primary key,
  name text not null,
  structure_type text not null,
  theme text not null,
  width int not null check (width > 0),
  height int not null check (height > 0),
  depth int not null check (depth > 0),
  spacing_min int not null default 500 check (spacing_min >= 500),
  void_world boolean not null default true,
  barriers boolean not null default true,
  offsets jsonb not null default '{}',
  key_zones jsonb not null default '[]',
  relief jsonb not null default '{}',
  palette_modern jsonb not null,       -- 1.13+
  palette_legacy jsonb not null,       -- 1.8 à 1.12 (MATERIAU:data)
  primitives text[] not null default '{}',
  build_notes text not null default '',
  tags text[] not null default '{}'
);

create table if not exists public.mc_plugins (
  slug text primary key,
  name text not null,
  category text not null,
  role text not null,
  depends text[] not null default '{}',
  soft_depends text[] not null default '{}',
  conflicts text[] not null default '{}',
  commands text[] not null default '{}',
  permissions text[] not null default '{}',
  placeholders text[] not null default '{}',
  notes text not null default ''
);

create table if not exists public.mc_plugin_version_matrix (
  plugin_slug text not null references public.mc_plugins (slug) on delete cascade,
  ord_from int not null,
  ord_to int not null check (ord_to >= ord_from),
  plugin_branch text not null,
  notes text not null default '',
  primary key (plugin_slug, ord_from)
);

create table if not exists public.mc_ui_templates (
  slug text primary key,
  ui_type text not null check (ui_type in ('scoreboard', 'tab', 'gui', 'hologram', 'actionbar', 'bossbar', 'title', 'motd', 'book')),
  intent text not null,
  structure jsonb not null,
  variables text[] not null default '{}',
  adapt_rules text not null,
  inspiration_only boolean not null default true check (inspiration_only),
  version_min_ord int not null default 10808
);

create table if not exists public.mc_commands_systems (
  command text primary key,
  aliases text[] not null default '{}',
  args text not null default '',
  permission text,
  cooldown_seconds int not null default 0,
  multiworld text not null default '',
  fallback text not null default '',
  native_support text not null default 'manual' check (native_support in ('native', 'partial', 'manual'))
);

create table if not exists public.mc_world_rules_profiles (
  slug text primary key,
  purpose text not null,
  gamerules jsonb not null default '{}',   -- noms camelCase, convertis selon la version
  protections jsonb not null default '{}',
  server_properties jsonb not null default '{}',
  bukkit_yml jsonb not null default '{}',
  spigot_yml jsonb not null default '{}',
  paper_world_defaults jsonb not null default '{}',
  ram_profile text
);

create table if not exists public.mc_knowledge_chunks (
  id bigint generated always as identity primary key,
  slug text not null unique,
  topic text not null,
  gamemode text,
  theme text,
  version_min_ord int,
  version_max_ord int,
  always boolean not null default false,
  content text not null,
  tags text[] not null default '{}',
  search tsvector generated always as (to_tsvector('french', content || ' ' || public.mc_join(tags))) stored
);

create index if not exists mc_chunks_search_idx on public.mc_knowledge_chunks using gin (search);
create index if not exists mc_chunks_tags_idx on public.mc_knowledge_chunks using gin (tags);
create index if not exists mc_gamemodes_search_idx on public.mc_gamemodes using gin (search);
create index if not exists mc_blueprints_tags_idx on public.mc_map_blueprints using gin (tags);
create index if not exists mc_plugin_matrix_range_idx on public.mc_plugin_version_matrix (ord_from, ord_to);

-- Recherche RAG : les mots de la demande sont combinés en OU, filtrés par version
create or replace function public.mc_search(q text, server_ord int default null, max_rows int default 8)
returns setof public.mc_knowledge_chunks
language sql stable as $$
  select c.* from public.mc_knowledge_chunks c,
    (select nullif(replace(plainto_tsquery('french', q)::text, '&', '|'), '')::tsquery as query) t
  where (c.always or c.search @@ t.query)
    and (server_ord is null or (coalesce(c.version_min_ord, 0) <= server_ord and coalesce(c.version_max_ord, 999999) >= server_ord))
  order by c.always desc, ts_rank(c.search, t.query) desc nulls last
  limit max_rows
$$;

-- Fiche de version la plus proche d'une chaîne comme "1.21.4-R0.1-SNAPSHOT"
create or replace function public.mc_version_for(v text)
returns setof public.mc_versions
language sql stable as $$
  with p as (select string_to_array(split_part(v, '-', 1), '.')::int[] as n)
  select m.* from public.mc_versions m, p
  where m.ord <= p.n[1] * 10000 + p.n[2] * 100 + coalesce(p.n[3], 0)
  order by m.ord desc limit 1
$$;

alter table if exists public.live_sessions
  add column if not exists server_version text,
  add column if not exists server_software text;

-- Accès réservé au serveur (service_role)
do $$
declare t text;
begin
  foreach t in array array['mc_versions', 'mc_gamemodes', 'mc_map_blueprints', 'mc_plugins', 'mc_plugin_version_matrix',
    'mc_ui_templates', 'mc_commands_systems', 'mc_world_rules_profiles', 'mc_knowledge_chunks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;
revoke execute on function public.mc_search(text, int, int), public.mc_version_for(text) from public, anon, authenticated;
grant execute on function public.mc_search(text, int, int), public.mc_version_for(text), public.mc_join(text[]) to service_role;

-- L'ancienne fiche « limites » ne refuse plus par défaut
do $$
begin
  if to_regclass('public.mc_knowledge') is not null then
    update public.mc_knowledge set content = $t$Ne refuse jamais par défaut : fais tout ce que les actions permettent. Pour le reste (plugin externe, autre version), nomme brièvement dans summary ce qu'il faut installer ou faire, sans prétendre l'avoir exécuté.$t$
    where slug = 'limites';
  end if;
end $$;

notify pgrst, 'reload schema';
