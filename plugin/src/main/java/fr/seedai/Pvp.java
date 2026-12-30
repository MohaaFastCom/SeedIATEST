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
        new Offer(Material.SHEARS, 1, Material.IRON_INGOT, 20));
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
        for (int y = 0; y < radius; y++) {
            double r = radius * (1 - (double) y / radius);
            for (int x = -radius - 1; x <= radius + 1; x++) for (int z = -radius - 1; z <= radius + 1; z++) {
                double edge = r + Math.sin(Math.atan2(z, x) * 3 + phase) * 0.9 + random.nextDouble() * 0.4;
                if (Math.hypot(x, z) <= edge) set(m, c.clone().add(x, -y, z), y == 0 ? (random.nextInt(12) == 0 ? accent : biome[0]) : biome[1]);
            }
        }
        if (!tree) return;
        Location trunk = c.clone().add(radius - 2, 1, radius / 3);
        int height = 3 + random.nextInt(3);
        for (int y = 0; y < height; y++) set(m, trunk.clone().add(0, y, 0), biome[2]);
        for (int x = -2; x <= 2; x++) for (int y = -1; y <= 1; y++) for (int z = -2; z <= 2; z++)
            if (x * x + y * y * 2 + z * z <= 5) { Location leaf = trunk.clone().add(x, height + y, z); if (leaf.getBlock().getType().isAir()) set(m, leaf, biome[3]); }
    }

    private Match create(int index, String mode, Material accent, int size) {
        Match m = new Match();
        m.index = index; m.mode = mode;
        World world = Bukkit.getWorld(plugin.getConfig().getString("hud.menu.world", "world"));
        m.center = plugin.skySlot(world);
        Material[] biome = BIOMES[random.nextInt(BIOMES.length)];
        if (mode.equals("duel")) {
            int r = Math.max(12, Math.min(22, size));
            island(m, m.center, r, biome, accent, true);
            for (int i = 0; i < 6 + random.nextInt(6); i++) {
                Location cover = m.center.clone().add(random.nextInt(r) - r / 2, 1, random.nextInt(r) - r / 2);
                for (int y = 0; y < 1 + random.nextInt(3); y++) set(m, cover.clone().add(0, y, 0), accent);
            }
            for (int i = 0; i < 8; i++) m.spawns.add(m.center.clone().add(Math.cos(i * Math.PI / 4) * (r - 3), 1, Math.sin(i * Math.PI / 4) * (r - 3)));
        } else {
            int count = random.nextBoolean() ? 8 : 6, ring = 26 + random.nextInt(8);
            double turn = random.nextDouble() * Math.PI;
            for (int i = 0; i < count; i++) {
                double a = turn + i * 2 * Math.PI / count;
                Location c = m.center.clone().add(Math.round(Math.cos(a) * ring), 0, Math.round(Math.sin(a) * ring));
                island(m, c, 5, biome, accent, true);
                m.spawns.add(c.clone().add(0.5, 1, 0.5));
                if (mode.equals("skywars")) set(m, c.clone().add(-2, 1, 0), Material.CHEST);
            }
            island(m, m.center, 9 + random.nextInt(3), biome, accent, random.nextBoolean());
            for (int i = 0; i < 4; i++) {
                double a = turn + (i + 0.5) * Math.PI / 2;
                island(m, m.center.clone().add(Math.round(Math.cos(a) * ring * 0.55), random.nextInt(5) - 2, Math.round(Math.sin(a) * ring * 0.55)), 3 + random.nextInt(2), biome, accent, false);
            }
            for (int i = 0; i < 4 && mode.equals("skywars"); i++) set(m, m.center.clone().add(i < 2 ? i * 6 - 3 : 0, 1, i < 2 ? 0 : i * 6 - 15), Material.CHEST);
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
        if (m.started) respawn(p, m); else { p.teleport(m.lobby); p.sendMessage(text("&e" + game.get("name").getAsString() + " &7: début dans " + m.wait + " s")); }
    }

    private void respawn(Player p, Match m) {
        int slot = m.players.get(p.getUniqueId());
        p.getInventory().clear();
        p.setHealth(p.getAttribute(org.bukkit.attribute.Attribute.MAX_HEALTH).getValue());
        p.setFoodLevel(20); p.setFallDistance(0); p.setFireTicks(0);
        p.teleport(m.spawns.get(slot));
        PlayerInventory inv = p.getInventory();
        if (m.mode.equals("duel")) {
            inv.addItem(new ItemStack(Material.IRON_SWORD), new ItemStack(Material.BOW), new ItemStack(Material.ARROW, 16), new ItemStack(Material.GOLDEN_APPLE, 2));
            inv.setChestplate(new ItemStack(Material.IRON_CHESTPLATE)); inv.setBoots(new ItemStack(Material.IRON_BOOTS));
        } else if (m.mode.equals("bedwars")) {
            inv.addItem(new ItemStack(Material.WOODEN_SWORD));
            inv.setItem(7, plugin.games.item("shop", Material.EMERALD, "&aBoutique", "Clic droit"));
        }
        inv.setItem(8, plugin.games.item("leave", Material.BARRIER, "&cQuitter", ""));
    }

    private void begin(Match m) {
        m.started = true;
        m.glass.forEach(b -> b.setType(Material.AIR, false));
        for (Block b : m.map) if (b.getState() instanceof org.bukkit.block.Chest chest) {
            List<ItemStack> loot = new ArrayList<>(List.of(new ItemStack(Material.STONE_SWORD), new ItemStack(Material.OAK_PLANKS, 48), new ItemStack(Material.COOKED_BEEF, 8),
                new ItemStack(Material.BOW), new ItemStack(Material.ARROW, 8), new ItemStack(Material.IRON_CHESTPLATE), new ItemStack(Material.IRON_PICKAXE),
                new ItemStack(Material.SNOWBALL, 16), new ItemStack(Material.ENDER_PEARL), new ItemStack(Material.IRON_SWORD), new ItemStack(Material.IRON_HELMET)));
            Collections.shuffle(loot);
            for (int i = 0; i < 5; i++) chest.getBlockInventory().setItem(random.nextInt(27), loot.get(i));
        }
        String[] colors = {"RED", "BLUE", "GREEN", "YELLOW", "CYAN", "PINK", "WHITE", "ORANGE"};
        for (UUID id : m.players.keySet()) {
            int slot = m.players.get(id);
            if (m.mode.equals("bedwars")) {
                Block foot = m.spawns.get(slot).clone().add(-3, 0, 0).getBlock();
                Material type = Material.valueOf(colors[slot] + "_BED");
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
        if (m.players.isEmpty()) clear(m);
        else if (m.started && m.players.size() == 1 && m.joined > 1 && !m.mode.equals("duel")) {
            Player winner = Bukkit.getPlayer(m.players.keySet().iterator().next());
            if (winner != null) { Bukkit.broadcast(text("&6" + winner.getName() + " remporte le " + m.mode + " !")); plugin.games.leave(winner); }
        }
    }

    private void clear(Match m) {
        matches.remove(m.index);
        for (Block b : m.map) if (b.getState() instanceof org.bukkit.block.Chest chest) chest.getBlockInventory().clear();
        m.map.forEach(b -> b.setType(Material.AIR, false));
        m.center.getWorld().getNearbyEntities(m.center, 60, 60, 60, e -> e instanceof Item || e instanceof AbstractArrow || e.getScoreboardTags().contains("seedai_shop")).forEach(Entity::remove);
    }

    void end() {
        for (Match m : List.copyOf(matches.values())) {
            for (UUID id : List.copyOf(m.players.keySet())) { Player p = Bukkit.getPlayer(id); if (p != null) plugin.games.leave(p); }
        }
    }

    private void die(Player p, Match m, Player killer) {
        if (killer != null && m.mode.equals("duel")) {
            int score = m.kills.merge(killer.getUniqueId(), 1, Integer::sum);
            killer.sendMessage(score + " / 5 éliminations");
            if (score >= 5) { Bukkit.broadcast(text("&6" + killer.getName() + " gagne le duel !")); for (UUID id : List.copyOf(m.players.keySet())) plugin.games.leave(Bukkit.getPlayer(id)); return; }
        }
        if (m.mode.equals("duel") || m.beds.containsValue(m.players.get(p.getUniqueId()))) respawn(p, m);
        else { p.sendMessage("Éliminé !"); plugin.games.leave(p); }
    }

    private void tick() {
        ticks += 2;
        for (Match m : List.copyOf(matches.values())) {
            for (UUID id : List.copyOf(m.players.keySet())) {
                Player p = Bukkit.getPlayer(id);
                if (p == null || !m.players.containsKey(id)) continue;
                boolean fell = !p.getWorld().equals(m.center.getWorld()) || p.getLocation().getY() < m.center.getY() - 25;
                if (fell && m.started) die(p, m, p.getKiller()); else if (fell) p.teleport(m.lobby);
            }
            if (ticks % 20 != 0 || m.players.isEmpty()) continue;
            if (!m.started) {
                if (--m.wait <= 0) begin(m);
                else if (m.wait <= 5 || m.wait % 5 == 0) m.players.keySet().forEach(id -> { Player p = Bukkit.getPlayer(id); if (p != null) p.sendActionBar(text("&eDébut dans " + m.wait + " s")); });
            } else if (m.mode.equals("bedwars")) {
                m.age++;
                if (m.age % 2 == 0) m.players.values().forEach(slot -> m.center.getWorld().dropItem(m.spawns.get(slot), new ItemStack(Material.IRON_INGOT)));
                if (m.age % 8 == 0) m.center.getWorld().dropItem(m.center.clone().add(0.5, 1.5, 0.5), new ItemStack(Material.GOLD_INGOT));
            }
        }
    }

    @EventHandler public void onDamage(EntityDamageEvent e) {
        if (!(e.getEntity() instanceof Player p)) return;
        Match m = of(p);
        if (m == null) return;
        if (!m.started) { e.setCancelled(true); return; }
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
        else m.map.add(e.getBlock());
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

    private void shop(Player p) {
        Shop shop = new Shop();
        shop.inventory = Bukkit.createInventory(shop, 9, text("&aBoutique"));
        for (Offer o : OFFERS) shop.inventory.addItem(plugin.games.item("offer", o.item(), "&f" + o.amount() + "x " + o.item().name(), "&7" + o.price() + " " + o.money().name()));
        p.openInventory(shop.inventory);
    }

    @EventHandler public void onClick(InventoryClickEvent e) {
        if (!(e.getInventory().getHolder() instanceof Shop) || !(e.getWhoClicked() instanceof Player p)) return;
        e.setCancelled(true);
        if (e.getRawSlot() < 0 || e.getRawSlot() >= OFFERS.size()) return;
        Offer o = OFFERS.get(e.getRawSlot());
        if (!p.getInventory().containsAtLeast(new ItemStack(o.money()), o.price())) { p.sendMessage("Pas assez de ressources."); return; }
        p.getInventory().removeItem(new ItemStack(o.money(), o.price()));
        p.getInventory().addItem(new ItemStack(o.item(), o.amount()));
    }
}
