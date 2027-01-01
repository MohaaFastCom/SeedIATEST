package fr.seedai;

import com.google.gson.JsonObject;
import java.util.*;
import net.kyori.adventure.text.serializer.legacy.LegacyComponentSerializer;
import org.bukkit.*;
import org.bukkit.block.*;
import org.bukkit.block.data.type.Bed;
import org.bukkit.block.data.type.Leaves;
import org.bukkit.entity.*;
import org.bukkit.event.*;
import org.bukkit.event.block.*;
import org.bukkit.event.entity.*;
import org.bukkit.event.inventory.InventoryClickEvent;
import org.bukkit.event.player.*;
import org.bukkit.inventory.*;
import org.bukkit.scoreboard.*;

/** SkyWars, BedWars et duel : carte générée à chaque partie, haut dans le ciel. */
final class Pvp implements Listener {
    private static final class Match {
        String mode; int index, joined, wait = 20, age; boolean started;
        Location center, lobby;
        final List<Location> spawns = new ArrayList<>();
        final Set<Block> map = new LinkedHashSet<>();
        final Set<Block> glass = new HashSet<>();
        final Map<UUID, Integer> players = new HashMap<>();
        final Map<UUID, Integer> kills = new HashMap<>();
        final Map<Block, Integer> beds = new HashMap<>();
        final Set<Integer> teams = new TreeSet<>();
        final Map<UUID, Scoreboard> boards = new HashMap<>();
        final List<Location> mids = new ArrayList<>();
        final Map<UUID, Long> down = new HashMap<>(); // en spectateur jusqu'à cette heure
    }
    private static final class Shop implements InventoryHolder {
        Inventory inventory;
        @Override public Inventory getInventory() { return inventory; }
    }
    private record Offer(Material item, int amount, Material money, int price) {}
    private static final List<Offer> OFFERS = List.of(
        new Offer(Material.WHITE_WOOL, 16, Material.IRON_INGOT, 4), new Offer(Material.STONE_SWORD, 1, Material.IRON_INGOT, 10),
        new Offer(Material.IRON_SWORD, 1, Material.GOLD_INGOT, 6), new Offer(Material.BOW, 1, Material.GOLD_INGOT, 8),
        new Offer(Material.ARROW, 8, Material.GOLD_INGOT, 2), new Offer(Material.GOLDEN_APPLE, 1, Material.GOLD_INGOT, 3),
        new Offer(Material.SHEARS, 1, Material.IRON_INGOT, 20), new Offer(Material.TNT, 1, Material.GOLD_INGOT, 4),
        new Offer(Material.DIAMOND_SWORD, 1, Material.EMERALD, 4), new Offer(Material.ENDER_PEARL, 1, Material.EMERALD, 3),
        new Offer(Material.DIAMOND_CHESTPLATE, 1, Material.DIAMOND, 6),
        new Offer(Material.OAK_PLANKS, 16, Material.GOLD_INGOT, 4), new Offer(Material.END_STONE, 12, Material.IRON_INGOT, 24), new Offer(Material.IRON_PICKAXE, 1, Material.IRON_INGOT, 10),
        new Offer(Material.IRON_AXE, 1, Material.IRON_INGOT, 10), new Offer(Material.IRON_BOOTS, 1, Material.GOLD_INGOT, 12), new Offer(Material.IRON_LEGGINGS, 1, Material.GOLD_INGOT, 16),
        new Offer(Material.DIAMOND_BOOTS, 1, Material.EMERALD, 6), new Offer(Material.SUGAR, 1, Material.EMERALD, 1), new Offer(Material.RABBIT_FOOT, 1, Material.EMERALD, 1),
        new Offer(Material.PHANTOM_MEMBRANE, 1, Material.EMERALD, 2));
    private static final String[] COLORS = {"RED", "BLUE", "GREEN", "YELLOW", "CYAN", "PINK", "WHITE", "ORANGE"};
    private static final String[] NAMES = {"&cRouge", "&9Bleu", "&aVert", "&eJaune", "&bCyan", "&dRose", "&fBlanc", "&6Orange"};
    // sol, sous-sol, tronc, feuillage
    private static final Material[][] BIOMES = {
        {Material.GRASS_BLOCK, Material.DIRT, Material.OAK_LOG, Material.OAK_LEAVES},
        {Material.SAND, Material.SANDSTONE, Material.STRIPPED_OAK_LOG, Material.ACACIA_LEAVES},
        {Material.SNOW_BLOCK, Material.STONE, Material.SPRUCE_LOG, Material.SPRUCE_LEAVES},
        {Material.CRIMSON_NYLIUM, Material.NETHERRACK, Material.CRIMSON_STEM, Material.NETHER_WART_BLOCK},
        {Material.END_STONE, Material.END_STONE, Material.PURPUR_PILLAR, Material.PURPUR_BLOCK},
        {Material.PINK_CONCRETE_POWDER, Material.CALCITE, Material.CHERRY_LOG, Material.CHERRY_LEAVES},
        {Material.MOSS_BLOCK, Material.DEEPSLATE, Material.DARK_OAK_LOG, Material.DARK_OAK_LEAVES}};

