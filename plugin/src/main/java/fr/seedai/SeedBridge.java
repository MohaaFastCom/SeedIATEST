package fr.seedai;

import com.google.gson.*;
import java.io.*;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.function.BiConsumer;
import java.util.function.IntConsumer;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.title.Title;
import net.luckperms.api.LuckPermsProvider;
import net.luckperms.api.node.NodeType;
import org.bukkit.*;
import org.bukkit.block.Block;
import org.bukkit.block.TileState;
import org.bukkit.command.*;
import org.bukkit.configuration.file.YamlConfiguration;
import org.bukkit.entity.Player;
import org.bukkit.plugin.java.JavaPlugin;
import org.bukkit.scoreboard.Criteria;
import org.bukkit.scoreboard.DisplaySlot;
import org.bukkit.scoreboard.Objective;
import org.bukkit.scoreboard.Scoreboard;
import org.bukkit.scheduler.BukkitRunnable;

public final class SeedBridge extends JavaPlugin {
    private static final Set<String> MATERIALS = Set.of("STONE", "STONE_BRICKS", "OAK_PLANKS", "SPRUCE_PLANKS", "GLASS", "SANDSTONE", "QUARTZ_BLOCK", "DEEPSLATE_BRICKS");
    // Ancien nom (jusqu'à 1.21.10) et nouveau nom (1.21.11+), sans "_" ni majuscules
    private static final Map<String, List<String>> RULES = Map.of(
        "keepInventory", List.of("keepinventory"), "doDaylightCycle", List.of("dodaylightcycle", "advancetime"),
        "doWeatherCycle", List.of("doweathercycle", "advanceweather"), "mobGriefing", List.of("mobgriefing"),
        "doMobSpawning", List.of("domobspawning", "spawnmobs"), "fallDamage", List.of("falldamage"),
        "randomTickSpeed", List.of("randomtickspeed"));
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private CompletableFuture<?> acks = CompletableFuture.completedFuture(null);
    private volatile boolean busy;

    @Override public void onEnable() {
        saveDefaultConfig();
        new File(getDataFolder(), "snapshots").mkdirs();
        Bukkit.getScheduler().runTaskTimer(this, this::poll, 40L, 40L);
    }

    private CompletableFuture<HttpResponse<String>> post(String op, JsonObject body) {
        HttpRequest req = HttpRequest.newBuilder(URI.create(getConfig().getString("url") + "/api/bridge/" + op))
            .timeout(Duration.ofSeconds(10)).header("Content-Type", "application/json")
            .header("Authorization", "Bearer " + getConfig().getString("token", ""))
            .POST(HttpRequest.BodyPublishers.ofString(body.toString())).build();
        return http.sendAsync(req, HttpResponse.BodyHandlers.ofString());
    }

    private void main(Runnable r) { if (isEnabled()) Bukkit.getScheduler().runTask(this, r); }

    @Override public boolean onCommand(CommandSender sender, Command cmd, String lbl, String[] args) {
        if (args.length == 2 && args[0].equalsIgnoreCase("pair") && sender instanceof Player p) {
            JsonObject body = new JsonObject();
            body.addProperty("code", args[1]);
            post("pair", body).whenComplete((res, err) -> main(() -> {
                if (err != null || res.statusCode() != 200) { p.sendMessage("Appairage échoué : code expiré ou site injoignable."); return; }
                getConfig().set("token", JsonParser.parseString(res.body()).getAsJsonObject().get("token").getAsString());
                getConfig().set("player", p.getUniqueId().toString());
                saveConfig();
                p.sendMessage("Serveur appairé à SeedAI.");
            }));
        } else if (args.length == 1 && args[0].equalsIgnoreCase("undo")) {
            if (busy) sender.sendMessage("Une opération est en cours.");
            else { busy = true; undo((ok, msg) -> { busy = false; sender.sendMessage(msg); }); }
        } else sender.sendMessage("/seed pair <code> (en jeu) | /seed undo");
        return true;
    }

