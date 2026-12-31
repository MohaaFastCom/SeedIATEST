-- Interfaces (à réinventer), commandes et profils de monde (relançable). Exécuter après 01.

create or replace function public.mc_kv(t text) returns jsonb language sql immutable as $$
  select coalesce(jsonb_object_agg(split_part(kv, '=', 1),
    case when split_part(kv, '=', 2) in ('true', 'false') then to_jsonb(split_part(kv, '=', 2)::boolean)
         when split_part(kv, '=', 2) ~ '^-?\d+(\.\d+)?$' then to_jsonb(split_part(kv, '=', 2)::numeric)
         else to_jsonb(split_part(kv, '=', 2)) end), '{}'::jsonb)
  from unnest(string_to_array(nullif(t, ''), ',')) as kv
$$;
revoke execute on function public.mc_kv(text) from public, anon, authenticated;

-- slug|type|intention|zones dans l'ordre|taille|variables|adaptation|version min
with u as (select string_to_array(btrim(line, E' \r\t'), '|') as f from unnest(string_to_array($u$
sb-lobby|scoreboard|Situer le joueur au lobby|titre,identité,grade,réseau,pied|8 à 12 lignes|%player%,%rank%,%online%,%max%|Titre tiré du nom du serveur, libellés inventés|10808
sb-attente|scoreboard|Faire patienter avant la partie|titre,carte,joueurs,décompte,mode|7 à 9 lignes|%online%,%max%|Le décompte est la ligne la plus visible|10808
sb-equipes|scoreboard|Lire la partie d'un coup d'œil|titre,prochain événement,équipes colorées,score perso,pied|10 à 15 lignes|%kills%|Marquer sa propre équipe, symboles d'état cohérents|10808
sb-duel|scoreboard|Suivre un face-à-face|titre,adversaire,score,durée,ping|6 à 8 lignes|%ping%,%kills%|Aucune information inutile en combat|10808
sb-spectateur|scoreboard|Observer sans gêner|titre,joueurs restants,temps,retour lobby|5 à 7 lignes|%online%|Rappeler la commande de sortie|10808
sb-survie|scoreboard|Résumer la progression|titre,argent,statistiques,serveur|6 à 9 lignes|%coins%,%kills%,%deaths%|Discret, deux couleurs au plus|10808
tab-reseau|tab|Présenter le serveur|nom,accroche,joueurs,ping,adresse|2 à 3 lignes par bloc|%online%,%ping%|Grade avant le pseudo, tri par hiérarchie|10808
tab-partie|tab|Montrer les camps|mode,carte,équipes,éliminations|2 lignes par bloc|%kills%|Couleur d'équipe sur chaque pseudo|10808
gui-selecteur|gui|Choisir un jeu|profil,jeux au centre,règles,retour lobby|54 cases|%online%|Icône parlante par jeu, fond discret|10808
gui-boutique|gui|Acheter vite en combat|catégories,offres en grille,solde,fermer|54 cases|%coins%|Prix et monnaie visibles sur chaque offre|10808
gui-kits|gui|Choisir un équipement|kits gratuits,kits payants,aperçu,délai|27 à 54 cases|%coins%|Indiquer ce qui est verrouillé et pourquoi|10808
gui-reglages|gui|Personnaliser son confort|options activables,état,retour|27 cases|%player%|Vert et rouge doublés d'un mot|10808
gui-classement|gui|Comparer les joueurs|trois premiers,liste,sa position,période|54 cases|%player%,%kills%|Mettre sa propre ligne en évidence|10808
gui-profil|gui|Voir sa progression|tête,statistiques,monnaie,récompenses|27 cases|%kills%,%deaths%,%coins%|Ton personnalisé, chiffres lisibles|10808
holo-accueil|hologram|Accueillir et orienter|titre,action à faire,astuce|3 lignes|%player%,%online%|Face au spawn, à hauteur d'yeux|10808
holo-classement|hologram|Afficher un palmarès|titre,dix lignes,mise à jour|12 lignes|%player%|Ne pas masquer le décor|10808
holo-pnj|hologram|Nommer un personnage|rôle,invitation au clic|2 lignes|%player%|Verbe d'action dans la seconde ligne|10808
action-info|actionbar|Retour immédiat|délai ou gain ou objectif|1 ligne|%coins%,%ping%|Temporaire, jamais permanent sans raison|10808
boss-phase|bossbar|Suivre une phase ou un événement|nom de phase,progression|1 barre|%online%|Couleur selon l'urgence|10904
titre-decompte|title|Lancer la partie|chiffre,consigne courte|2 lignes|%player%|Son associé à chaque chiffre|10808
titre-fin|title|Célébrer ou consoler|résultat,récompense ou suite|2 lignes|%player%,%coins%|Toujours proposer de rejouer|10808
motd|motd|Donner envie de rejoindre|nom,nouveauté ou mode phare|2 lignes|%online%,%max%|Aucune promesse fausse|10808
livre-accueil|book|Expliquer le serveur|bienvenue,règles,commandes,liens|3 à 5 pages|%player%|Une idée par page, ton du serveur|10808
$u$, E'\n')) as line where btrim(line, E' \r\t') <> '')
insert into public.mc_ui_templates (slug, ui_type, intent, structure, variables, adapt_rules, version_min_ord)
select f[1], f[2], f[3], jsonb_build_object('zones', to_jsonb(string_to_array(f[4], ',')), 'taille', f[5]), string_to_array(f[6], ','),
  f[7] || '. Structure à réinventer : ne jamais recopier un texte, des couleurs ou une mise en page existants.', f[8]::int