    private final SeedBridge plugin;
    private final Map<Integer, Match> matches = new HashMap<>();
    private final Random random = new Random();
    private int ticks;

    Pvp(SeedBridge plugin) {
        this.plugin = plugin;
        Bukkit.getPluginManager().registerEvents(this, plugin);
        Bukkit.getScheduler().runTaskTimer(plugin, this::tick, 20L, 2L);
    }

    private static net.kyori.adventure.text.Component text(String s) { return LegacyComponentSerializer.legacyAmpersand().deserialize(s); }
    private Match of(Player p) { return matches.values().stream().filter(m -> m.players.containsKey(p.getUniqueId())).findFirst().orElse(null); }
    boolean has(Player p) { return of(p) != null; }

    private void set(Match m, Location at, Material type) {
        Block b = at.getBlock();
        b.setType(type, false);
        if (b.getBlockData() instanceof Leaves leaves) { leaves.setPersistent(true); b.setBlockData(leaves, false); }
        m.map.add(b);
    }

    /** Île flottante irrégulière : surface bruitée et dessous en cône. */
    private void island(Match m, Location c, int radius, Material[] biome, Material accent, boolean tree) {
        double phase = random.nextDouble() * 6;
        int depth = Math.min(radius, 12);
        for (int y = 0; y < depth; y++) {
            double r = radius * (1 - (double) y / depth);
            for (int x = -radius - 1; x <= radius + 1; x++) for (int z = -radius - 1; z <= radius + 1; z++) {
                double edge = r + Math.sin(Math.atan2(z, x) * 3 + phase) * 0.9 + random.nextDouble() * 0.4;
                if (Math.hypot(x, z) <= edge) set(m, c.clone().add(x, -y, z), y == 0 ? (random.nextInt(12) == 0 ? accent : biome[0]) : biome[1]);
            }
        }
        if (!tree) return;
        tree(m, c.clone().add(radius - 3, 1, radius / 3), biome);
    }

    private void tree(Match m, Location trunk, Material[] biome) {
        int height = 3 + random.nextInt(3);
        for (int y = 0; y < height; y++) set(m, trunk.clone().add(0, y, 0), biome[2]);
        for (int x = -2; x <= 2; x++) for (int y = -1; y <= 1; y++) for (int z = -2; z <= 2; z++)
            if (x * x + y * y * 2 + z * z <= 5) { Location leaf = trunk.clone().add(x, height + y, z); if (leaf.getBlock().getType().isAir()) set(m, leaf, biome[3]); }
    }

