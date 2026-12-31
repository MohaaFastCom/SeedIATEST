-- Matrice 1.8.8 → 1.21.x (relançable). Exécuter après 01_schema.sql.
insert into public.mc_versions (version, ord, branch, protocol, java_min, java_recommended, java_max, notes) values
  ('1.8.8',   10808, '1.8',       47,  8,  8,  11,   'Version serveur de référence du PvP 1.8'),
  ('1.8.9',   10809, '1.8',       47,  8,  8,  11,   'Version client : le serveur reste en 1.8.8'),
  ('1.9.4',   10904, '1.9-1.12',  110, 8,  8,  11,   'Arrivée du nouveau combat'),
  ('1.10.2',  11002, '1.9-1.12',  210, 8,  8,  11,   ''),
  ('1.11.2',  11102, '1.9-1.12',  316, 8,  8,  11,   'Gamerule doWeatherCycle disponible'),
  ('1.12.2',  11202, '1.9-1.12',  340, 8,  11, 11,   'Dernière version avant l''aplatissement'),
  ('1.13.2',  11302, '1.13-1.16', 404, 8,  11, 16,   'Aplatissement des matériaux, nouvelles commandes'),
  ('1.14.4',  11404, '1.13-1.16', 498, 8,  11, 16,   'CustomModelData, nouveaux blocs de village'),
  ('1.15.2',  11502, '1.13-1.16', 578, 8,  11, 16,   'Gamerules fallDamage et doImmediateRespawn'),
  ('1.16.5',  11605, '1.13-1.16', 754, 8,  16, 16,   'Couleurs hex, Adventure intégré à Paper'),
  ('1.17.1',  11701, '1.17-1.20', 756, 16, 17, null, ''),
  ('1.18.2',  11802, '1.17-1.20', 758, 17, 17, null, 'Monde de -64 à 320, MiniMessage dans Paper'),
  ('1.19.4',  11904, '1.17-1.20', 762, 17, 17, null, 'Entités d''affichage (hologrammes natifs)'),
  ('1.20.1',  12001, '1.17-1.20', 763, 17, 17, null, ''),
  ('1.20.4',  12004, '1.17-1.20', 765, 17, 17, null, ''),
  ('1.20.6',  12006, '1.17-1.20', 766, 21, 21, null, 'Java 21, composants d''items'),
  ('1.21',    12100, '1.21',      767, 21, 21, null, ''),
  ('1.21.1',  12101, '1.21',      767, 21, 21, null, ''),
  ('1.21.3',  12103, '1.21',      768, 21, 21, null, 'Attributs et plusieurs registres renommés'),
  ('1.21.4',  12104, '1.21',      769, 21, 21, null, 'Version de compilation de SeedBridge'),
  ('1.21.5',  12105, '1.21',      770, 21, 21, null, ''),
  ('1.21.8',  12108, '1.21',      772, 21, 21, null, ''),
  ('1.21.10', 12110, '1.21',      773, 21, 21, null, ''),
  ('1.21.11', 12111, '1.21',      774, 21, 21, null, 'Gamerules renommées en snake_case ; la suite passe en 26.x')
on conflict (version) do update set ord = excluded.ord, branch = excluded.branch, protocol = excluded.protocol,
  java_min = excluded.java_min, java_recommended = excluded.java_recommended, java_max = excluded.java_max, notes = excluded.notes;

update public.mc_versions set
  has_flattening = ord >= 11300,
  supports_hex = ord >= 11600,
  supports_minimessage = ord >= 11802,
  color_format = case when ord < 11600 then 'codes & (16 couleurs)' when ord < 11802 then 'codes & et hex' else 'MiniMessage, hex et codes &' end,
  barrier_material = 'BARRIER',
  gamerule_style = case when ord >= 12111 then 'snake_case' else 'camelCase' end,
  title_method = case when ord < 11100 then 'sendTitle(titre, sous-titre), durées par commande /title' when ord < 11605 then 'sendTitle avec fadeIn, stay, fadeOut' else 'Adventure showTitle' end,
  actionbar_method = case when ord < 10900 then 'paquet NMS ou ProtocolLib' when ord < 11605 then 'spigot().sendMessage(ACTION_BAR)' else 'Adventure sendActionBar' end,
  particle_method = case when ord < 10900 then 'playEffect ou paquet NMS' when ord < 12005 then 'API Particle (REDSTONE, etc.)' else 'API Particle aux noms modernisés (DUST, etc.)' end,
  world_min_y = case when ord >= 11800 then -64 else 0 end,
  world_max_y = case when ord >= 11800 then 320 else 256 end,
  materials_note = case when ord < 11300 then 'Matériau + data : WOOL:14, STAINED_GLASS:3, LOG:1, SKULL_ITEM:3' when ord < 12005 then 'Noms aplatis : RED_WOOL, OAK_LOG, PLAYER_HEAD' else 'Noms aplatis et composants d''items' end,
  sidebar_note = case when ord < 11300 then 'Préfixe et suffixe d''équipe : 16 caractères' when ord < 12004 then 'Préfixe et suffixe longs, nombres rouges visibles' else 'Noms de score libres et nombres masquables' end,
  combat_note = case when ord < 10900 then 'Sans délai d''attaque, blocage à l''épée' else 'Délai d''attaque et boucliers' end,
  seedbridge_support = case when ord >= 12100 then 'native' else 'none' end;

notify pgrst, 'reload schema';
select version, branch, java_min, color_format, gamerule_style, seedbridge_support from public.mc_versions order by ord;
