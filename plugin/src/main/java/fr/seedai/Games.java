package fr.seedai;

import com.google.gson.*;
import java.io.*;
import java.util.*;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.serializer.legacy.LegacyComponentSerializer;
import org.bukkit.*;
import org.bukkit.block.Block;
import org.bukkit.configuration.file.YamlConfiguration;
import org.bukkit.entity.Player;
import org.bukkit.event.*;
import org.bukkit.event.block.*;
import org.bukkit.event.entity.*;
import org.bukkit.event.inventory.InventoryClickEvent;
import org.bukkit.event.player.*;
import org.bukkit.inventory.*;
import org.bukkit.inventory.meta.ItemMeta;
import org.bukkit.persistence.PersistentDataType;

/** Menu boussole et mini-jeux. Les arènes sont temporaires et posées uniquement dans le vide. */
final class Games implements Listener {
    private record Run(int game, String mode, Location start, double floor, long since, Set<Block> blocks, Block goal) {}
    private static final class Menu implements InventoryHolder {
        Inventory inventory;
        @Override public Inventory getInventory() { return inventory; }
    }

    private final SeedBridge plugin;
    private final NamespacedKey key;
    private final Map<UUID, Run> runs = new HashMap<>();
    private final Map<Integer, Set<Block>> arenas = new HashMap<>();
    private final Random random = new Random();

    Games(SeedBridge plugin) {
        this.plugin = plugin;
        key = new NamespacedKey(plugin, "item");
        Bukkit.getPluginManager().registerEvents(this, plugin);
        Bukkit.getScheduler().runTaskTimer(plugin, this::tick, 20L, 2L);
    }

    private JsonObject menu() {
        String json = plugin.getConfig().getString("hud.menu.json");
        return json == null ? null : JsonParser.parseString(json).getAsJsonObject();
    }

    /** Règle game_rule : secondes en spectateur après une mort (0 = réapparition immédiate). */
    int respawnDelay(String mode) { return Math.max(0, Math.min(30, plugin.getConfig().getInt("hud.matchRules." + mode))); }

    private static Component text(String s) { return LegacyComponentSerializer.legacyAmpersand().deserialize(s); }

    ItemStack item(String tag, Material material, String name, String lore) {
        ItemStack stack = new ItemStack(material);
        ItemMeta meta = stack.getItemMeta();
        meta.displayName(text(name));
        if (!lore.isEmpty()) meta.lore(List.of(text(lore)));
        meta.getPersistentDataContainer().set(key, PersistentDataType.STRING, tag);
        stack.setItemMeta(meta);
        return stack;
    }

    String tag(ItemStack stack) {
        return stack == null || !stack.hasItemMeta() ? null : stack.getItemMeta().getPersistentDataContainer().get(key, PersistentDataType.STRING);
    }

    private void give(Player p) {
        for (ItemStack s : p.getInventory().getContents()) if ("menu".equals(tag(s))) p.getInventory().remove(s);
        JsonObject m = menu();
        if (m != null) p.getInventory().addItem(item("menu", Material.COMPASS, m.get("itemName").getAsString(), "Clic droit"));
    }

    void reload() {
        end();
        Bukkit.getOnlinePlayers().forEach(this::give);
    }

    /** Retouche sans effet sur les cartes : la boussole est mise à jour, les parties continuent. */
    void refresh() {
        Bukkit.getOnlinePlayers().stream().filter(p -> !runs.containsKey(p.getUniqueId()) && !plugin.pvp.has(p)).forEach(this::give);
    }

    void end() {
        plugin.pvp.end();
        for (UUID id : List.copyOf(runs.keySet())) {
            Player p = Bukkit.getPlayer(id);
            if (p != null) leave(p);
        }
    }