    private void poll() {
        if (busy || getConfig().getString("token", "").isEmpty()) return;
        busy = true;
        post("poll", new JsonObject()).whenComplete((res, err) -> main(() -> {
            try {
                if (err != null || res.statusCode() != 200) { busy = false; return; }
                JsonElement task = JsonParser.parseString(res.body()).getAsJsonObject().get("task");
                if (task.isJsonNull()) { busy = false; return; }
                JsonObject t = task.getAsJsonObject();
                YamlConfiguration snap = new YamlConfiguration();
                File file = new File(getDataFolder(), "snapshots/" + System.currentTimeMillis() + ".yml");
                step(t.get("id").getAsString(), t.getAsJsonArray("actions"), 0, snap, file);
            } catch (Exception e) { getLogger().warning("Poll : " + e.getMessage()); busy = false; }
        }));
    }

    private void step(String taskId, JsonArray actions, int i, YamlConfiguration snap, File file) {
        BiConsumer<Boolean, String> done = (ok, msg) -> {
            boolean last = !ok || i == actions.size() - 1;
            JsonObject ack = new JsonObject();
            ack.addProperty("taskId", taskId);
            ack.addProperty("index", i);
            ack.addProperty("ok", ok);
            ack.addProperty("message", msg.substring(0, Math.min(msg.length(), 200)));
            ack.addProperty("done", last);
            acks = acks.handle((a, b) -> null).thenCompose(x -> post("ack", ack));
            if (last) busy = false;
            else main(() -> step(taskId, actions, i + 1, snap, file));
        };
        try { apply(actions.get(i).getAsJsonObject(), snap, file, done); }
        catch (Exception e) { done.accept(false, "Erreur : " + e.getMessage()); }
    }

    private Player owner() {
        String id = getConfig().getString("player", "");
        Player p = id.isEmpty() ? null : Bukkit.getPlayer(UUID.fromString(id));
        if (p == null) throw new IllegalStateException("le joueur appairé doit être connecté");
        return p;
    }

    @SuppressWarnings({"unchecked", "deprecation", "removal"})
    private static GameRule<Object> gameRule(String name) {
        for (GameRule<?> r : GameRule.values()) {
            String id = r.getName().substring(r.getName().indexOf(':') + 1).replace("_", "").toLowerCase(Locale.ROOT);
            if (RULES.get(name).contains(id)) return (GameRule<Object>) r;
        }
        return null;
    }

    private static void check(boolean ok, String msg) { if (!ok) throw new IllegalArgumentException(msg); }

    private void save(YamlConfiguration snap, File file) {
        try { snap.save(file); } catch (IOException e) { throw new UncheckedIOException(e); }
    }

    private static void console(String command) { Bukkit.dispatchCommand(Bukkit.getConsoleSender(), command); }

    /** 2000 blocs par tick pour ne pas figer le serveur. */
    private void batch(int total, IntConsumer work, Runnable after, BiConsumer<Boolean, String> done) {
        new BukkitRunnable() {
            int n;
            @Override public void run() {
                try {
                    for (int k = 0; k < 2000 && n < total; k++) work.accept(n++);
                    if (n >= total) { cancel(); after.run(); }
                } catch (Exception e) { cancel(); done.accept(false, "Erreur : " + e.getMessage()); }
            }
        }.runTaskTimer(this, 1L, 1L);
    }