    private Match create(int index, String mode, Material accent, int size) {
        Match m = new Match();
        m.index = index; m.mode = mode;
        m.center = plugin.skySlot(plugin.voidWorld());
        Material[] biome = BIOMES[random.nextInt(BIOMES.length)];
        if (mode.equals("duel")) {
            int r = Math.max(20, Math.min(38, size + 8));
            island(m, m.center, r, biome, accent, true);
            for (int i = 0; i < 25 + random.nextInt(15); i++) {
                Location cover = m.center.clone().add(random.nextInt(r) - r / 2, 1, random.nextInt(r) - r / 2);
                for (int y = 0; y < 1 + random.nextInt(3); y++) set(m, cover.clone().add(0, y, 0), accent);
            }
            for (int i = 0; i < 8; i++) m.spawns.add(m.center.clone().add(Math.cos(i * Math.PI / 4) * (r - 3), 1, Math.sin(i * Math.PI / 4) * (r - 3)));
        } else {
            int count = 8, ring = 55 + random.nextInt(12);
            double turn = random.nextDouble() * Math.PI;
            for (int i = 0; i < count; i++) {
                double a = turn + i * 2 * Math.PI / count;
                Location c = m.center.clone().add(Math.round(Math.cos(a) * ring), 0, Math.round(Math.sin(a) * ring));
                island(m, c, 9, biome, accent, true);
                m.spawns.add(c.clone().add(0.5, 1, 0.5));
                Material team = Material.valueOf(COLORS[i] + "_CONCRETE");
                for (int x = -4; x <= 4; x++) for (int z = -4; z <= 4; z++) if (Math.max(Math.abs(x), Math.abs(z)) == 4) set(m, c.clone().add(x, 6, z), team);
                for (int x : new int[] {-4, 4}) for (int z : new int[] {-4, 4}) {
                    for (int y = 1; y < 6; y++) set(m, c.clone().add(x, y, z), accent);
                    set(m, c.clone().add(x, 7, z), Material.SEA_LANTERN);
                }
                if (mode.equals("skywars")) { set(m, c.clone().add(-3, 1, 0), Material.CHEST); set(m, c.clone().add(-3, 1, 2), Material.CHEST); }
            }
            int big = 20 + random.nextInt(6);
            island(m, m.center, big, biome, accent, false);
            // Château central avec portes, créneaux et tours
            for (int x = -10; x <= 10; x++) for (int z = -10; z <= 10; z++) {
                if (Math.max(Math.abs(x), Math.abs(z)) != 10 || Math.min(Math.abs(x), Math.abs(z)) <= 2) continue;
                for (int y = 1; y <= 4; y++) set(m, m.center.clone().add(x, y, z), Material.STONE_BRICKS);
                if ((x + z) % 2 == 0) set(m, m.center.clone().add(x, 5, z), accent);
            }
            for (int x : new int[] {-10, 10}) for (int z : new int[] {-10, 10}) {
                for (int dx = -1; dx <= 1; dx++) for (int dz = -1; dz <= 1; dz++) for (int y = 1; y <= 9; y++) set(m, m.center.clone().add(x + dx, y, z + dz), y == 9 || y == 5 ? accent : Material.STONE_BRICKS);
                set(m, m.center.clone().add(x, 10, z), Material.SEA_LANTERN);
            }
            set(m, m.center, Material.EMERALD_BLOCK);
            for (int i = 0; i < 6; i++) tree(m, m.center.clone().add(Math.round(Math.cos(i) * (big - 6)), 1, Math.round(Math.sin(i) * (big - 6))), biome);
            for (int i = 0; i < 4; i++) {
                double a = turn + (i + 0.5) * Math.PI / 2;
                Location mid = m.center.clone().add(Math.round(Math.cos(a) * ring * 0.62), random.nextInt(5) - 2, Math.round(Math.sin(a) * ring * 0.62));
                island(m, mid, 9 + random.nextInt(3), biome, accent, true);
                set(m, mid, Material.DIAMOND_BLOCK);
                m.mids.add(mid.clone().add(0.5, 1.5, 0.5));
                for (int x = -3; x <= 3; x++) for (int z = -3; z <= 3; z++) if (Math.max(Math.abs(x), Math.abs(z)) == 3) set(m, mid.clone().add(x, 5, z), accent);
                for (int x : new int[] {-3, 3}) for (int z : new int[] {-3, 3}) for (int y = 1; y < 5; y++) set(m, mid.clone().add(x, y, z), Material.STONE_BRICKS);
            }
            for (int i = 0; i < 6 && mode.equals("skywars"); i++) set(m, m.center.clone().add(Math.round(Math.cos(i * Math.PI / 3) * 9), 1, Math.round(Math.sin(i * Math.PI / 3) * 9)), Material.CHEST);
        }
        // Salle d'attente en verre au-dessus de la carte
        m.lobby = m.center.clone().add(0.5, 21, 0.5);
        for (int x = -5; x <= 5; x++) for (int z = -5; z <= 5; z++) for (int y = 20; y <= 22; y++)
            if (y == 20 || Math.abs(x) == 5 || Math.abs(z) == 5) { Location at = m.center.clone().add(x, y, z); set(m, at, Material.LIGHT_BLUE_STAINED_GLASS); m.glass.add(at.getBlock()); }
        for (int x : new int[] {-5, 5}) for (int z : new int[] {-5, 5}) for (int y = 21; y <= 24; y++) {
            Location at = m.center.clone().add(x, y, z);
            set(m, at, y == 24 ? Material.SEA_LANTERN : Material.QUARTZ_PILLAR); m.glass.add(at.getBlock());
        }
        return m;
    }