    private void open(Player p) {
        JsonObject m = menu();
        if (m == null) return;
        Menu holder = new Menu();
        holder.inventory = Bukkit.createInventory(holder, 54, text(m.get("title").getAsString()));
        JsonArray games = m.getAsJsonArray("games");
        for (int i = 0; i < games.size() && i < 7; i++) {
            JsonObject g = games.get(i).getAsJsonObject();
            Material icon = switch (g.get("mode").getAsString()) { case "parkour" -> Material.FEATHER; case "tntrun" -> Material.TNT; case "skywars" -> Material.ENDER_PEARL; case "bedwars" -> Material.RED_BED; case "duel" -> Material.IRON_SWORD; default -> Material.DIAMOND_SHOVEL; };
            holder.inventory.setItem(19 + i, item("game", icon, g.get("name").getAsString(), g.get("description").getAsString()));
        }
        ItemStack head = item("info", Material.PLAYER_HEAD, "&e&lMon profil", "");
        org.bukkit.inventory.meta.SkullMeta skull = (org.bukkit.inventory.meta.SkullMeta) head.getItemMeta();
        skull.setOwningPlayer(p);
        skull.lore(List.of(text("&7Victoires : &a" + plugin.getConfig().getInt("stats." + p.getUniqueId() + ".wins")), text("&7Éliminations : &a" + p.getStatistic(Statistic.PLAYER_KILLS)),
            text("&7Morts : &c" + p.getStatistic(Statistic.DEATHS)), text("&7Pièces : &6" + plugin.getConfig().getInt("coins." + p.getUniqueId()))));
        head.setItemMeta(skull);
        holder.inventory.setItem(4, head);
        ItemStack book = item("info", Material.BOOK, "&b&lRègles", "");
        ItemMeta meta = book.getItemMeta();
        List<Component> rules = new ArrayList<>();
        if (m.has("rules")) m.getAsJsonArray("rules").forEach(r -> rules.add(text("&7• " + r.getAsString())));
        else List.of("Pas de triche", "Respect des joueurs", "Pas d'alliance en solo", "/hub pour quitter").forEach(r -> rules.add(text("&7• " + r)));
        meta.lore(rules);
        book.setItemMeta(meta);
        holder.inventory.setItem(48, book);
        holder.inventory.setItem(50, item("info", Material.RED_BED, "&c&lRetour au lobby", "&7/hub"));
        fill(holder.inventory);
        p.openInventory(holder.inventory);
    }

    /** Vitres de décoration dans les cases vides. */
    void fill(Inventory inventory) {
        ItemStack pane = item("info", Material.GRAY_STAINED_GLASS_PANE, " ", "");
        for (int i = 0; i < inventory.getSize(); i++) if (inventory.getItem(i) == null) inventory.setItem(i, pane);
    }

