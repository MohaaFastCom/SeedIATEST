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
    private Hud hud;
    Games games;
    Pvp pvp;
    Lobby lobby;
    private boolean lobbyBuild;
    private Systems systems;
    private Revisions revisions;
    private boolean dirty = true; // l'état doit être renvoyé au site
    private int polls;

    @Override public void onEnable() {
        voidWorld(); // avant toute lecture de la config : elle contient des positions de ce monde
        saveDefaultConfig();
        revisions = new Revisions(new File(getDataFolder(), "revisions.yml"));
        hud = new Hud(this);
        games = new Games(this);
        pvp = new Pvp(this);
        lobby = new Lobby(this);
        getCommand("hub").setExecutor(lobby);
        getCommand("setlobby").setExecutor(lobby);
        systems = new Systems(this);
        new File(getDataFolder(), "snapshots").mkdirs();
        Bukkit.getScheduler().runTaskTimer(this, this::poll, 40L, 40L);
    }

    @Override public void onDisable() { if (games != null) games.end(); }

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
                dirty = true;
                p.sendMessage("Serveur appairé à SeedAI.");
            }));
        } else if (args.length == 1 && args[0].equalsIgnoreCase("undo")) {
            if (busy) sender.sendMessage("Une opération est en cours.");
            else { busy = true; undo(null, (ok, msg) -> { busy = false; dirty = true; sender.sendMessage(msg); }); }
        } else sender.sendMessage("/seed pair <code> (en jeu) | /seed undo");
        return true;
    }

    private void poll() {
        if (busy || getConfig().getString("token", "").isEmpty()) return;
        busy = true;
        JsonObject body = new JsonObject();
        body.addProperty("protocol", 4);
        // État envoyé après un changement, puis une fois par minute (grades modifiés à la main)
        boolean report = dirty || polls++ % 30 == 0;
        if (report) body.add("state", state());
        post("poll", body).whenComplete((res, err) -> main(() -> {
            try {
                if (err != null || res.statusCode() != 200) { busy = false; return; }
                if (report) dirty = false;
                JsonElement task = JsonParser.parseString(res.body()).getAsJsonObject().get("task");
                if (task.isJsonNull()) { busy = false; return; }
                JsonObject t = task.getAsJsonObject();
                String taskId = t.get("id").getAsString();
                String revision = t.has("revisionId") ? t.get("revisionId").getAsString() : taskId;
                String seen = revisions.status(revision);
                if (seen != null) { replay(taskId, seen); busy = false; return; }
                revisions.mark(revision, "started");
                YamlConfiguration snap = new YamlConfiguration();
                snap.set("revision", revision);
                snap.set("parent", revisions.head());
                File file = new File(getDataFolder(), "snapshots/" + System.currentTimeMillis() + ".yml");
                step(taskId, t.getAsJsonArray("actions"), 0, snap, file);
            } catch (Exception e) { getLogger().warning("Poll : " + e.getMessage()); busy = false; }
        }));
    }

    private static JsonObject ack(String taskId, int index, boolean ok, String msg, boolean done) {
        JsonObject ack = new JsonObject();
        ack.addProperty("taskId", taskId);
        ack.addProperty("index", index);
        ack.addProperty("ok", ok);
        ack.addProperty("message", msg.substring(0, Math.min(msg.length(), 200)));
        ack.addProperty("done", done);
        return ack;
    }

    private void send(JsonObject ack) { acks = acks.handle((a, b) -> null).thenCompose(x -> post("ack", ack)); }

    /** Tâche déjà reçue : on répond avec son résultat, sans rien réappliquer. */
    private void replay(String taskId, String status) {
        JsonObject ack = ack(taskId, 0, status.equals("ok"), status.equals("started") ? "Interrompue : non rejouée" : "Déjà traitée : non rejouée", true);
        ack.addProperty("duplicate", true);
        send(ack);
    }

    /** Clôt la révision : elle ne devient la dernière que si elle a vraiment changé quelque chose. */
    private void finish(YamlConfiguration snap, File file, boolean ok) {
        String id = snap.getString("revision");
        revisions.mark(id, ok ? "ok" : "failed");
        if (!file.exists()) return;
        if (Revisions.unchanged(getConfig(), YamlConfiguration.loadConfiguration(file))) file.delete();
        else revisions.head(id);
    }

    /** Ce qui existe en jeu : le site s'en sert pour ne demander que des retouches. */
    private JsonObject state() {
        JsonObject s = new JsonObject();
        s.addProperty("protocol", 4);
        s.addProperty("revision", revisions.head());
        for (String key : new String[] {"sidebar", "tab", "matchRules"}) {
            var section = getConfig().getConfigurationSection("hud." + key);
            if (section != null) s.add(key, new Gson().toJsonTree(section.getValues(false)));
        }
        for (String key : new String[] {"menu", "system"}) {
            String json = getConfig().getString("hud." + key + ".json");
            if (json == null) continue;
            JsonObject o = JsonParser.parseString(json).getAsJsonObject();
            o.remove("type");
            s.add(key, o);
        }
        if (Bukkit.getPluginManager().isPluginEnabled("LuckPerms")) {
            JsonObject groups = new JsonObject();
            LuckPermsProvider.get().getGroupManager().getLoadedGroups()
                .forEach(g -> groups.addProperty(g.getName(), Objects.toString(g.getCachedData().getMetaData().getPrefix(), "")));
            s.add("groups", groups);
        }
        return s;
    }

    private void step(String taskId, JsonArray actions, int i, YamlConfiguration snap, File file) {
        BiConsumer<Boolean, String> done = (ok, msg) -> {
            boolean last = !ok || i == actions.size() - 1;
            JsonObject ack = ack(taskId, i, ok, msg, last);
            if (last) {
                try { finish(snap, file, ok); ack.add("state", state()); }
                catch (Exception e) { getLogger().warning("Révision : " + e.getMessage()); }
                dirty = true;
            }
            send(ack);
            if (last) busy = false;
            else main(() -> step(taskId, actions, i + 1, snap, file));
        };
        try { apply(actions.get(i).getAsJsonObject(), snap, file, done); }
        catch (Exception e) { done.accept(false, "Erreur : " + e.getMessage()); }
    }

    /** Monde vide : aucun sol visible sous les lobbys et les arènes. */
    World voidWorld() {
        World world = Bukkit.getWorld("seedai");
        if (world != null) return world;
        world = new WorldCreator("seedai").generator(new org.bukkit.generator.ChunkGenerator() {}).createWorld();
        world.setTime(6000);
        for (String name : new String[] {"doDaylightCycle", "doWeatherCycle", "doMobSpawning"}) {
            GameRule<Object> rule = gameRule(name);
            if (rule != null) world.setGameRule(rule, false);
        }
        return world;
    }

    /** Barrières invisibles qui suivent le bord du sol. */
    private static void fence(Map<List<Integer>, Material> cells) {
        Set<List<Integer>> floor = new HashSet<>();
        cells.forEach((at, m) -> { if (at.get(1) == 0 && m != Material.AIR) floor.add(List.of(at.get(0), at.get(2))); });
        for (List<Integer> f : floor) for (int[] d : new int[][] {{1, 0}, {-1, 0}, {0, 1}, {0, -1}}) {
            int x = f.get(0) + d[0], z = f.get(1) + d[1];
            if (floor.contains(List.of(x, z))) continue;
            for (int y = 0; y <= 4; y++)
                if (cells.getOrDefault(List.of(x, y, z), Material.AIR) == Material.AIR) cells.put(List.of(x, y, z), Material.BARRIER);
        }
    }

    /** Un nouvel emplacement à chaque appel, à 400 blocs des précédents. */
    Location skySlot(World world) {
        int n = getConfig().getInt("sky.next");
        getConfig().set("sky.next", n + 1);
        saveConfig();
        return new Location(world, 1000 + (n % 10) * 400, Math.min(200, world.getMaxHeight() - 60), 1000 + (n / 10) * 400);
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
            case "build_custom" -> custom(a, snap, file, done);
            case "set_sidebar", "set_tablist" -> {
                String key = a.get("type").getAsString().equals("set_sidebar") ? "sidebar" : "tab";
                if (a.has("scope") && a.get("scope").getAsString().equals("bedwars")) key = "bedwars";
                Revisions.backup(getConfig(), snap, key);
                save(snap, file);
                for (var field : a.entrySet()) {
                    if (field.getKey().equals("type") || field.getKey().equals("scope")) continue;
                    JsonElement v = field.getValue();
                    getConfig().set("hud." + key + "." + field.getKey(), v.isJsonArray() ? v.getAsJsonArray().asList().stream().map(JsonElement::getAsString).toList() : v.getAsString());
                }
                saveConfig();
                hud.refresh();
                done.accept(true, key.equals("tab") ? "TAB mis à jour" : "Scoreboard mis à jour");
            }
            case "create_game_menu" -> {
                Revisions.backup(getConfig(), snap, "menu");
                save(snap, file);
                Location at = owner().getLocation();
                getConfig().set("hud.menu.json", a.toString());
                getConfig().set("hud.menu.world", at.getWorld().getName());
                getConfig().set("hud.menu.x", at.getBlockX());
                getConfig().set("hud.menu.y", Math.min(at.getBlockY() + 40, at.getWorld().getMaxHeight() - 20));
                getConfig().set("hud.menu.z", at.getBlockZ());
                saveConfig();
                games.reload();
                done.accept(true, "Menu créé : clic droit avec la boussole");
            }
            case "create_system" -> {
                Revisions.backup(getConfig(), snap, "system");
                save(snap, file);
                Location at = owner().getLocation();
                getConfig().set("hud.system.json", a.toString());
                getConfig().set("hud.system.world", at.getWorld().getName());
                getConfig().set("hud.system.x", at.getBlockX());
                getConfig().set("hud.system.y", at.getBlockY());
                getConfig().set("hud.system.z", at.getBlockZ());
                saveConfig();
                systems.reload();
                done.accept(true, "Système installé autour de toi");
            }
            case "patch_menu", "patch_system" -> {
                boolean menu = a.get("type").getAsString().equals("patch_menu");
                String key = menu ? "menu" : "system", before = getConfig().getString("hud." + key + ".json");
                check(before != null, menu ? "aucun menu à modifier" : "aucun système à modifier");
                JsonObject current = JsonParser.parseString(before).getAsJsonObject();
                String after = (menu ? Revisions.patchMenu(current, a) : Revisions.patchSystem(current, a)).toString();
                Revisions.backup(getConfig(), snap, key);
                save(snap, file);
                // La position (monde, x, y, z) reste celle d'origine
                getConfig().set("hud." + key + ".json", after);
                saveConfig();
                if (!menu) systems.reload();
                else if (Revisions.restartsGames(before, after)) games.reload();
                else games.refresh();
                done.accept(true, menu ? "Menu modifié" : "Système modifié");
            }
            case "game_rule" -> {
                String mode = a.get("mode").getAsString();
                int seconds = a.get("respawnSeconds").getAsInt();
                check(mode.equals("bedwars") || mode.equals("duel"), "mode interdit");
                check(seconds >= 0 && seconds <= 30, "délai hors limites");
                Revisions.backup(getConfig(), snap, "matchRules");
                save(snap, file);
                getConfig().set("hud.matchRules." + mode, seconds);
                saveConfig();
                done.accept(true, seconds == 0 ? "Réapparition immédiate" : "Spectateur " + seconds + " s avant réapparition");
            }
            case "undo_last" -> undo(a.has("revision") ? a.get("revision").getAsString() : null, done);
            default -> done.accept(false, "Action interdite");
        }
    }

    private void build(JsonObject a, YamlConfiguration snap, File file, BiConsumer<Boolean, String> done) {
        lobbyBuild = false;
        String type = a.get("structure").getAsString(), mat = a.get("material").getAsString();
        int w = a.get("width").getAsInt(), h = a.get("height").getAsInt(), d = a.get("depth").getAsInt();
        check(MATERIALS.contains(mat), "matériau interdit");
        check(w > 0 && h > 0 && d > 0 && w <= 64 && h <= 64 && d <= 64 && w * h * d <= 50_000, "dimensions hors limites");
        Map<List<Integer>, Material> cells = new LinkedHashMap<>();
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
            cells.put(List.of(x, y, z), full ? solid : Material.AIR);
        }
        place(cells, snap, file, done);
    }

    private static final Set<String> SAFE = Set.of("AIR STONE SMOOTH_STONE STONE_BRICKS MOSSY_STONE_BRICKS CRACKED_STONE_BRICKS CHISELED_STONE_BRICKS POLISHED_ANDESITE POLISHED_DEEPSLATE DEEPSLATE_BRICKS DEEPSLATE_TILES BRICKS OAK_PLANKS SPRUCE_PLANKS DARK_OAK_PLANKS OAK_LOG SPRUCE_LOG STRIPPED_OAK_LOG QUARTZ_BLOCK QUARTZ_PILLAR QUARTZ_BRICKS SMOOTH_QUARTZ SANDSTONE SMOOTH_SANDSTONE PRISMARINE_BRICKS DARK_PRISMARINE GLASS LIGHT_BLUE_STAINED_GLASS LIME_STAINED_GLASS WHITE_CONCRETE BLACK_CONCRETE GRAY_CONCRETE LIME_CONCRETE GREEN_CONCRETE RED_CONCRETE BLUE_CONCRETE YELLOW_CONCRETE PURPLE_CONCRETE GRASS_BLOCK MOSS_BLOCK SEA_LANTERN GLOWSTONE LANTERN END_ROD STONE_BRICK_SLAB SMOOTH_STONE_SLAB OAK_SLAB".split(" "));

    private static boolean inside(int x, int z, int w, int d) {
        double dx = (x + 0.5 - w / 2.0) / (w / 2.0), dz = (z + 0.5 - d / 2.0) / (d / 2.0);
        return x >= 0 && z >= 0 && x < w && z < d && dx * dx + dz * dz <= 1;
    }

    private void custom(JsonObject a, YamlConfiguration snap, File file, BiConsumer<Boolean, String> done) {
        lobbyBuild = a.get("name").getAsString().toLowerCase(Locale.ROOT).matches(".*(lobby|hub|spawn).*");
        Map<List<Integer>, Material> cells = new LinkedHashMap<>();
        long total = 0;
        for (JsonElement el : a.getAsJsonArray("parts")) {
            JsonObject p = el.getAsJsonObject();
            String shape = p.get("shape").getAsString(), id = p.get("block").getAsString();
            check(SAFE.contains(id), "bloc interdit : " + id);
            int px = p.get("x").getAsInt(), py = p.get("y").getAsInt(), pz = p.get("z").getAsInt();
            int w = p.get("w").getAsInt(), h = p.get("h").getAsInt(), d = p.get("d").getAsInt();
            check(px >= 0 && py >= 0 && pz >= 0 && px < 64 && py < 64 && pz < 64 && w > 0 && h > 0 && d > 0 && w <= 64 && h <= 64 && d <= 64, "dimensions hors limites");
            total += (long) w * h * d;
            check(total <= 50_000, "plus de 50 000 blocs");
            Material material = Material.valueOf(id);
            for (int x = 0; x < w; x++) for (int y = 0; y < h; y++) for (int z = 0; z < d; z++) {
                boolean side = x == 0 || x == w - 1 || z == 0 || z == d - 1;
                boolean keep = switch (shape) {
                    case "box" -> true;
                    case "hollow" -> side || y == 0 || y == h - 1;
                    case "walls" -> side;
                    case "cylinder" -> inside(x, z, w, d);
                    case "ring" -> inside(x, z, w, d) && !(inside(x - 1, z, w, d) && inside(x + 1, z, w, d) && inside(x, z - 1, w, d) && inside(x, z + 1, w, d));
                    default -> false;
                };
                if (keep) cells.put(List.of(px + x, py + y, pz + z), material);
            }
        }
        place(cells, snap, file, done);
    }

    private void place(Map<List<Integer>, Material> cells, YamlConfiguration snap, File file, BiConsumer<Boolean, String> done) {
        check(!snap.contains("blocks"), "une seule structure par plan");
        Location o = owner().getLocation().getBlock().getLocation().add(3, -1, 3);
        World world = o.getWorld();
        int width = cells.keySet().stream().mapToInt(c -> c.get(0)).max().orElse(0) + 1;
        boolean sky = width >= 25;
        if (sky) fence(cells);
        if (sky) {
            snap.set("return", owner().getLocation());
            if (lobbyBuild) snap.set("prevLobby", lobby.get() == null ? "none" : lobby.get());
            o = skySlot(voidWorld());
        }
        Location origin = o;
        World target = origin.getWorld();
        List<Block> blocks = new ArrayList<>();
        List<Material> wanted = new ArrayList<>();
        cells.forEach((at, material) -> {
            int y = origin.getBlockY() + at.get(1);
            check(y >= target.getMinHeight() && y < target.getMaxHeight(), "hors de la hauteur du monde");
            Block b = target.getBlockAt(origin.getBlockX() + at.get(0), y, origin.getBlockZ() + at.get(2));
            check(!(b.getState() instanceof TileState), "coffre ou bloc à données dans la zone, déplace-toi");
            blocks.add(b);
            wanted.add(material);
        });
        // Snapshot écrit sur disque AVANT la première modification
        snap.set("world", target.getName());
        snap.set("blocks", blocks.stream().map(b -> b.getX() + ";" + b.getY() + ";" + b.getZ() + ";" + b.getBlockData().getAsString()).toList());
        save(snap, file);
        batch(blocks.size(), n -> blocks.get(n).setType(wanted.get(n), false), () -> {
            if (sky) {
                Location entry = origin.clone().add(width / 2 + 0.5, 1, 2.5);
                if (lobbyBuild) { getConfig().set("lobby", entry); saveConfig(); }
                owner().teleport(entry);
            }
            done.accept(true, blocks.size() + " blocs traités" + (sky ? " dans le ciel" : ""));
        }, done);
    }

    @SuppressWarnings("unchecked")
    private void undo(String expected, BiConsumer<Boolean, String> done) {
        // La révision visée n'est plus la dernière : déjà annulée, on ne remonte pas plus loin
        if (expected != null && !expected.equals(revisions.head())) { done.accept(true, "Déjà annulée"); return; }
        File[] files = new File(getDataFolder(), "snapshots").listFiles((dir, n) -> n.endsWith(".yml"));
        if (files == null || files.length == 0) { done.accept(false, "Rien à annuler"); return; }
        File file = Arrays.stream(files).max(Comparator.comparing(File::getName)).get();
        try {
            YamlConfiguration snap = YamlConfiguration.loadConfiguration(file);
            // Tout est vérifié avant de toucher au serveur : pas d'annulation à moitié
            List<String> blocks = snap.getStringList("blocks");
            World world = blocks.isEmpty() ? null : Objects.requireNonNull(Bukkit.getWorld(snap.getString("world")), "monde introuvable");
            var rules = snap.getConfigurationSection("rules");
            if (rules != null) rules.getKeys(false).forEach(n -> Objects.requireNonNull(Bukkit.getWorld(n), "monde introuvable"));
            if (rules != null) for (String worldName : rules.getKeys(false)) {
                World w = Objects.requireNonNull(Bukkit.getWorld(worldName));
                rules.getConfigurationSection(worldName).getValues(false).forEach((name, v) -> w.setGameRule(gameRule(name), v));
            }
            snap.getStringList("groups").forEach(g -> console("lp deletegroup " + g));
            snap.getStringList("commands").forEach(SeedBridge::console);
            var backup = snap.getConfigurationSection("hudBackup");
            if (backup != null) {
                String menu = getConfig().getString("hud.menu.json");
                Revisions.restore(getConfig(), backup);
                saveConfig();
                hud.refresh();
                if (backup.contains("menu")) {
                    if (Revisions.restartsGames(menu, getConfig().getString("hud.menu.json"))) games.reload();
                    else games.refresh();
                }
                if (backup.contains("system")) systems.reload();
            }
            if (snap.contains("prevLobby")) { getConfig().set("lobby", snap.getLocation("prevLobby")); saveConfig(); }
            Location back = snap.getLocation("return");
            Player builder = Bukkit.getPlayer(UUID.fromString(getConfig().getString("player", new UUID(0, 0).toString())));
            if (back != null && builder != null) builder.teleport(back);
            String objective = snap.getString("objective");
            if (objective != null) {
                Scoreboard board = Bukkit.getScoreboardManager().getMainScoreboard();
                Objective obj = board.getObjective(objective);
                if (obj != null) obj.unregister();
                Objective previous = board.getObjective(snap.getString("previousSidebar", ""));
                if (previous != null) previous.setDisplaySlot(DisplaySlot.SIDEBAR);
            }
            batch(blocks.size(), n -> {
                String[] p = blocks.get(n).split(";", 4);
                world.getBlockAt(Integer.parseInt(p[0]), Integer.parseInt(p[1]), Integer.parseInt(p[2])).setBlockData(Bukkit.createBlockData(p[3]), false);
            }, () -> {
                file.delete();
                revisions.head(snap.getString("parent", ""));
                done.accept(true, "Annulation terminée");
            }, done);
        } catch (Exception e) { done.accept(false, "Annulation impossible : " + e.getMessage()); }
    }
}