    @SuppressWarnings("unchecked")
    private void apply(JsonObject a, YamlConfiguration snap, File file, BiConsumer<Boolean, String> done) {
        switch (a.get("type").getAsString()) {
            case "spawn_structure" -> build(a, snap, file, done);
            case "set_gamerule" -> {
                String name = a.get("rule").getAsString();
                check(RULES.containsKey(name), "gamerule interdite");
                World w = owner().getWorld();
                GameRule<Object> rule = gameRule(name);
                check(rule != null, "gamerule indisponible sur cette version");
                String path = "rules." + w.getName() + "." + name;
                if (!snap.contains(path)) snap.set(path, w.getGameRuleValue(rule));
                save(snap, file);
                JsonPrimitive v = a.getAsJsonPrimitive("value");
                Object value = v.isBoolean() ? (Object) v.getAsBoolean() : (Object) Math.max(0, Math.min(100, v.getAsInt()));
                w.setGameRule(rule, value);
                done.accept(true, name + " = " + value);
            }
            case "send_title" -> {
                Title title = Title.title(Component.text(a.get("title").getAsString()), Component.text(a.get("subtitle").getAsString()));
                Bukkit.getOnlinePlayers().forEach(p -> p.showTitle(title));
                done.accept(true, "Titre envoyé");
            }
            case "configure_luckperms_group" -> {
                check(Bukkit.getPluginManager().isPluginEnabled("LuckPerms"), "LuckPerms n'est pas installé");
                String group = a.get("group").getAsString(), prefix = a.get("prefix").getAsString();
                check(group.matches("[a-z0-9_]{1,24}") && prefix.matches("[\\p{L}\\p{N} \\[\\]&+*_\\-]{0,24}"), "grade invalide");
                LuckPermsProvider.get().getGroupManager().loadGroup(group).whenComplete((existing, err) -> main(() -> {
                    try {
                        check(err == null, "LuckPerms indisponible");
                        List<String> run = new ArrayList<>(), revert = new ArrayList<>();
                        String base = "lp group " + group + " ";
                        if (!prefix.isEmpty()) {
                            run.add(base + "meta setprefix 100 \"" + prefix + "\"");
                            revert.add(base + "meta removeprefix 100");
                            existing.ifPresent(g -> g.getNodes(NodeType.PREFIX).stream().filter(n -> n.getContexts().isEmpty())
                                .forEach(n -> revert.add(base + "meta addprefix " + n.getPriority() + " \"" + n.getMetaValue() + "\"")));
                        }
                        for (JsonElement el : a.getAsJsonArray("permissions")) {
                            String perm = el.getAsString();
                            if (!perm.matches("essentials\\.(home|sethome|spawn|tpa|msg|warp|back|kit)")) continue;
                            run.add(base + "permission set " + perm + " true");
                            String undo = base + "permission unset " + perm;
                            if (existing.isPresent()) {
                                var old = existing.get().getNodes(NodeType.PERMISSION).stream()
                                    .filter(n -> n.getPermission().equals(perm) && n.getContexts().isEmpty()).findFirst();
                                if (old.isPresent()) undo = base + "permission set " + perm + " " + old.get().getValue();
                            }
                            revert.add(undo);
                        }
                        // Grade créé par SeedAI : l'annulation le supprime entièrement
                        List<String> commands = new ArrayList<>(existing.isPresent() ? revert : List.of("lp deletegroup " + group));
                        commands.addAll(snap.getStringList("commands"));
                        snap.set("commands", commands);
                        save(snap, file);
                        if (existing.isEmpty()) console("lp creategroup " + group);
                        Bukkit.getScheduler().runTaskLater(this, () -> {
                            run.forEach(SeedBridge::console);
                            done.accept(true, "Grade " + group + (existing.isPresent() ? " mis à jour" : " créé"));
                        }, 20L);
                    } catch (Exception e) { done.accept(false, e.getMessage()); }
                }));
            }
            case "create_scoreboard" -> {
                String stat = a.get("stat").getAsString(), heading = a.get("title").getAsString();
                check(stat.equals("kills") || stat.equals("deaths"), "statistique interdite");
                Scoreboard board = Bukkit.getScoreboardManager().getMainScoreboard();
                String name = "seedai_" + stat;
                check(!snap.contains("objective"), "un seul scoreboard par plan");
                check(board.getObjective(name) == null, "ce scoreboard existe déjà, fais Undo d'abord");
                Objective previous = board.getObjective(DisplaySlot.SIDEBAR);
                snap.set("objective", name);
                if (previous != null) snap.set("previousSidebar", previous.getName());
                save(snap, file);
                Objective obj = board.registerNewObjective(name, stat.equals("kills") ? Criteria.PLAYER_KILL_COUNT : Criteria.DEATH_COUNT, Component.text(heading));
                obj.setDisplaySlot(DisplaySlot.SIDEBAR);
                Bukkit.getOnlinePlayers().forEach(p -> obj.getScore(p.getName()).setScore(0));
                done.accept(true, "Scoreboard affiché à droite de l'écran");
            }
            case "undo_last" -> undo(done);
            default -> done.accept(false, "Action interdite");
        }
    }