    private void start(Player p, int index) {
        JsonObject m = menu();
        if (m == null || runs.containsKey(p.getUniqueId()) || plugin.pvp.has(p) || index < 0 || index >= m.getAsJsonArray("games").size()) return;
        JsonObject g = m.getAsJsonArray("games").get(index).getAsJsonObject();
        String mode = g.get("mode").getAsString();
        if (mode.equals("skywars") || mode.equals("bedwars") || mode.equals("duel")) { plugin.pvp.join(p, index, g); return; }
        Material material = Material.matchMaterial(g.get("block").getAsString());
        if (material == null || !material.isSolid()) material = Material.STONE_BRICKS;
        int size = Math.max(8, Math.min(30, g.get("size").getAsInt()));
        World world = Bukkit.getWorld(plugin.getConfig().getString("hud.menu.world", "world"));
        if (world == null) return;
        world = plugin.voidWorld();
        Location anchor = plugin.skySlot(world);
        boolean solo = mode.equals("parkour");
        Set<Block> blocks = solo ? null : arenas.get(index);
        Block goal = null;
        if (blocks == null) {
            Map<Block, Material> plan = null;
            for (int lane = 0; lane < (solo ? 6 : 1) && plan == null; lane++) {
                Map<Block, Material> attempt = new LinkedHashMap<>();
                Location base = anchor.clone().add(0, 0, lane * 7);
                if (solo) {
                    for (int x = -1; x <= 1; x++) for (int z = -1; z <= 1; z++) attempt.put(base.clone().add(x, 0, z).getBlock(), material);
                    int x = 1, y = 0, z = 0;
                    for (int j = 0; j < size; j++) {
                        int up = random.nextInt(4) == 0 && y < 10 ? 1 : 0;
                        int step = up == 1 ? 3 : 3 + random.nextInt(2);
                        x += step; y += up;
                        if (step == 3) z = Math.max(-2, Math.min(2, z + random.nextInt(3) - 1));
                        goal = base.clone().add(x, y, z).getBlock();
                        attempt.put(goal, j == size - 1 ? Material.EMERALD_BLOCK : material);
                    }
                } else {
                    for (int x = 0; x < size; x++) for (int z = 0; z < size; z++) attempt.put(base.clone().add(x, 0, z).getBlock(), material);
                }
                if (attempt.keySet().stream().allMatch(b -> b.getType().isAir())) plan = attempt;
            }
            if (plan == null) { p.sendMessage("Zone de jeu occupée, réessaie plus tard."); return; }
            plan.forEach((b, type) -> b.setType(type, false));
            blocks = new LinkedHashSet<>(plan.keySet());
            if (!solo) arenas.put(index, blocks);
        }
        List<Block> alive = blocks.stream().filter(b -> !b.getType().isAir()).toList();
        if (alive.isEmpty()) { p.sendMessage("Manche terminée, réessaie dans un instant."); return; }
        Block spawn = solo ? alive.get(4) : alive.get(random.nextInt(alive.size()));
        Location at = spawn.getLocation().add(0.5, 1, 0.5);
        if (solo) at.setYaw(-90);
        save(p);
        if (mode.equals("spleef")) p.getInventory().setItem(0, new ItemStack(Material.DIAMOND_SHOVEL));
        p.sendMessage(text("&7Tape &e/hub &7pour revenir au lobby."));
        p.setGameMode(GameMode.SURVIVAL);
        p.teleport(at);
        runs.put(p.getUniqueId(), new Run(index, mode, at, anchor.getY() - 3, System.currentTimeMillis() + 3000, blocks, goal));
        p.sendMessage(text("&a" + g.get("name").getAsString() + " &7: c'est parti !"));
    }

    /** Écrit l'inventaire sur disque avant de le vider. */
    void save(Player p) {
        YamlConfiguration state = new YamlConfiguration();
        state.set("inv", Arrays.asList(p.getInventory().getContents()));
        state.set("loc", p.getLocation());
        state.set("mode", p.getGameMode().name());
        try { state.save(file(p)); } catch (IOException e) { throw new UncheckedIOException(e); }
        p.getInventory().clear();
        p.setGameMode(GameMode.SURVIVAL);
    }

    private File file(Player p) { return new File(plugin.getDataFolder(), "players/" + p.getUniqueId() + ".yml"); }

    private void restore(Player p) {
        File file = file(p);
        if (!file.exists()) return;
        YamlConfiguration state = YamlConfiguration.loadConfiguration(file);
        p.getInventory().setContents(state.getList("inv").toArray(new ItemStack[0]));
        p.setGameMode(GameMode.valueOf(state.getString("mode", "SURVIVAL")));
        p.setFallDistance(0);
        p.teleport(state.getLocation("loc"));
        file.delete();
    }

    void leave(Player p) {
        if (p == null) return;
        plugin.pvp.remove(p);
        Run run = runs.remove(p.getUniqueId());
        restore(p);
        if (run != null && runs.values().stream().noneMatch(o -> o.blocks() == run.blocks())) {
            run.blocks().forEach(b -> b.setType(Material.AIR, false));
            if (!run.mode().equals("parkour")) arenas.remove(run.game());
        }
    }