from u
on conflict (slug) do update set ui_type = excluded.ui_type, intent = excluded.intent, structure = excluded.structure,
  variables = excluded.variables, adapt_rules = excluded.adapt_rules, version_min_ord = excluded.version_min_ord;

-- commande|alias|arguments|permission|délai s|multi-mondes|solution de repli|natif n/p/m
with c as (select string_to_array(btrim(line, E' \r\t'), '|') as f from unnest(string_to_array($c$
hub|lobby,spawn,leave|||0|Ramène au lobby depuis tout monde ou partie|EssentialsXSpawn|n
setlobby|||seed.admin|0|Enregistre la position comme lobby||n
menu|jeux|||0|Ouvert par la boussole|DeluxeMenus|p
play|jouer|<jeu>||0|Envoie dans la file du jeu|Menu boussole|p
kit|kits|<nom>|essentials.kits.<nom>|86400|Selon le monde|Commande SeedAI ou PNJ|p
rules|regles,reglement|||0|Identique partout|Livre d'accueil|n
discord||||0|Identique partout|Message avec lien|n
vote||||0|Identique partout|Message avec lien|n
ranks|grades|||0|Identique partout|Message|n
help|aide|||0|Identique partout|Commande vanilla|n
daily|quotidien|||86400|Gain unique par jour|PNJ récompense|n
shop|boutique|||0|Lobby ou survie|PNJ boutique SeedAI|p
coins|balance,money|[joueur]||0|Solde global|Variable %coins% au scoreboard|p
stats|profil|[joueur]||0|Statistiques globales|Profil dans la boussole|p
duel||<joueur>||5|Depuis le lobby|Duels|m
party|p|invite <joueur>||0|Suit le chef entre mondes|Plugin Parties|m
friend|f|add <joueur>||0|Global|Plugin d'amis|m
spectate|spec|<joueur>||0|Vers la partie ciblée|Mode spectateur vanilla|m
rejoin||||10|Retour dans la partie quittée|Plugin du mode|m
report||<joueur> <raison>|report.use|60|Global|LiteBans ou message au staff|m
msg|tell,w|<joueur> <message>||0|Global|Commande vanilla|n
tpa||<joueur>|essentials.tpa|10|Selon les mondes autorisés|EssentialsX|m
home|homes|[nom]|essentials.home|3|Mondes de survie seulement|EssentialsX|m
sethome||[nom]|essentials.sethome|0|Interdit au lobby et en arène|EssentialsX|m
warp||<nom>|essentials.warps.<nom>|3|Destination avec son monde|EssentialsX|m
setwarp||<nom>|essentials.setwarp|0|Réservé au staff|EssentialsX|m
back||||3|Interdit en partie|EssentialsX|m
ah|hdv|||0|Survie seulement|AuctionHouse|m
trade||<joueur>||5|Même monde|Plugin d'échange|m
$c$, E'\n')) as line where btrim(line, E' \r\t') <> '')
insert into public.mc_commands_systems (command, aliases, args, permission, cooldown_seconds, multiworld, fallback, native_support)
select f[1], coalesce(string_to_array(nullif(f[2], ''), ','), '{}'), coalesce(f[3], ''), nullif(f[4], ''), f[5]::int, f[6], f[7],
  case f[8] when 'n' then 'native' when 'p' then 'partial' else 'manual' end
from c
on conflict (command) do update set aliases = excluded.aliases, args = excluded.args, permission = excluded.permission,
  cooldown_seconds = excluded.cooldown_seconds, multiworld = excluded.multiworld, fallback = excluded.fallback, native_support = excluded.native_support;

