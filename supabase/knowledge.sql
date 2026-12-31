-- Base de connaissances de l'IA : relançable sans risque
create table if not exists public.mc_knowledge (
  slug text primary key,
  always boolean not null default false,
  keywords text[] not null default '{}',
  content text not null
);
alter table public.mc_knowledge enable row level security;
revoke all on public.mc_knowledge from anon, authenticated;
grant select, insert, update, delete on public.mc_knowledge to service_role;

insert into public.mc_knowledge (slug, always, keywords, content) values
('bases', true, '{}', $f$Logique d'un serveur : arrivée au lobby, navigation évidente (boussole ou PNJ), retour par /hub, même identité partout. Automatique : /hub, lobby protégé, barrières, retour au lobby à la connexion et à la mort, monde vide. Une demande vague de serveur = lobby + scoreboard + TAB + menu ou système (8 actions maximum, une seule construction).$f$),
('limites', true, '{}', $f$Indisponible : installer des plugins, claims, mines régénérantes, enchantements custom, boss, quêtes à étapes, équipes de plusieurs joueurs, cosmétiques, version 1.8. N'invente pas d'équivalent trompeur : dis-le dans summary et fais seulement la partie possible.$f$),
('original', true, '{}', $f$Invente noms, libellés, couleurs et mise en page d'après la demande et l'identité du serveur. Aucun nom de serveur, de marque ou de licence existante. Deux couleurs dominantes, une d'accent, des lignes vides pour aérer.$f$),
('lobby', false, '{lobby,hub,spawn,attente}', $f$Lobby : point focal au centre, entrée dégagée, repères lumineux, taille 33 à 41. build_template lobby en variant center, roof, floor et palette ; extra pour un décor thématique.$f$),
('bedwars', false, '{bedwars,lit,eggwars}', $f$BedWars : create_game_menu mode bedwars. Déjà inclus : îles de couleur, lits, générateurs fer, or, diamant, émeraude, PNJ boutique, scoreboard d'équipes. Soigne nom, description et règles.$f$),
('skywars', false, '{skywars,ile}', $f$SkyWars : mode skywars. Inclus : cages, décompte, coffres, bases, château central, carte différente à chaque partie. block = matériau des piliers, assorti au thème.$f$),
('pvp', false, '{duel,pvp,combat,practice,arene,1v1}', $f$PvP : mode duel (arène avec couverts, fer et arc, premier à 5), size 20 à 30. Pour choisir son style : create_system avec un PNJ de kits. Sumo et boxing ne sont pas disponibles.$f$),
('kits', false, '{kit,stuff,equipement}', $f$Kits : create_system, trigger command ou npc, un bouton par kit avec plusieurs give, cooldown 60 à 86400 s, coût en pièces pour les kits premium, toujours un kit gratuit.$f$),
('economie', false, '{economie,boutique,shop,argent,piece,coin,vendeur,achat}', $f$Économie : coinsPerKill 5 à 20, coinsPerMob 1 à 3. Prix : consommable 10 à 30, équipement 100 à 300, prestige 1000 et plus. PNJ boutique, récompense quotidienne (cooldown 86400), %coins% au scoreboard.$f$),
('survie', false, '{survie,survival,smp,vanilla}', $f$Survie : gamerules selon la difficulté voulue (keepInventory, mobGriefing), kit de départ, récompense quotidienne, scoreboard discret. Ne transforme pas le terrain : construis seulement le spawn demandé.$f$),
('skyblock', false, '{skyblock,oneblock,ilot}', $f$SkyBlock : pas de mode dédié. Possible : une île décorative en build_custom (25 blocs de large minimum pour aller dans le vide), PNJ marchand, kit de départ. Les îles par joueur ne sont pas automatisées.$f$),
('prison', false, '{prison,mine,rankup}', $f$Prison : pas de mine qui se régénère ni d'auto-vente. Possible : décor de mine, PNJ vendeur de pioches, grades à paliers, pièces par monstre.$f$),
('faction', false, '{faction,hcf,clan,raid}', $f$Factions : pas de claims ni d'équipes. Possible : spawn fortifié (build_template castle), kits de combat, pièces par élimination, grades.$f$),
('grades', false, '{grade,rang,rank,vip,prefix,permission,staff}', $f$Grades : configure_luckperms_group, nom en minuscules, préfixe court (lettres, chiffres, [ ] & + * _ - seulement), hiérarchie lisible. Permissions possibles : essentials home, sethome, spawn, tpa, msg, warp, back, kit.$f$),
('scoreboard', false, '{scoreboard,tableau,sidebar,stats}', $f$Scoreboard : titre court, 8 à 12 lignes en blocs : joueur (%player%, %rank%), serveur (%online%/%max%, %ping%), stats (%kills%, %deaths%, %coins%), pied de page.$f$),
('tab', false, '{tab,liste}', $f$TAB : en-tête avec nom du serveur et accroche, pied avec joueurs et ping, nameFormat avec %rank% puis %player%.$f$),
('menu', false, '{menu,boussole,selecteur,jeux,mini}', $f$Menu : 3 à 6 jeux variés, noms liés au thème, description de moins de 40 caractères, 4 à 6 règles. Modes : parkour, tntrun, spleef, skywars, bedwars, duel.$f$),
('parkour', false, '{parkour,jump,saut}', $f$Parkour : size = nombre de sauts (12 facile, 20 moyen, 30 difficile), différent à chaque essai. Proposer plusieurs difficultés dans le menu.$f$),
('arcade', false, '{tnt,spleef,party,arcade}', $f$Arcade : tntrun (le sol disparaît) size 18 à 30, spleef (casser le sol) size 16 à 24, blocs colorés.$f$),
('evenement', false, '{event,evenement,quotidien,recompense,noel,halloween}', $f$Événement : PNJ ou commande de récompense, titre d'annonce, palette et textes de saison. Pas de planification horaire.$f$),
('hybride', false, '{invente,nouveau,hybride,melange}', $f$Mode inventé : combine un mode existant, un système (PNJ, kits, pièces) et un scoreboard. Explique dans summary la règle obtenue, sans promettre de mécanique absente.$f$),
('commandes', false, '{commande,command}', $f$Commande personnalisée : create_system, trigger command, name sans /, boutons exécutés directement (message, give, effect, heal, spawn, coins). /hub, /lobby et /spawn existent déjà.$f$),
('accueil', false, '{regle,reglement,discord,bienvenue,accueil}', $f$Accueil : commande de règles avec un effet message par règle (5 à 7), et un élément trigger join avec titre et message de bienvenue.$f$)
on conflict (slug) do update set always = excluded.always, keywords = excluded.keywords, content = excluded.content;

notify pgrst, 'reload schema';
select count(*) as fiches from public.mc_knowledge;