    private void tick() {
        for (UUID id : List.copyOf(runs.keySet())) {
            Run run = runs.get(id);
            Player p = Bukkit.getPlayer(id);
            if (run == null || p == null) continue;
            Location at = p.getLocation();
            double seconds = (System.currentTimeMillis() - run.since() + 3000) / 1000.0;
            if (!at.getWorld().equals(run.start().getWorld()) || at.getY() < run.floor()) {
                if (run.mode().equals("parkour")) { p.setFallDistance(0); p.teleport(run.start()); continue; }
                leave(p);
                p.sendMessage("Éliminé après " + (int) seconds + " s.");
                List<UUID> others = runs.entrySet().stream().filter(e -> e.getValue().game() == run.game()).map(Map.Entry::getKey).toList();
                Player winner = others.size() == 1 ? Bukkit.getPlayer(others.get(0)) : null;
                if (winner != null) { Bukkit.broadcast(text("&6" + winner.getName() + " gagne la manche !")); leave(winner); }
            } else if (run.mode().equals("parkour") && at.clone().add(0, -0.5, 0).getBlock().equals(run.goal())) {
                leave(p);
                Bukkit.broadcast(text("&a" + p.getName() + " termine le parkour en " + String.format("%.1f", seconds) + " s !"));
            } else if (run.mode().equals("tntrun") && System.currentTimeMillis() > run.since()) {
                for (double x : new double[] {-0.3, 0.3}) for (double z : new double[] {-0.3, 0.3}) {
                    Block under = at.clone().add(x, -0.5, z).getBlock();
                    if (run.blocks().contains(under) && !under.getType().isAir())
                        Bukkit.getScheduler().runTaskLater(plugin, () -> under.setType(Material.AIR, false), 8L);
                }
            }
        }
    }

    private boolean playing(Object who) { return who instanceof Player p && runs.containsKey(p.getUniqueId()); }

    @EventHandler public void onUse(PlayerInteractEvent e) {
        String tag = tag(e.getItem());
        if (tag == null || !e.getAction().isRightClick()) return;
        e.setCancelled(true);
        if (tag.equals("menu")) open(e.getPlayer()); else if (tag.equals("leave")) leave(e.getPlayer());
    }

    @EventHandler public void onClick(InventoryClickEvent e) {
        boolean menu = e.getInventory().getHolder() instanceof Menu;
        if (menu || playing(e.getWhoClicked())) e.setCancelled(true);
        if (menu && e.getWhoClicked() instanceof Player p) {
            int slot = e.getRawSlot();
            if (slot == 50) Bukkit.getScheduler().runTask(plugin, () -> plugin.lobby.send(p));
            else if (slot >= 19 && slot < 26) Bukkit.getScheduler().runTask(plugin, () -> { p.closeInventory(); start(p, slot - 19); });
        }
    }

    @EventHandler public void onDig(BlockDamageEvent e) {
        Run run = runs.get(e.getPlayer().getUniqueId());
        if (run != null && run.mode().equals("spleef") && run.blocks().contains(e.getBlock()) && System.currentTimeMillis() > run.since()) e.setInstaBreak(true);
    }

    @EventHandler public void onBreak(BlockBreakEvent e) {
        Run run = runs.get(e.getPlayer().getUniqueId());
        if (run == null) return;
        if (run.mode().equals("spleef") && run.blocks().contains(e.getBlock()) && System.currentTimeMillis() > run.since()) e.setDropItems(false);
        else e.setCancelled(true);
    }

    @EventHandler public void onPlace(BlockPlaceEvent e) { if (playing(e.getPlayer())) e.setCancelled(true); }
    @EventHandler public void onDrop(PlayerDropItemEvent e) { if (playing(e.getPlayer())) e.setCancelled(true); }
    @EventHandler public void onDamage(EntityDamageEvent e) { if (playing(e.getEntity())) e.setCancelled(true); }
    @EventHandler public void onFood(FoodLevelChangeEvent e) { if (playing(e.getEntity())) e.setCancelled(true); }
    @EventHandler public void onDeath(PlayerDeathEvent e) { if (playing(e.getEntity())) e.getDrops().clear(); }
    @EventHandler public void onRespawn(PlayerRespawnEvent e) { if (playing(e.getPlayer())) Bukkit.getScheduler().runTask(plugin, () -> leave(e.getPlayer())); }
    @EventHandler public void onQuit(PlayerQuitEvent e) { if (playing(e.getPlayer()) || plugin.pvp.has(e.getPlayer())) leave(e.getPlayer()); }
    @EventHandler public void onJoin(PlayerJoinEvent e) { restore(e.getPlayer()); give(e.getPlayer()); }
}
