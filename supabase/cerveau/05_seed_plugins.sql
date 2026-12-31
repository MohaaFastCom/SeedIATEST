-- 44 plugins et leurs branches par version (relançable). Exécuter après 01 et 02.
-- verified = true : compatibilité relue sur la page du plugin ; false : à confirmer avant installation.
alter table public.mc_plugin_version_matrix add column if not exists verified boolean not null default false;

-- slug|nom|catégorie|rôle|dépendances|optionnelles|conflits|commandes|permissions|placeholders|notes
with p as (select string_to_array(btrim(line, E' \r\t'), '|') as f from unnest(string_to_array($p$
luckperms|LuckPerms|permissions|Grades et permissions||vault,placeholderapi||/lp|luckperms.*|%luckperms_prefix%,%luckperms_primary_group_name%|Choisir le jar de la plateforme
vault|Vault|économie|Pont entre économie, permissions et tchat||||/vault-info|vault.admin|%vault_eco_balance%|API seule : il faut un plugin d'économie
essentialsx|EssentialsX|essentiels|Homes, warps, kits, spawn, économie||vault,luckperms|cmi|/spawn,/home,/warp,/kit|essentials.spawn,essentials.home,essentials.warps.*,essentials.kits.*|%essentials_nickname%|/spawn demande le module EssentialsXSpawn
cmi|CMI|essentiels|Suite d'administration complète|cmilib|vault|essentialsx|/cmi|cmi.command.*|%cmi_user_balance%|Payant
playerpoints|PlayerPoints|économie|Monnaie premium en points||vault,placeholderapi||/points|playerpoints.*|%playerpoints_points%|
coinsengine|CoinsEngine|économie|Monnaies multiples|nightcore|vault,placeholderapi||/coins|coinsengine.*|%coinsengine_balance_coins%|Nom du placeholder selon la monnaie
worldedit|WorldEdit|construction|Édition de terrain et schematics||||//wand,//set,//schem|worldedit.*||Branche liée à la version Minecraft
fawe|FastAsyncWorldEdit|construction|WorldEdit asynchrone pour gros volumes|||worldedit|//set,//schem|worldedit.*,fawe.*||Remplace WorldEdit
worldguard|WorldGuard|protection|Régions et drapeaux|worldedit|||/rg|worldguard.*|%worldguard_region_name%|Même génération que WorldEdit
plotsquared|PlotSquared|créatif|Parcelles|worldedit|vault||/plot|plots.*|%plotsquared_currentplot_owner%|
multiverse-core|Multiverse-Core|mondes|Créer et gérer plusieurs mondes||vault||/mv create,/mvtp|multiverse.*||
multiverse-portals|Multiverse-Portals|mondes|Portails entre mondes|multiverse-core|worldedit||/mvp|multiverse.portal.*||Version alignée sur Core
tab|TAB|interface|TAB, pseudos, scoreboard||placeholderapi,viaversion||/tab|tab.*||Éviter un second plugin de scoreboard
deluxemenus|DeluxeMenus|interface|Menus GUI configurables||placeholderapi,vault||/dm|deluxemenus.*||
chestcommands|ChestCommands|interface|Menus GUI simples pour anciennes versions||vault||/cc|chestcommands.*||
citizens|Citizens|pnj|Personnages non joueurs||placeholderapi||/npc|citizens.*||
fancynpcs|FancyNpcs|pnj|PNJ légers par paquets||placeholderapi||/npc|fancynpcs.*||Paper ; ne pas doubler avec Citizens
decentholograms|DecentHolograms|interface|Hologrammes||placeholderapi|holographicdisplays|/dh|dh.admin||
holographicdisplays|HolographicDisplays|interface|Hologrammes historiques||protocollib|decentholograms|/hd|holograms.admin||Plutôt pour anciens serveurs
placeholderapi|PlaceholderAPI|bibliothèque|Variables partagées entre plugins||||/papi|placeholderapi.*||Installer les extensions voulues
protocollib|ProtocolLib|bibliothèque|Accès aux paquets||||/protocol|protocol.*||Build assorti à la version
viaversion|ViaVersion|multi-version|Clients récents sur serveur plus ancien||||/viaversion|viaversion.admin||
viabackwards|ViaBackwards|multi-version|Clients anciens sur serveur récent|viaversion|||||||
viarewind|ViaRewind|multi-version|Étend le support aux clients 1.8|viaversion,viabackwards|||||||
geyser|GeyserMC|multi-version|Joueurs Bedrock||floodgate,viaversion||/geyser|geyser.command.*||Ouvrir le port UDP
floodgate|Floodgate|multi-version|Connexion Bedrock sans compte Java|geyser|||/linkaccount|floodgate.*||
oldcombatmechanics|OldCombatMechanics|combat|Combat 1.8 sur serveur récent||||/ocm|oldcombatmechanics.*||
grimac|GrimAC|anti-triche|Anti-triche par simulation|||vulcan|/grim|grim.alerts||Un seul anti-triche
vulcan|Vulcan|anti-triche|Anti-triche configurable|protocollib||grimac|/vulcan|vulcan.alerts||Payant
coreprotect|CoreProtect|modération|Journal des blocs et retour arrière||worldedit||/co inspect,/co rollback|coreprotect.*||
litebans|LiteBans|modération|Sanctions|||libertybans|/ban,/mute|litebans.*||Payant
libertybans|LibertyBans|modération|Sanctions libres|||litebans|/libertybans|libertybans.*||Versions récentes : Java 17
mythicmobs|MythicMobs|gameplay|Monstres et boss personnalisés||modelengine,worldguard||/mm|mythicmobs.*||
modelengine|ModelEngine|gameplay|Modèles 3D de créatures||mythicmobs||/meg|modelengine.*||Payant ; pack de ressources requis
excellentcrates|ExcellentCrates|récompenses|Coffres à clés|nightcore|vault,placeholderapi||/crate|excellentcrates.*||
crazycrates|CrazyCrates|récompenses|Coffres à clés||vault,placeholderapi||/crates|crazycrates.*||
auctionhouse|AuctionHouse|économie|Hôtel des ventes|vault|||/ah|auctionhouse.*||
jobsreborn|Jobs Reborn|gameplay|Métiers rémunérés|cmilib,vault|placeholderapi||/jobs|jobs.*|%jobsr_user_jobs%|
quests|Quests|gameplay|Quêtes à étapes||citizens,vault||/quests|quests.*||
betonquest|BetonQuest|gameplay|Quêtes et dialogues scénarisés||citizens,placeholderapi||/q|betonquest.admin||
bentobox|BentoBox|skyblock|SkyBlock, OneBlock et variantes par modules||vault,placeholderapi||/island|bentobox.*||Ajouter l'addon du mode voulu
griefprevention|GriefPrevention|protection|Claims par les joueurs||vault||/claim|griefprevention.claims||
towny|Towny|survie|Villes et nations||vault||/town,/nation|towny.*|%townyadvanced_town%|
spark|spark|performance|Profilage TPS et mémoire||||/spark|spark||Intégré aux Paper récents
$p$, E'\n')) as line where btrim(line, E' \r\t') <> '')
insert into public.mc_plugins (slug, name, category, role, depends, soft_depends, conflicts, commands, permissions, placeholders, notes)
select f[1], f[2], f[3], f[4], coalesce(string_to_array(nullif(f[5], ''), ','), '{}'), coalesce(string_to_array(nullif(f[6], ''), ','), '{}'),
  coalesce(string_to_array(nullif(f[7], ''), ','), '{}'), coalesce(string_to_array(nullif(f[8], ''), ','), '{}'),
  coalesce(string_to_array(nullif(f[9], ''), ','), '{}'), coalesce(string_to_array(nullif(f[10], ''), ','), '{}'), coalesce(f[11], '')