    void join(Player p, int index, JsonObject game) {
        Match m = matches.get(index);
        if (m != null && m.started && !m.mode.equals("duel")) { p.sendMessage("Partie en cours, attends la fin."); return; }
        if (m == null) {
            Material accent = Material.matchMaterial(game.get("block").getAsString());
            m = create(index, game.get("mode").getAsString(), accent == null || !accent.isSolid() ? Material.STONE_BRICKS : accent, game.get("size").getAsInt());
            matches.put(index, m);
        }
        int slot = 0;
        while (m.players.containsValue(slot)) slot++;
        if (slot >= m.spawns.size()) { p.sendMessage("Partie complète."); return; }
        plugin.games.save(p);
        m.players.put(p.getUniqueId(), slot);
        m.joined++;
        if (m.started) respawn(p, m); else { if (m.mode.equals("bedwars")) p.teleport(m.lobby); else { cage(m, m.spawns.get(slot)); p.teleport(m.spawns.get(slot).clone().add(0, 4, 0)); } p.sendMessage(text("&e" + game.get("name").getAsString() + " &7: début dans " + m.wait + " s")); }
    }

    private void cage(Match m, Location spawn) {
        for (int x = -1; x <= 1; x++) for (int z = -1; z <= 1; z++) for (int y = 3; y <= 7; y++)
            if (y == 3 || y == 7 || x != 0 || z != 0) { Location at = spawn.clone().add(x, y, z); set(m, at, Material.GLASS); m.glass.add(at.getBlock()); }
    }

    private void announce(Match m, String title, String sub, Sound sound) {
        for (UUID id : m.players.keySet()) {
            Player p = Bukkit.getPlayer(id);
            if (p == null) continue;
            p.showTitle(net.kyori.adventure.title.Title.title(text(title), text(sub)));
            p.playSound(p.getLocation(), sound, 1f, 1f);
        }
    }

    private void win(Player p) {
        p.showTitle(net.kyori.adventure.title.Title.title(text("&6&lVICTOIRE !"), text("&eBien joué " + p.getName())));
        p.playSound(p.getLocation(), Sound.UI_TOAST_CHALLENGE_COMPLETE, 1f, 1f);
        String path = "stats." + p.getUniqueId() + ".wins";
        plugin.getConfig().set(path, plugin.getConfig().getInt(path) + 1);
        plugin.saveConfig();
    }

    private void respawn(Player p, Match m) {
        int slot = m.players.get(p.getUniqueId());
        p.getInventory().clear();
        p.setHealth(p.getAttribute(org.bukkit.attribute.Attribute.MAX_HEALTH).getValue());
        p.setFoodLevel(20); p.setFallDistance(0); p.setFireTicks(0);
        p.teleport(m.spawns.get(slot).clone().add(0, m.age == 0 && !m.mode.equals("bedwars") ? 4 : 0, 0));
        PlayerInventory inv = p.getInventory();
        if (m.mode.equals("duel")) {
            inv.addItem(new ItemStack(Material.IRON_SWORD), new ItemStack(Material.BOW), new ItemStack(Material.ARROW, 16), new ItemStack(Material.GOLDEN_APPLE, 2));
            inv.setChestplate(new ItemStack(Material.IRON_CHESTPLATE)); inv.setBoots(new ItemStack(Material.IRON_BOOTS));
        } else if (m.mode.equals("bedwars")) {
            inv.addItem(new ItemStack(Material.WOODEN_SWORD));
            inv.setItem(7, plugin.games.item("shop", Material.EMERALD, "&aBoutique", "Clic droit"));
        }
        if (m.mode.equals("bedwars")) {
            ItemStack shirt = new ItemStack(Material.LEATHER_CHESTPLATE);
            org.bukkit.inventory.meta.LeatherArmorMeta meta = (org.bukkit.inventory.meta.LeatherArmorMeta) shirt.getItemMeta();
            meta.setColor(DyeColor.valueOf(COLORS[slot].equals("GREEN") ? "LIME" : COLORS[slot]).getColor());
            shirt.setItemMeta(meta);
            inv.setChestplate(shirt);
        }
    }

