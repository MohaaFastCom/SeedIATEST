package fr.seedai;

import com.google.gson.*;
import java.util.*;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.serializer.legacy.LegacyComponentSerializer;
import org.bukkit.*;
import org.bukkit.entity.*;
import org.bukkit.event.*;
import org.bukkit.event.entity.EntityDeathEvent;
import org.bukkit.event.inventory.InventoryClickEvent;
import org.bukkit.event.player.*;
import org.bukkit.inventory.*;
import org.bukkit.inventory.meta.ItemMeta;
import org.bukkit.persistence.PersistentDataType;
import org.bukkit.potion.PotionEffect;
import org.bukkit.potion.PotionEffectType;

/** Systèmes composés par l'IA : PNJ, objets et arrivée, menus, pièces, récompenses. */
final class Systems implements Listener {
    private static final class Gui implements InventoryHolder {
        Inventory inventory;
        int element;
        @Override public Inventory getInventory() { return inventory; }
    }

    private final SeedBridge plugin;
    private final NamespacedKey key;
    private final Map<Integer, UUID> npcs = new HashMap<>();

    Systems(SeedBridge plugin) {
        this.plugin = plugin;
        key = new NamespacedKey(plugin, "system");
        Bukkit.getPluginManager().registerEvents(this, plugin);
        Bukkit.getScheduler().runTaskTimer(plugin, this::spawn, 40L, 100L);
    }

    private JsonObject config() {
        String json = plugin.getConfig().getString("hud.system.json");
        return json == null ? null : JsonParser.parseString(json).getAsJsonObject();
    }

    private JsonObject element(int i) {
        JsonObject c = config();
        return c == null || i >= c.getAsJsonArray("elements").size() ? null : c.getAsJsonArray("elements").get(i).getAsJsonObject();
    }

    private static Component text(String s) { return LegacyComponentSerializer.legacyAmpersand().deserialize(s); }

    private static Material material(String name, Material fallback) {
        Material m = Material.matchMaterial(name);
        return m == null || !m.isItem() || m.isAir() || m.name().matches(".*(COMMAND|BARRIER|STRUCTURE|JIGSAW|DEBUG|SPAWN_EGG|SPAWNER|TNT|LAVA|BEDROCK|PORTAL).*") ? fallback : m;
    }

    private ItemStack item(Material type, String name, String lore) {
        ItemStack stack = new ItemStack(type);
        ItemMeta meta = stack.getItemMeta();
        meta.displayName(text(name));
        if (!lore.isEmpty()) meta.lore(List.of(text(lore)));
        stack.setItemMeta(meta);
        return stack;
    }

    void reload() {
        npcs.values().forEach(id -> { Entity e = Bukkit.getEntity(id); if (e != null) e.remove(); });
        npcs.clear();
        Bukkit.getOnlinePlayers().forEach(this::give);
        spawn();
    }

    private void spawn() {
        JsonObject c = config();
        World world = c == null ? null : Bukkit.getWorld(plugin.getConfig().getString("hud.system.world", "world"));
        if (world == null) return;
        for (int i = 0; i < c.getAsJsonArray("elements").size(); i++) {
            JsonObject el = element(i);
            if (!el.get("trigger").getAsString().equals("npc")) continue;
            Location at = new Location(world, plugin.getConfig().getInt("hud.system.x") + 0.5 + 2 * i, plugin.getConfig().getInt("hud.system.y"), plugin.getConfig().getInt("hud.system.z") + 2.5, 180, 0);
            if (!at.isChunkLoaded() || npcs.containsKey(i) && Bukkit.getEntity(npcs.get(i)) != null) continue;
            int index = i;
            npcs.put(i, world.spawn(at, Villager.class, v -> {
                v.setAI(false); v.setInvulnerable(true); v.setSilent(true); v.setPersistent(false);
                v.customName(text(el.get("name").getAsString()));
                v.setCustomNameVisible(true);
                v.getPersistentDataContainer().set(key, PersistentDataType.INTEGER, index);
            }).getUniqueId());
        }
    }

    private Integer tag(ItemStack stack) {
        return stack == null || !stack.hasItemMeta() ? null : stack.getItemMeta().getPersistentDataContainer().get(key, PersistentDataType.INTEGER);
    }

    private void give(Player p) {
        for (ItemStack s : p.getInventory().getContents()) if (tag(s) != null) p.getInventory().remove(s);
        for (int i = 0; element(i) != null; i++) {
            JsonObject el = element(i);
            if (!el.get("trigger").getAsString().equals("item")) continue;
            ItemStack stack = item(material(el.get("icon").getAsString(), Material.NETHER_STAR), el.get("name").getAsString(), "&7Clic droit");
            ItemMeta meta = stack.getItemMeta();
            meta.getPersistentDataContainer().set(key, PersistentDataType.INTEGER, i);
            stack.setItemMeta(meta);
            p.getInventory().addItem(stack);
        }
    }

