-- 33 plans de construction (relançable). Exécuter après 01_schema.sql.
-- Palette : sol, mur, accent, pilier, toit, lumière, feuillage, dessous.
-- modern = 1.13 et plus ; legacy = 1.8 à 1.12 au format NOM:data.
-- Ligne : slug|nom|type|thème|largeur|hauteur|profondeur|espacement|barrières o/n|regard spawn|zones nom@x,y,z|relief profil:profondeur|primitives|notes|tags
with palettes as (
  select p[1] as theme, jsonb_object(k, string_to_array(p[2], ',')) as modern, jsonb_object(k, string_to_array(p[3], ',')) as legacy
  from (select string_to_array(btrim(line, E' \r\t'), '|') as p, array['floor','wall','accent','pillar','roof','light','foliage','under'] as k
    from unnest(string_to_array($pal$
quartz|SMOOTH_QUARTZ,CHISELED_QUARTZ_BLOCK,PRISMARINE_BRICKS,QUARTZ_PILLAR,DARK_PRISMARINE,SEA_LANTERN,OAK_LEAVES,DIORITE|QUARTZ_BLOCK:0,QUARTZ_BLOCK:1,PRISMARINE:1,QUARTZ_BLOCK:2,PRISMARINE:2,SEA_LANTERN,LEAVES:0,STONE:3
medieval|STONE_BRICKS,COBBLESTONE,MOSSY_STONE_BRICKS,SPRUCE_LOG,DARK_OAK_PLANKS,GLOWSTONE,OAK_LEAVES,STONE|SMOOTH_BRICK:0,COBBLESTONE,SMOOTH_BRICK:1,LOG:1,WOOD:5,GLOWSTONE,LEAVES:0,STONE:0
nether|NETHER_BRICKS,RED_NETHER_BRICKS,RED_TERRACOTTA,OBSIDIAN,NETHERRACK,GLOWSTONE,NETHER_WART_BLOCK,SOUL_SAND|NETHER_BRICK,NETHER_BRICK,STAINED_CLAY:14,OBSIDIAN,NETHERRACK,GLOWSTONE,WOOL:14,SOUL_SAND
cyber|BLACK_CONCRETE,GRAY_CONCRETE,CYAN_STAINED_GLASS,COAL_BLOCK,BLACK_CONCRETE,SEA_LANTERN,LIGHT_BLUE_STAINED_GLASS,OBSIDIAN|STAINED_CLAY:15,STAINED_CLAY:7,STAINED_GLASS:9,COAL_BLOCK,STAINED_CLAY:15,SEA_LANTERN,STAINED_GLASS:3,OBSIDIAN
japonais|POLISHED_ANDESITE,WHITE_TERRACOTTA,RED_TERRACOTTA,DARK_OAK_LOG,DARK_OAK_PLANKS,GLOWSTONE,PINK_WOOL,ANDESITE|STONE:6,STAINED_CLAY:0,STAINED_CLAY:14,LOG_2:1,WOOD:5,GLOWSTONE,WOOL:6,STONE:5
desert|SMOOTH_SANDSTONE,SANDSTONE,CHISELED_SANDSTONE,ACACIA_LOG,TERRACOTTA,GLOWSTONE,ACACIA_LEAVES,RED_SANDSTONE|SANDSTONE:2,SANDSTONE:0,SANDSTONE:1,LOG_2:0,HARD_CLAY,GLOWSTONE,LEAVES_2:0,RED_SANDSTONE
nordique|SPRUCE_PLANKS,STONE_BRICKS,PACKED_ICE,SPRUCE_LOG,DARK_OAK_PLANKS,GLOWSTONE,SPRUCE_LEAVES,ANDESITE|WOOD:1,SMOOTH_BRICK:0,PACKED_ICE,LOG:1,WOOD:5,GLOWSTONE,LEAVES:1,STONE:5
jungle|MOSSY_COBBLESTONE,MOSSY_STONE_BRICKS,JUNGLE_PLANKS,JUNGLE_LOG,JUNGLE_PLANKS,GLOWSTONE,JUNGLE_LEAVES,COBBLESTONE|MOSSY_COBBLESTONE,SMOOTH_BRICK:1,WOOD:3,LOG:3,WOOD:3,GLOWSTONE,LEAVES:3,COBBLESTONE
celeste|SMOOTH_QUARTZ,WHITE_STAINED_GLASS,YELLOW_STAINED_GLASS,QUARTZ_PILLAR,YELLOW_TERRACOTTA,SEA_LANTERN,WHITE_WOOL,DIORITE|QUARTZ_BLOCK:0,STAINED_GLASS:0,STAINED_GLASS:4,QUARTZ_BLOCK:2,STAINED_CLAY:4,SEA_LANTERN,WOOL:0,STONE:3
festif|SNOW_BLOCK,SPRUCE_PLANKS,RED_WOOL,SPRUCE_LOG,SNOW_BLOCK,GLOWSTONE,SPRUCE_LEAVES,STONE|SNOW_BLOCK,WOOD:1,WOOL:14,LOG:1,SNOW_BLOCK,GLOWSTONE,LEAVES:1,STONE:0
$pal$, E'\n')) as line where btrim(line, E' \r\t') <> '') x
), lignes as (
  select string_to_array(btrim(line, E' \r\t'), '|') as f from unnest(string_to_array($bp$
hub-couronne|Couronne céleste|hub|quartz|81|40|81|1000|o|0|spawn@40,2,8;pnj@30,2,40;portail@40,2,72;classement@56,3,40|cone:24|cone,arche,dome,colonne,fontaine,lumiere_suspendue|Anneau extérieur, 4 allées, dôme ajouré au centre, 8 colonnes de hauteurs alternées|hub,monumental
hub-arbre-monde|Arbre-monde|hub|jungle|71|45|71|1000|o|0|spawn@35,2,6;pnj@20,2,35;portail@50,14,35|cone:22|cone,arbre_pleureur,pont,escalier,lumiere_suspendue|Tronc 9x9, trois plateformes en spirale reliées par des ponts, lianes de lanternes|hub,nature
hub-cite-neon|Cité néon|hub|cyber|75|36|75|1000|o|0|spawn@37,2,5;pnj@20,2,37;portail@54,2,37|degrade:14|colonne,pont,lumiere_suspendue,cristal,dome|Tours de hauteurs variées en périphérie, allées lumineuses, cube central flottant|hub,futuriste
lobby-rotonde|Rotonde marine|lobby|quartz|41|20|41|500|o|0|spawn@20,2,4;pnj@10,2,20;menu@30,2,20|cone:14|cone,arche,colonne,fontaine,dome|Sol en anneaux, 8 arches, bassin central|lobby,compact
lobby-torii|Jardin aux torii|lobby|japonais|45|22|45|500|o|0|spawn@22,2,4;pnj@12,2,30;portail@22,2,40|degrade:10|arche,arbre_rond,pont,lumiere_suspendue|Allée de 5 torii décroissants, bassin traversé par un pont courbe|lobby,jardin
lobby-drakkar|Port des drakkars|lobby|nordique|31|18|51|500|o|0|spawn@15,2,4;pnj@8,2,25;portail@15,3,46|degrade:8|pont,escalier,arbre_pin,lumiere_suspendue|Quais étagés, drakkar amarré servant de salle de jeux|lobby,navire
attente-cage-verre|Cage d'attente|waiting|celeste|11|5|11|500|o|0|spawn@5,1,5|plat:0|dalle,barriere|Bulle vitrée suspendue, retirée au départ|attente,cage
attente-navire|Galion d'attente|waiting|medieval|17|14|31|500|o|0|spawn@8,3,6;menu@8,3,20|cone:6|escalier,dalle,lumiere_suspendue|Pont supérieur ouvert, mât central, coque courbe|attente,pirate
spawn-village|Village perché|spawn|medieval|51|24|51|500|o|0|spawn@25,2,5;pnj@14,2,25;regles@36,2,25|cone:18|cone,tour,escalier,arbre_rond,fontaine|Place pavée, 4 maisons à toit pentu, puits central|spawn,village
spawn-oasis|Oasis suspendue|spawn|desert|47|18|47|500|o|0|spawn@23,2,6;pnj@34,2,23|cone:16|cone,arche,dome,arbre_rond|Bassin irrégulier, tentes, dôme de grès ajouré|spawn,désert
spawn-forteresse|Forteresse de braise|spawn|nether|49|26|49|500|o|0|spawn@24,2,8;pnj@24,2,30|cone:20|creneau,tour,pont,lumiere_suspendue|Remparts à 4 tours, fosses bordées de lumière, pont levé|spawn,sombre
salle-portails|Salle des portails|portal_hall|celeste|33|16|21|500|o|0|spawn@16,2,3;portail@6,2,17;portail@16,2,18;portail@26,2,17|plat:6|arche,colonne,portail,lumiere_suspendue|Trois portails en arc de cercle, un thème de couleur par destination|portail,navigation
marche-pnj|Souk aux marchands|npc_market|desert|29|12|29|500|o|0|spawn@14,2,3;pnj@6,2,14;pnj@22,2,14;pnj@14,2,22|cone:9|arche,dalle,lumiere_suspendue|Échoppes à auvents de couleurs différentes|boutique,pnj
bedwars-ile-equipe|Île de base|bed_island|medieval|19|14|19|500|n|0|spawn@9,2,7;lit@9,2,12;generateur@9,1,3;pnj@14,2,9|cone:10|cone,dalle,colonne|Une par équipe, couleur au toit, 45 à 60 blocs du centre|bedwars,île
bedwars-ile-diamant|Îlot à diamants|generator_island|quartz|13|12|13|500|n|0|generateur@6,1,6|cone:9|cone,colonne,dome|Pavillon ouvert sur 4 côtés, à mi-chemin du centre|bedwars,générateur
bedwars-centre-temple|Temple englouti|center_island|jungle|41|24|41|500|n|0|generateur@20,2,20;generateur@20,2,10|cone:16|cone,arche,creneau,escalier,arbre_rond|Pyramide à degrés, 4 entrées, émeraudes au sommet|bedwars,centre
skywars-ile-joueur|Îlot de départ|sky_island|medieval|17|14|17|500|n|0|spawn@8,2,8;coffre@5,2,8;coffre@8,2,11|cone:10|cone,arbre_rond,barriere|Une par joueur, bords irréguliers, 3 coffres au plus|skywars,île
skywars-centre-volcan|Caldeira|center_island|nether|45|30|45|500|n|0|coffre@22,4,22;coffre@12,6,22;coffre@32,6,22|cone:18|cone,pont,escalier|Cratère en gradins, ponts fragiles au-dessus du vide central|skywars,centre
skywars-centre-glacier|Pic gelé|center_island|nordique|43|26|43|500|n|0|coffre@21,8,21;coffre@14,3,30;coffre@30,3,12|cone:14|cone,arche,arbre_pin,cristal|Relief étagé sur 9 blocs, arches de glace, coffres en hauteur|skywars,centre
duel-colisee|Colisée de grès|duel_arena|desert|45|16|45|500|o|0|spawn@22,2,6;spawn@22,2,38;spectateur@4,8,22|degrade:8|arche,colonne,escalier|Gradins sur 4 niveaux, couverts bas en quinconce|duel,arène
duel-jardin|Jardin du duel|duel_arena|japonais|37|12|37|500|o|0|spawn@18,2,4;spawn@18,2,32|cone:11|arbre_rond,pont,dalle,barriere|Symétrie centrale stricte, ruisseau peu profond|duel,symétrique
sumo-lotus|Lotus de sumo|sumo|japonais|13|6|13|500|n|0|spawn@6,2,3;spawn@6,2,9|cone:4|dalle,cone|Disque de rayon 6 sans rebord|sumo,knockback
pont-miroir|Deux rives|bridge_map|quartz|21|16|91|500|n|0|spawn@10,3,6;spawn@10,3,84;but@10,0,12;but@10,0,78|cone:12|cone,arche,dalle|Deux bases en miroir, passage central d'un bloc|pont,symétrique
koth-citadelle|Citadelle|koth|medieval|45|22|45|500|o|0|zone@22,6,22;spawn@4,2,4;spawn@40,2,40|degrade:8|tour,creneau,escalier,pont|Zone surélevée avec 4 accès, aucun angle mort pour camper|koth,capture
arene-boss-abysse|Autel de l'abîme|boss_arena|nether|55|28|55|500|o|0|spawn@27,2,4;boss@27,4,40|cone:22|colonne,pont,lumiere_suspendue,cristal|Entrée étroite puis grande dalle ronde, 6 piliers d'abri|boss,donjon
donjon-salle|Salle aux racines|dungeon_room|jungle|25|12|25|500|o|0|entree@12,2,2;sortie@12,2,22;coffre@20,2,12|plat:4|arche,colonne,lumiere_suspendue|Module enchaînable, porte d'entrée et de sortie alignées|donjon,module
prison-carriere|Carrière à paliers|mine|medieval|31|24|31|500|o|0|spawn@15,22,3;pnj@5,22,3|degrade:20|escalier,dalle,lumiere_suspendue|Fosse en terrasses, plateforme de vente en surface|prison,mine
parkour-nuages|Sentier des nuages|parkour|celeste|21|40|121|500|n|0|depart@10,2,4;controle@10,18,60;arrivee@10,36,116|plat:0|dalle,cristal,arche|Sauts de 2 à 3 blocs, +1 au plus par saut, repos tous les 8|parkour,hauteur
tntrun-etages|Trois trames|tntrun|cyber|25|24|25|500|n|0|spawn@12,22,12|plat:0|dalle,barriere,lumiere_suspendue|3 étages espacés de 8 blocs, contour lumineux|tntrun,étages
spleef-banquise|Banquise|spleef|nordique|25|8|25|500|n|0|spawn@12,2,12;spectateur@2,6,12|plat:0|dalle,barriere|Disque de neige cassable, galerie de spectateurs|spleef,neige
buildbattle-parcelles|Ateliers flottants|build_plots|quartz|75|12|75|1000|o|0|spawn@37,2,37|cone:6|dalle,pont,barriere|9 parcelles 21x21 séparées par des allées|créatif,parcelles
ile-skyblock|Îlot d'origine|skyblock_island|jungle|11|10|11|1000|n|0|spawn@5,2,3;coffre@7,2,5|cone:6|cone,arbre_rond|En L, un arbre, un coffre de départ|skyblock,île
village-noel|Village des lanternes|event_lobby|festif|39|20|39|500|o|0|spawn@19,2,4;pnj@19,2,30;cadeau@8,2,20|cone:15|arbre_pin,arche,lumiere_suspendue,dalle|Grand sapin central, chalets, guirlandes entre les toits|noël,événement
$bp$, E'\n')) as line where btrim(line, E' \r\t') <> ''
)
insert into public.mc_map_blueprints (slug, name, structure_type, theme, width, height, depth, spacing_min, barriers, offsets, key_zones, relief, palette_modern, palette_legacy, primitives, build_notes, tags)
select f[1], f[2], f[3], f[4], f[5]::int, f[6]::int, f[7]::int, f[8]::int, f[9] = 'o',
  jsonb_build_object('spawn_yaw', f[10]::int, 'origin', 'angle nord-ouest au niveau du sol'),
  (select coalesce(jsonb_agg(jsonb_build_object('zone', split_part(z, '@', 1), 'at', string_to_array(split_part(z, '@', 2), ',')::int[])), '[]') from unnest(string_to_array(f[11], ';')) as z),
  jsonb_build_object('profile', split_part(f[12], ':', 1), 'below', split_part(f[12], ':', 2)::int),
  palettes.modern, palettes.legacy, string_to_array(f[13], ','), f[14], string_to_array(f[15], ',')
from lignes join palettes on palettes.theme = lignes.f[4]
on conflict (slug) do update set name = excluded.name, structure_type = excluded.structure_type, theme = excluded.theme,
  width = excluded.width, height = excluded.height, depth = excluded.depth, spacing_min = excluded.spacing_min, barriers = excluded.barriers,
  offsets = excluded.offsets, key_zones = excluded.key_zones, relief = excluded.relief, palette_modern = excluded.palette_modern,
  palette_legacy = excluded.palette_legacy, primitives = excluded.primitives, build_notes = excluded.build_notes, tags = excluded.tags;

select count(*) as plans, count(*) filter (where barriers) as avec_barrieres from public.mc_map_blueprints;