    private void begin(Match m) {
        m.started = true;
        announce(m, "&a&lC'EST PARTI !", "&7Bonne chance", Sound.ENTITY_ENDER_DRAGON_GROWL);
        m.glass.forEach(b -> b.setType(Material.AIR, false));
        for (Block b : m.map) if (b.getState() instanceof org.bukkit.block.Chest chest) {
            List<ItemStack> loot = new ArrayList<>(List.of(new ItemStack(Material.STONE_SWORD), new ItemStack(Material.OAK_PLANKS, 64), new ItemStack(Material.OAK_PLANKS, 64), new ItemStack(Material.COOKED_BEEF, 8),
                new ItemStack(Material.BOW), new ItemStack(Material.ARROW, 8), new ItemStack(Material.IRON_CHESTPLATE), new ItemStack(Material.IRON_PICKAXE),
                new ItemStack(Material.SNOWBALL, 16), new ItemStack(Material.ENDER_PEARL), new ItemStack(Material.IRON_SWORD), new ItemStack(Material.IRON_HELMET)));
            Collections.shuffle(loot);
            for (int i = 0; i < 7; i++) chest.getBlockInventory().setItem(random.nextInt(27), loot.get(i));
        }
        m.teams.addAll(m.players.values());
        for (UUID id : m.players.keySet()) {
            int slot = m.players.get(id);
            if (m.mode.equals("bedwars")) {
                Block foot = m.spawns.get(slot).clone().add(-3, 0, 0).getBlock();
                Material type = Material.valueOf(COLORS[slot] + "_BED");
                for (Bed.Part part : Bed.Part.values()) {
                    Block b = part == Bed.Part.HEAD ? foot.getRelative(BlockFace.SOUTH) : foot;
                    Bed bed = (Bed) type.createBlockData();
                    bed.setPart(part); bed.setFacing(BlockFace.SOUTH);
                    b.setBlockData(bed, false); m.map.add(b); m.beds.put(b, slot);
                }
                Villager npc = m.center.getWorld().spawn(m.spawns.get(slot).clone().add(2, 0, -2), Villager.class);
                npc.setAI(false); npc.setInvulnerable(true); npc.setPersistent(false);
                npc.customName(text("&a&lBoutique")); npc.setCustomNameVisible(true);
                npc.addScoreboardTag("seedai_shop");
            }
            Player p = Bukkit.getPlayer(id);
            if (p != null) respawn(p, m);
        }
    }

    /** Appelé par Games avant de restaurer l'inventaire. */
    void remove(Player p) {
        Match m = of(p);
        if (m == null) return;
        m.players.remove(p.getUniqueId());
        m.down.remove(p.getUniqueId());
        m.boards.remove(p.getUniqueId());
        p.setScoreboard(Bukkit.getScoreboardManager().getMainScoreboard());
        if (m.players.isEmpty()) clear(m);
        else if (m.started && m.players.size() == 1 && m.joined > 1 && !m.mode.equals("duel")) {
            Player winner = Bukkit.getPlayer(m.players.keySet().iterator().next());
            if (winner != null) { Bukkit.broadcast(text("&6" + winner.getName() + " remporte le " + m.mode + " !")); win(winner); plugin.games.leave(winner); }
        }
    }

    private void clear(Match m) {
        matches.remove(m.index);
        for (Block b : m.map) if (b.getState() instanceof org.bukkit.block.Chest chest) chest.getBlockInventory().clear();
        m.map.forEach(b -> b.setType(Material.AIR, false));
        m.center.getWorld().getNearbyEntities(m.center, 100, 60, 100, e -> e instanceof Item || e instanceof AbstractArrow || e.getScoreboardTags().contains("seedai_shop")).forEach(Entity::remove);
    }

    void end() {
        for (Match m : List.copyOf(matches.values())) {
            for (UUID id : List.copyOf(m.players.keySet())) { Player p = Bukkit.getPlayer(id); if (p != null) plugin.games.leave(p); }
        }
    }

    private void countdown(Player p, long seconds) {
        p.showTitle(net.kyori.adventure.title.Title.title(text("&c&lMORT"), text("&7Réapparition dans &e" + seconds + " s"),
            net.kyori.adventure.title.Title.Times.times(java.time.Duration.ZERO, java.time.Duration.ofMillis(1200), java.time.Duration.ZERO)));
    }

    private void down(Player p, Match m) {
        int delay = plugin.games.respawnDelay(m.mode);
        if (delay == 0) { respawn(p, m); return; }
        m.down.put(p.getUniqueId(), System.currentTimeMillis() + delay * 1000L);
        p.getInventory().clear();
        p.setFallDistance(0); p.setFireTicks(0);
        p.setGameMode(GameMode.SPECTATOR);
        p.teleport(m.lobby);
        countdown(p, delay);
    }