-- slug|usage|gamerules (camelCase)|protections|server.properties|bukkit.yml|spigot.yml|paper-world-defaults.yml|RAM
with r as (select string_to_array(btrim(line, E' \r\t'), '|') as f from unnest(string_to_array($r$
lobby|Hub et lobbies protégés|doDaylightCycle=false,doWeatherCycle=false,doMobSpawning=false,fallDamage=false,doFireTick=false,mobGriefing=false,announceAdvancements=false,randomTickSpeed=0|break=false,place=false,pvp=false,hunger=false,explosions=false,drop=false,void_tp_y=-10|difficulty=peaceful,gamemode=adventure,spawn-protection=0,view-distance=8,simulation-distance=4|spawn-limits.monsters=0,spawn-limits.animals=0|||
attente|Salle d'attente avant partie|doDaylightCycle=false,doMobSpawning=false,fallDamage=false,doImmediateRespawn=true|break=false,place=false,pvp=false,hunger=false,void_tp_y=-5|difficulty=peaceful,gamemode=adventure||||
smp|Survie communautaire|keepInventory=false,mobGriefing=false,doDaylightCycle=true,randomTickSpeed=3,doInsomnia=true|pvp=true,claims=true|difficulty=normal,gamemode=survival,spawn-protection=16,view-distance=8,simulation-distance=6||world-settings.default.merge-radius.item=3.5|misc.redstone-implementation=ALTERNATE_CURRENT|
skyblock|Îles dans le vide|keepInventory=false,mobGriefing=false,doMobSpawning=true|island_only=true,pvp=false,void_tp_y=-60|difficulty=normal,spawn-protection=0,view-distance=6||||
duel|Arènes de combat|doDaylightCycle=false,doMobSpawning=false,doImmediateRespawn=true,announceAdvancements=false,naturalRegeneration=true|break=false,place=false,pvp=true,hunger=false,drop=false|difficulty=normal,gamemode=survival||||
bedwars|Parties à lits|doDaylightCycle=false,doMobSpawning=false,doImmediateRespawn=true,doFireTick=false,announceAdvancements=false|break=placed_only,place=true,pvp=true,explosions=wool_only,void_tp_y=-30|difficulty=normal,view-distance=8||||
skywars|Îles et coffres|doDaylightCycle=false,doMobSpawning=false,doImmediateRespawn=true,announceAdvancements=false|break=true,place=true,pvp=true,void_death=true|difficulty=normal,view-distance=8||||
uhc|Sans régénération naturelle|naturalRegeneration=false,doDaylightCycle=true,doImmediateRespawn=true|pvp=after_grace,world_border=true|difficulty=hard,view-distance=8||||
creatif|Parcelles créatives|doDaylightCycle=false,doWeatherCycle=false,doMobSpawning=false,mobGriefing=false,doFireTick=false,randomTickSpeed=0|break=own_plot,place=own_plot,pvp=false|gamemode=creative,difficulty=peaceful|spawn-limits.monsters=0|||
prison|Mines et ventes|doMobSpawning=false,doFireTick=false,keepInventory=true,mobGriefing=false|break=mines_only,place=false,pvp=false|difficulty=peaceful,gamemode=survival||||
perf-2go|Petit serveur|||view-distance=6,simulation-distance=4,max-players=15|spawn-limits.monsters=40,spawn-limits.animals=8|world-settings.default.entity-activation-range.monsters=24,world-settings.default.merge-radius.item=4.0|chunks.auto-save-interval=12000|2 Go
perf-4go|Serveur moyen|||view-distance=8,simulation-distance=5,max-players=40|spawn-limits.monsters=55,spawn-limits.animals=10|world-settings.default.entity-activation-range.monsters=28,world-settings.default.merge-radius.item=3.0|chunks.auto-save-interval=9000|4 Go
perf-8go|Grand serveur|||view-distance=10,simulation-distance=6,max-players=90|spawn-limits.monsters=70,spawn-limits.animals=10|world-settings.default.entity-activation-range.monsters=32|misc.redstone-implementation=ALTERNATE_CURRENT|8 Go
perf-16go|Très grand serveur|||view-distance=10,simulation-distance=8,max-players=180|spawn-limits.monsters=70,spawn-limits.animals=10|world-settings.default.entity-activation-range.monsters=32|misc.redstone-implementation=ALTERNATE_CURRENT|16 Go et plus
$r$, E'\n')) as line where btrim(line, E' \r\t') <> '')
insert into public.mc_world_rules_profiles (slug, purpose, gamerules, protections, server_properties, bukkit_yml, spigot_yml, paper_world_defaults, ram_profile)
select f[1], f[2], public.mc_kv(f[3]), public.mc_kv(f[4]), public.mc_kv(f[5]), public.mc_kv(f[6]), public.mc_kv(f[7]), public.mc_kv(f[8]), nullif(f[9], '')
from r
on conflict (slug) do update set purpose = excluded.purpose, gamerules = excluded.gamerules, protections = excluded.protections,
  server_properties = excluded.server_properties, bukkit_yml = excluded.bukkit_yml, spigot_yml = excluded.spigot_yml,
  paper_world_defaults = excluded.paper_world_defaults, ram_profile = excluded.ram_profile;

notify pgrst, 'reload schema';
select (select count(*) from public.mc_ui_templates) as interfaces, (select count(*) from public.mc_commands_systems) as commandes,
  (select count(*) from public.mc_world_rules_profiles) as profils;