    private void open(Player p, int index) {
        JsonObject el = element(index);
        if (el == null) return;
        Gui gui = new Gui();
        gui.element = index;
        gui.inventory = Bukkit.createInventory(gui, 54, text(el.get("name").getAsString()));
        int i = 0;
        for (JsonElement entry : el.getAsJsonArray("buttons")) {
            JsonObject b = entry.getAsJsonObject();
            int cost = b.get("cost").getAsInt();
            gui.inventory.setItem(10 + i / 7 * 9 + i++ % 7, item(material(b.get("icon").getAsString(), Material.CHEST), b.get("label").getAsString(), cost > 0 ? "&e" + cost + " pièces" : "&aGratuit"));
        }
        plugin.games.fill(gui.inventory);
        p.openInventory(gui.inventory);
    }

    private void use(Player p, int element, int slot, JsonObject button) {
        String id = p.getUniqueId().toString(), wait = "cooldowns." + id + "." + element + "_" + slot;
        long left = plugin.getConfig().getLong(wait) - System.currentTimeMillis();
        int coins = plugin.getConfig().getInt("coins." + id), cost = button.get("cost").getAsInt();
        if (left > 0) { p.sendMessage("Disponible dans " + left / 1000 + " s."); return; }
        if (coins < cost) { p.sendMessage("Il te manque " + (cost - coins) + " pièces."); return; }
        coins -= cost;
        if (button.get("cooldown").getAsInt() > 0) plugin.getConfig().set(wait, System.currentTimeMillis() + button.get("cooldown").getAsLong() * 1000);
        for (JsonElement entry : button.getAsJsonArray("effects")) {
            JsonObject e = entry.getAsJsonObject();
            String value = e.get("value").getAsString();
            int amount = e.get("amount").getAsInt();
            switch (e.get("kind").getAsString()) {
                case "message" -> p.sendMessage(text(value));
                case "title" -> p.showTitle(net.kyori.adventure.title.Title.title(text(value), Component.empty()));
                case "give" -> { Material m = material(value, null); if (m != null) p.getInventory().addItem(new ItemStack(m, Math.max(1, Math.min(64, amount)))); }
                case "effect" -> {
                    PotionEffectType type = PotionEffectType.getByKey(NamespacedKey.minecraft(value.toLowerCase(Locale.ROOT).replaceAll("[^a-z_]", "")));
                    if (type != null) p.addPotionEffect(new PotionEffect(type, Math.max(1, Math.min(3600, amount)) * 20, 0));
                }
                case "coins" -> coins += amount;
                case "heal" -> { p.setHealth(p.getAttribute(org.bukkit.attribute.Attribute.MAX_HEALTH).getValue()); p.setFoodLevel(20); }
                case "spawn" -> plugin.lobby.send(p);
                default -> {}
            }
        }
        plugin.getConfig().set("coins." + id, coins);
        plugin.saveConfig();
    }

    @EventHandler public void onNpc(PlayerInteractEntityEvent e) {
        Integer i = e.getRightClicked().getPersistentDataContainer().get(key, PersistentDataType.INTEGER);
        if (i == null) return;
        e.setCancelled(true);
        Bukkit.getScheduler().runTask(plugin, () -> open(e.getPlayer(), i));
    }

    @EventHandler public void onUse(PlayerInteractEvent e) {
        Integer i = tag(e.getItem());
        if (i == null || !e.getAction().isRightClick()) return;
        e.setCancelled(true);
        open(e.getPlayer(), i);
    }

    @EventHandler public void onClick(InventoryClickEvent e) {
        if (!(e.getInventory().getHolder() instanceof Gui gui) || !(e.getWhoClicked() instanceof Player p)) return;
        e.setCancelled(true);
        JsonObject el = element(gui.element);
        int row = e.getRawSlot() / 9 - 1, col = e.getRawSlot() % 9 - 1, slot = row * 7 + col;
        if (el != null && row >= 0 && col >= 0 && col < 7 && slot < el.getAsJsonArray("buttons").size()) use(p, gui.element, slot, el.getAsJsonArray("buttons").get(slot).getAsJsonObject());
    }

    @EventHandler public void onCommand(PlayerCommandPreprocessEvent e) {
        String typed = e.getMessage().substring(1).split(" ")[0];
        for (int i = 0; element(i) != null; i++) {
            if (!element(i).get("trigger").getAsString().equals("command") || !element(i).get("name").getAsString().replace("/", "").equalsIgnoreCase(typed)) continue;
            e.setCancelled(true);
            JsonArray buttons = element(i).getAsJsonArray("buttons");
            for (int slot = 0; slot < buttons.size(); slot++) use(e.getPlayer(), i, slot, buttons.get(slot).getAsJsonObject());
            return;
        }
    }

    @EventHandler public void onJoin(PlayerJoinEvent e) {
        give(e.getPlayer());
        for (int i = 0; element(i) != null; i++) {
            if (!element(i).get("trigger").getAsString().equals("join")) continue;
            JsonArray buttons = element(i).getAsJsonArray("buttons");
            for (int slot = 0; slot < buttons.size(); slot++) use(e.getPlayer(), i, slot, buttons.get(slot).getAsJsonObject());
        }
    }

    @EventHandler public void onKill(EntityDeathEvent e) {
        Player killer = e.getEntity().getKiller();
        JsonObject c = config();
        if (killer == null || c == null) return;
        String path = "coins." + killer.getUniqueId();
        plugin.getConfig().set(path, plugin.getConfig().getInt(path) + c.get(e.getEntity() instanceof Player ? "coinsPerKill" : "coinsPerMob").getAsInt());
        plugin.saveConfig();
    }
}