    private void die(Player p, Match m, Player killer) {
        if (m.down.containsKey(p.getUniqueId())) return;
        int score = killer == null || killer.equals(p) ? 0 : m.kills.merge(killer.getUniqueId(), 1, Integer::sum);
        if (score > 0 && m.mode.equals("duel")) {
            killer.sendMessage(score + " / 5 éliminations");
            if (score >= 5) { Bukkit.broadcast(text("&6" + killer.getName() + " gagne le duel !")); win(killer); for (UUID id : List.copyOf(m.players.keySet())) plugin.games.leave(Bukkit.getPlayer(id)); return; }
        }
        if (m.mode.equals("duel") || m.beds.containsValue(m.players.get(p.getUniqueId()))) down(p, m);
        else { plugin.games.leave(p); p.showTitle(net.kyori.adventure.title.Title.title(text("&c&lÉLIMINÉ"), text("&7/hub ou boussole pour rejouer"))); }
    }

    private void tick() {
        ticks += 2;
        for (Match m : List.copyOf(matches.values())) {
            for (UUID id : List.copyOf(m.players.keySet())) {
                Player p = Bukkit.getPlayer(id);
                if (p == null || !m.players.containsKey(id)) continue;
                Long until = m.down.get(id);
                if (until != null) {
                    long left = until - System.currentTimeMillis();
                    if (left <= 0) {
                        m.down.remove(id);
                        if (p.getGameMode() == GameMode.SPECTATOR) p.setSpectatorTarget(null);
                        p.setGameMode(GameMode.SURVIVAL);
                        respawn(p, m);
                    } else if (ticks % 20 == 0) countdown(p, (left + 999) / 1000);
                    continue;
                }
                boolean fell = !p.getWorld().equals(m.center.getWorld()) || p.getLocation().getY() < m.center.getY() - 25;
                if (fell && m.started) die(p, m, p.getKiller()); else if (fell) p.teleport(m.lobby);
            }
            if (ticks % 20 != 0 || m.players.isEmpty()) continue;
            if (!m.started) {
                if (--m.wait <= 0) begin(m);
                else if (m.wait <= 5 || m.wait == 10) announce(m, "&e&l" + m.wait, "&7Prépare-toi", Sound.BLOCK_NOTE_BLOCK_HAT);
            } else {
                m.age++;
                if (m.mode.equals("bedwars")) {
                    m.players.values().forEach(slot -> m.center.getWorld().dropItem(m.spawns.get(slot), new ItemStack(Material.IRON_INGOT)));
                    if (m.age % 5 == 0) m.players.values().forEach(slot -> m.center.getWorld().dropItem(m.spawns.get(slot), new ItemStack(Material.GOLD_INGOT)));
                    if (m.age % 30 == 0) m.mids.forEach(at -> m.center.getWorld().dropItem(at, new ItemStack(Material.DIAMOND)));
                    if (m.age % 45 == 0) m.center.getWorld().dropItem(m.center.clone().add(0.5, 1.5, 0.5), new ItemStack(Material.EMERALD));
                }
            }
            board(m);
        }
    }