    private void build(JsonObject a, YamlConfiguration snap, File file, BiConsumer<Boolean, String> done) {
        check(!snap.contains("blocks"), "une seule structure par plan");
        String type = a.get("structure").getAsString(), mat = a.get("material").getAsString();
        int w = a.get("width").getAsInt(), h = a.get("height").getAsInt(), d = a.get("depth").getAsInt();
        check(MATERIALS.contains(mat), "matériau interdit");
        check(w > 0 && h > 0 && d > 0 && w <= 64 && h <= 64 && d <= 64 && w * h * d <= 50_000, "dimensions hors limites");
        Location o = owner().getLocation().getBlock().getLocation().add(3, -1, 3);
        World world = o.getWorld();
        check(o.getBlockY() >= world.getMinHeight() && o.getBlockY() + h <= world.getMaxHeight(), "hors de la hauteur du monde");
        List<Block> blocks = new ArrayList<>();
        List<Material> wanted = new ArrayList<>();
        Material solid = Material.valueOf(mat);
        for (int x = 0; x < w; x++) for (int y = 0; y < h; y++) for (int z = 0; z < d; z++) {
            boolean side = x == 0 || x == w - 1 || z == 0 || z == d - 1;
            if (type.equals("platform") && y > 0 || type.equals("wall") && z > 0) continue;
            boolean full = switch (type) {
                case "house", "tower" -> side || y == 0 || y == h - 1;
                case "arena" -> side || y == 0;
                default -> true;
            };
            if ((type.equals("house") || type.equals("tower")) && z == 0 && x == w / 2 && (y == 1 || y == 2)) full = false;
            Block b = o.clone().add(x, y, z).getBlock();
            check(!(b.getState() instanceof TileState), "coffre ou bloc à données dans la zone, déplace-toi");
            blocks.add(b);
            wanted.add(full ? solid : Material.AIR);
        }
        // Snapshot écrit sur disque AVANT la première modification
        snap.set("world", world.getName());
        snap.set("blocks", blocks.stream().map(b -> b.getX() + ";" + b.getY() + ";" + b.getZ() + ";" + b.getBlockData().getAsString()).toList());
        save(snap, file);
        batch(blocks.size(), n -> blocks.get(n).setType(wanted.get(n), false), () -> done.accept(true, blocks.size() + " blocs traités"), done);
    }

    @SuppressWarnings("unchecked")
    private void undo(BiConsumer<Boolean, String> done) {
        File[] files = new File(getDataFolder(), "snapshots").listFiles((dir, n) -> n.endsWith(".yml"));
        if (files == null || files.length == 0) { done.accept(false, "Rien à annuler"); return; }
        File file = Arrays.stream(files).max(Comparator.comparing(File::getName)).get();
        try {
            YamlConfiguration snap = YamlConfiguration.loadConfiguration(file);
            var rules = snap.getConfigurationSection("rules");
            if (rules != null) for (String worldName : rules.getKeys(false)) {
                World w = Objects.requireNonNull(Bukkit.getWorld(worldName));
                rules.getConfigurationSection(worldName).getValues(false).forEach((name, v) -> w.setGameRule(gameRule(name), v));
            }
            snap.getStringList("groups").forEach(g -> console("lp deletegroup " + g));
            snap.getStringList("commands").forEach(SeedBridge::console);
            String objective = snap.getString("objective");
            if (objective != null) {
                Scoreboard board = Bukkit.getScoreboardManager().getMainScoreboard();
                Objective obj = board.getObjective(objective);
                if (obj != null) obj.unregister();
                Objective previous = board.getObjective(snap.getString("previousSidebar", ""));
                if (previous != null) previous.setDisplaySlot(DisplaySlot.SIDEBAR);
            }
            List<String> blocks = snap.getStringList("blocks");
            World world = blocks.isEmpty() ? null : Objects.requireNonNull(Bukkit.getWorld(snap.getString("world")));
            batch(blocks.size(), n -> {
                String[] p = blocks.get(n).split(";", 4);
                world.getBlockAt(Integer.parseInt(p[0]), Integer.parseInt(p[1]), Integer.parseInt(p[2])).setBlockData(Bukkit.createBlockData(p[3]), false);
            }, () -> { file.delete(); done.accept(true, "Annulation terminée"); }, done);
        } catch (Exception e) { done.accept(false, "Annulation impossible : " + e.getMessage()); }
    }
}