from p
on conflict (slug) do update set name = excluded.name, category = excluded.category, role = excluded.role, depends = excluded.depends,
  soft_depends = excluded.soft_depends, conflicts = excluded.conflicts, commands = excluded.commands, permissions = excluded.permissions,
  placeholders = excluded.placeholders, notes = excluded.notes;

-- slug|de|à|branche|note|vérifié o/n     (10808 = 1.8.8, 999999 = dernière)
with m as (select string_to_array(btrim(line, E' \r\t'), '|') as f from unnest(string_to_array($m$
essentialsx|10808|999999|2.22.x|2.22.0 ne liste pas toutes les versions : en 1.21.4, vérifier une 2.21.x|o
worldguard|10808|11102|6.1 à 6.2||o
worldguard|11200|11299|6.2.2||o
worldguard|11300|12111|7.0.x|7.0.5 en 1.16.5, 7.0.8 en 1.19, 7.0.10 en 1.20.6, 7.0.13 en 1.21.4, 7.0.15 en 1.21.11|o
worldedit|10808|11299|6.1.x||n
worldedit|11300|11999|7.2.x||n
worldedit|12000|999999|7.3.x et suivantes||n
multiverse-core|10808|11801|4.x ou antérieure|Vérifier la branche pour 1.8 à 1.12|n
multiverse-core|11802|999999|5.x||o
multiverse-portals|10808|11801|4.x||n
multiverse-portals|11802|999999|5.x||n
fawe|10808|11299|builds historiques|Non maintenus|n
fawe|11605|999999|2.x||n
mythicmobs|10808|11604|4.x||n
mythicmobs|11605|999999|5.x||n
holographicdisplays|10808|11299|2.4.x||n
holographicdisplays|11605|999999|3.x||n
decentholograms|10808|999999|2.x||n
fancynpcs|11904|999999|2.x||n
citizens|10808|999999|2.0.x|Prendre le build de la version|n
luckperms|10808|999999|5.x||n
vault|10808|999999|1.7.3||n
cmi|10808|999999|selon le build||n
playerpoints|10808|999999|3.x||n
coinsengine|12006|999999|2.x||n
plotsquared|10808|11299|3.x ou 4.x|Historique|n
plotsquared|11605|999999|6.x puis 7.x||n
tab|10808|999999|5.x||n
deluxemenus|10808|11299|1.13.x||n
deluxemenus|11300|999999|1.14.x||n
chestcommands|10808|11299|3.x||n
placeholderapi|10808|999999|2.11.x||n
protocollib|10808|999999|5.x|Ancien build pour les vieux serveurs|n
viaversion|10808|999999|dernière||n
viabackwards|10904|999999|dernière||n
viarewind|10904|999999|dernière||n
geyser|11605|999999|dernière||n
floodgate|11605|999999|dernière||n
oldcombatmechanics|10904|999999|2.x|Inutile en 1.8|n
grimac|10808|999999|2.x||n
vulcan|10808|999999|2.x||n
coreprotect|10808|11299|2.x||n
coreprotect|11404|999999|22.x et suivantes||n
litebans|10808|999999|2.x||n
libertybans|10808|11605|1.0.x||n
libertybans|11701|999999|1.1.x||n
modelengine|11605|999999|R4||n
excellentcrates|12006|999999|selon le build||n
crazycrates|11904|999999|selon le build||n
auctionhouse|10808|999999|selon le build||n
jobsreborn|10808|999999|5.x||n
quests|11605|999999|5.x||n
betonquest|11802|999999|2.x||n
bentobox|11605|11999|1.x||n
bentobox|12000|999999|2.x et suivantes||n
griefprevention|10808|999999|16.x||n
towny|11605|999999|0.100.x et suivantes||n
spark|10808|999999|1.10.x||n
$m$, E'\n')) as line where btrim(line, E' \r\t') <> '')
insert into public.mc_plugin_version_matrix (plugin_slug, ord_from, ord_to, plugin_branch, notes, verified)
select f[1], f[2]::int, f[3]::int, f[4], coalesce(f[5], ''), f[6] = 'o' from m
on conflict (plugin_slug, ord_from) do update set ord_to = excluded.ord_to, plugin_branch = excluded.plugin_branch,
  notes = excluded.notes, verified = excluded.verified;

notify pgrst, 'reload schema';
select (select count(*) from public.mc_plugins) as plugins, count(*) as branches, count(*) filter (where verified) as verifiees
from public.mc_plugin_version_matrix;