    /** Scoreboard propre à la partie : équipes, lits, chronomètre, éliminations. */
    private void board(Match m) {
        for (UUID id : m.players.keySet()) {
            Player p = Bukkit.getPlayer(id);
            if (p == null) continue;
            List<String> lines = new ArrayList<>(List.of("&7" + java.time.LocalDate.now().format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yy")), ""));
            if (!m.started) lines.addAll(List.of("Mode : &a" + m.mode, "Joueurs : &a" + m.players.size() + "/" + m.spawns.size(), "", "Début dans &a" + m.wait + " s"));
            else {
                if (m.mode.equals("bedwars")) lines.addAll(List.of("Diamant dans &b" + (30 - m.age % 30) + " s", "Émeraude dans &a" + (45 - m.age % 45) + " s", ""));
                else lines.addAll(List.of("Temps : &a" + String.format("%d:%02d", m.age / 60, m.age % 60), ""));
                for (int slot : m.teams) {
                    String state = m.beds.containsValue(slot) ? "&a✔" : m.players.containsValue(slot) ? (m.mode.equals("duel") ? "&a●" : "&e1") : "&c✘";
                    lines.add(NAMES[slot] + " &f: " + state + (slot == m.players.get(id) ? " &7(toi)" : ""));
                }
                lines.addAll(List.of("", "Éliminations : &a" + m.kills.getOrDefault(id, 0)));
            }
            // Personnalisation réservée aux parties BedWars : le hub (hud.sidebar) n'est jamais lu ici
            String title = null;
            if (m.mode.equals("bedwars")) {
                title = plugin.getConfig().getString("hud.bedwars.title");
                List<String> custom = plugin.getConfig().getStringList("hud.bedwars.lines");
                if (!custom.isEmpty()) {
                    List<String> teams = new ArrayList<>();
                    for (int slot : m.teams) teams.add(NAMES[slot] + " &f: " + (m.beds.containsValue(slot) ? "&a✔" : m.players.containsValue(slot) ? "&e1" : "&c✘"));
                    List<String> out = new ArrayList<>();
                    for (String l : custom) {
                        if (l.contains("%teams%")) out.addAll(teams);
                        else out.add(l.replace("%player%", p.getName()).replace("%online%", String.valueOf(m.players.size())).replace("%max%", String.valueOf(m.spawns.size()))
                            .replace("%kills%", String.valueOf(m.kills.getOrDefault(id, 0))).replace("%ping%", String.valueOf(p.getPing())));
                    }
                    lines = out;
                }
            }
            Scoreboard board = m.boards.computeIfAbsent(id, k -> Bukkit.getScoreboardManager().getNewScoreboard());
            Objective o = board.getObjective("match");
            if (o == null) {
                o = board.registerNewObjective("match", Criteria.DUMMY, text("&e&l" + m.mode.toUpperCase(Locale.ROOT)));
                o.setDisplaySlot(DisplaySlot.SIDEBAR);
                o.numberFormat(io.papermc.paper.scoreboard.numbers.NumberFormat.blank());
            }
            if (title != null) o.displayName(text(title));
            for (int i = 0; i < 15; i++) {
                if (i >= lines.size()) { board.resetScores("l" + i); continue; }
                Score line = o.getScore("l" + i);
                line.setScore(15 - i);
                line.customName(text(lines.get(i)));
            }
            if (p.getScoreboard() != board) p.setScoreboard(board);
        }
    }

    @EventHandler public void onExplode(EntityExplodeEvent e) {
        for (Match m : matches.values()) if (e.getLocation().getWorld().equals(m.center.getWorld()) && e.getLocation().distanceSquared(m.center) < 14400)
            e.blockList().removeIf(b -> !m.map.contains(b) || !(b.getType().name().endsWith("WOOL") || b.getType().name().endsWith("PLANKS")));
    }

    @EventHandler public void onDamage(EntityDamageEvent e) {
        if (!(e.getEntity() instanceof Player p)) return;
        Match m = of(p);
        if (m == null) return;
        if (!m.started || e.getCause() == EntityDamageEvent.DamageCause.FALL && m.age < 5) { e.setCancelled(true); return; }
        if (e.getFinalDamage() < p.getHealth()) return;
        e.setCancelled(true);
        Player killer = p.getKiller();
        if (e instanceof EntityDamageByEntityEvent hit) {
            if (hit.getDamager() instanceof Player a) killer = a;
            else if (hit.getDamager() instanceof Projectile shot && shot.getShooter() instanceof Player a) killer = a;
        }
        Player by = killer;
        Bukkit.getScheduler().runTask(plugin, () -> { if (of(p) == m) die(p, m, by); });
    }

    @EventHandler public void onPlace(BlockPlaceEvent e) {
        Match m = of(e.getPlayer());
        if (m == null) return;
        if (!m.started || m.mode.equals("duel") || plugin.games.tag(e.getItemInHand()) != null || !e.getBlockReplacedState().getType().isAir()) e.setCancelled(true);
        else if (e.getBlock().getType() == Material.TNT) {
            Block b = e.getBlock();
            Bukkit.getScheduler().runTask(plugin, () -> { b.setType(Material.AIR); b.getWorld().spawn(b.getLocation().add(0.5, 0, 0.5), TNTPrimed.class).setFuseTicks(50); });
        } else m.map.add(e.getBlock());
    }

    @EventHandler public void onBreak(BlockBreakEvent e) {
        Match m = of(e.getPlayer());
        if (m == null) { if (matches.values().stream().anyMatch(x -> x.map.contains(e.getBlock()))) e.setCancelled(true); return; }
        Block b = e.getBlock();
        Integer owner = m.beds.get(b);
        if (!m.started || m.mode.equals("duel") || !m.map.contains(b)) e.setCancelled(true);
        else if (owner != null) {
            e.setCancelled(true);
            if (owner.equals(m.players.get(e.getPlayer().getUniqueId()))) return;
            m.beds.entrySet().removeIf(x -> { if (!x.getValue().equals(owner)) return false; x.getKey().setType(Material.AIR, false); return true; });
            Bukkit.broadcast(text("&c" + e.getPlayer().getName() + " a détruit un lit !"));
        } else if (m.mode.equals("bedwars") && !b.getType().name().endsWith("WOOL")) e.setCancelled(true);
    }

    @EventHandler public void onDrop(PlayerDropItemEvent e) { if (has(e.getPlayer()) && plugin.games.tag(e.getItemDrop().getItemStack()) != null) e.setCancelled(true); }

    @EventHandler public void onUse(PlayerInteractEvent e) {
        if (!e.getAction().isRightClick() || !"shop".equals(plugin.games.tag(e.getItem()))) return;
        e.setCancelled(true);
        shop(e.getPlayer());
    }

    @EventHandler public void onNpc(PlayerInteractEntityEvent e) {
        if (!e.getRightClicked().getScoreboardTags().contains("seedai_shop")) return;
        e.setCancelled(true);
        Bukkit.getScheduler().runTask(plugin, () -> shop(e.getPlayer()));
    }

    private static String label(Material m) {
        return switch (m) {
            case IRON_INGOT -> "&fFer"; case GOLD_INGOT -> "&6Or"; case DIAMOND -> "&bDiamant"; case EMERALD -> "&2Émeraude";
            case SUGAR -> "Potion de vitesse"; case RABBIT_FOOT -> "Potion de saut"; case PHANTOM_MEMBRANE -> "Potion d'invisibilité";
            default -> m.name().toLowerCase(Locale.ROOT).replace('_', ' ');
        };
    }

    private void shop(Player p) {
        Shop shop = new Shop();
        shop.inventory = Bukkit.createInventory(shop, 54, text("&8Achat rapide"));
        for (int i = 0; i < OFFERS.size(); i++) {
            Offer o = OFFERS.get(i);
            shop.inventory.setItem(10 + i / 7 * 9 + i % 7, plugin.games.item("offer", o.item(), "&a" + o.amount() + "x " + label(o.item()), "&7Prix : " + o.price() + " " + label(o.money())));
        }
        plugin.games.fill(shop.inventory);
        p.openInventory(shop.inventory);
    }

    @EventHandler public void onClick(InventoryClickEvent e) {
        if (!(e.getInventory().getHolder() instanceof Shop) || !(e.getWhoClicked() instanceof Player p)) return;
        e.setCancelled(true);
        int row = e.getRawSlot() / 9 - 1, col = e.getRawSlot() % 9 - 1, index = row * 7 + col;
        if (row < 0 || col < 0 || col > 6 || index >= OFFERS.size()) return;
        Offer o = OFFERS.get(index);
        if (!p.getInventory().containsAtLeast(new ItemStack(o.money()), o.price())) { p.sendMessage("Pas assez de ressources."); return; }
        p.getInventory().removeItem(new ItemStack(o.money(), o.price()));
        p.playSound(p.getLocation(), Sound.ENTITY_EXPERIENCE_ORB_PICKUP, 1f, 1f);
        switch (o.item()) {
            case SUGAR -> effect(p, "speed"); case RABBIT_FOOT -> effect(p, "jump_boost"); case PHANTOM_MEMBRANE -> effect(p, "invisibility");
            case IRON_BOOTS, DIAMOND_BOOTS -> p.getInventory().setBoots(new ItemStack(o.item()));
            case IRON_LEGGINGS -> p.getInventory().setLeggings(new ItemStack(o.item()));
            case DIAMOND_CHESTPLATE -> p.getInventory().setChestplate(new ItemStack(o.item()));
            default -> p.getInventory().addItem(new ItemStack(o.item(), o.amount()));
        }
    }

    private void effect(Player p, String name) {
        p.addPotionEffect(new org.bukkit.potion.PotionEffect(org.bukkit.potion.PotionEffectType.getByKey(NamespacedKey.minecraft(name)), 900, 1));
    }
}
