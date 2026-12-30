package fr.seedai;

import org.bukkit.*;
import org.bukkit.command.*;
import org.bukkit.entity.Player;
import org.bukkit.event.*;
import org.bukkit.event.block.*;
import org.bukkit.event.entity.*;
import org.bukkit.event.player.*;

/** Règles de base d'un serveur : /hub, lobby protégé, retour au lobby à la connexion et à la mort. */
final class Lobby implements Listener, CommandExecutor {
    private final SeedBridge plugin;

    Lobby(SeedBridge plugin) {
        this.plugin = plugin;
        Bukkit.getPluginManager().registerEvents(this, plugin);
        Bukkit.getScheduler().runTaskTimer(plugin, () -> Bukkit.getOnlinePlayers().forEach(p -> {
            Location l = get();
            if (l != null && p.getFallDistance() > 12 && p.getWorld().equals(l.getWorld()) && !plugin.pvp.has(p)
                    && p.getLocation().getY() < l.getY() - 10 && Math.abs(p.getLocation().getX() - l.getX()) < 70 && Math.abs(p.getLocation().getZ() - l.getZ()) < 70) send(p);
        }), 40L, 5L);
    }

    Location get() { return plugin.getConfig().getLocation("lobby"); }

    private boolean inside(Location at) {
        Location l = get();
        return l != null && at.getWorld().equals(l.getWorld()) && Math.abs(at.getX() - l.getX()) <= 50 && Math.abs(at.getZ() - l.getZ()) <= 50 && Math.abs(at.getY() - l.getY()) <= 40;
    }

    void send(Player p) {
        plugin.games.leave(p);
        Location l = get();
        p.setFallDistance(0);
        p.teleport(l != null ? l : p.getServer().getWorlds().get(0).getSpawnLocation());
        p.setHealth(p.getAttribute(org.bukkit.attribute.Attribute.MAX_HEALTH).getValue());
        p.setFoodLevel(20);
        p.setFireTicks(0);
    }

    @Override public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (!(sender instanceof Player p)) return true;
        if (command.getName().equals("setlobby")) {
            plugin.getConfig().set("lobby", p.getLocation());
            plugin.saveConfig();
            p.sendMessage("Lobby défini ici.");
        } else send(p);
        return true;
    }

    private boolean locked(Player p, Location at) { return p.getGameMode() != GameMode.CREATIVE && inside(at); }

    @EventHandler public void onJoin(PlayerJoinEvent e) { Bukkit.getScheduler().runTaskLater(plugin, () -> { if (get() != null && e.getPlayer().isOnline()) send(e.getPlayer()); }, 5L); }
    @EventHandler(priority = EventPriority.HIGH) public void onRespawn(PlayerRespawnEvent e) { if (get() != null) e.setRespawnLocation(get()); }
    @EventHandler public void onBreak(BlockBreakEvent e) { if (locked(e.getPlayer(), e.getBlock().getLocation())) e.setCancelled(true); }
    @EventHandler public void onPlace(BlockPlaceEvent e) { if (locked(e.getPlayer(), e.getBlock().getLocation())) e.setCancelled(true); }
    @EventHandler public void onBucket(PlayerBucketEmptyEvent e) { if (locked(e.getPlayer(), e.getBlock().getLocation())) e.setCancelled(true); }
    @EventHandler public void onDamage(EntityDamageEvent e) { if (e.getEntity() instanceof Player p && !plugin.pvp.has(p) && inside(p.getLocation())) e.setCancelled(true); }
    @EventHandler public void onFood(FoodLevelChangeEvent e) { if (e.getEntity() instanceof Player p && !plugin.pvp.has(p) && inside(p.getLocation())) e.setCancelled(true); }
    @EventHandler public void onExplode(EntityExplodeEvent e) { e.blockList().removeIf(b -> inside(b.getLocation())); }
}
