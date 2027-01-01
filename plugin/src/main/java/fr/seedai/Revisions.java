package fr.seedai;

import com.google.gson.*;
import java.io.*;
import java.util.*;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.configuration.file.YamlConfiguration;

/** Révisions : déduplication persistante, retouches ciblées et restauration exacte. Aucun appel au serveur. */
final class Revisions {
    private final File file;
    private final YamlConfiguration journal;

    Revisions(File file) {
        this.file = file;
        journal = YamlConfiguration.loadConfiguration(file);
    }

    /** null : jamais reçue ; sinon "started", "ok" ou "failed". */
    String status(String id) { return journal.getString("seen." + id); }

    /** Écrit sur disque avant toute modification : une révision n'est appliquée qu'une fois, même après un crash. */
    void mark(String id, String status) {
        journal.set("seen." + id, status);
        List<String> seen = new ArrayList<>(journal.getConfigurationSection("seen").getKeys(false));
        for (int i = 0; i < seen.size() - 500; i++) journal.set("seen." + seen.get(i), null);
        save();
    }

    /** Dernière révision encore en place, "" s'il n'y en a pas. */
    String head() { return journal.getString("head", ""); }

    void head(String id) { journal.set("head", id); save(); }

    private void save() {
        try { journal.save(file); } catch (IOException e) { throw new UncheckedIOException(e); }
    }

    /** Copie hud.<key> dans le snapshot, une seule fois par révision. */
    static void backup(ConfigurationSection config, YamlConfiguration snap, String key) {
        if (snap.contains("hudBackup." + key)) return;
        ConfigurationSection old = config.getConfigurationSection("hud." + key);
        snap.set("hudBackup." + key, old == null ? "none" : new LinkedHashMap<>(old.getValues(false)));
    }

    /** Remet les sections sauvegardées ; les autres ne sont pas touchées. Le snapshot doit être relu du disque. */
    static void restore(ConfigurationSection config, ConfigurationSection backup) {
        for (String key : backup.getKeys(false)) {
            config.set("hud." + key, null);
            ConfigurationSection old = backup.getConfigurationSection(key);
            if (old != null) old.getValues(false).forEach((k, v) -> config.set("hud." + key + "." + k, v));
        }
    }

    /** Vrai si la révision n'a touché que l'interface et l'a laissée identique : rien à annuler. */
    static boolean unchanged(ConfigurationSection config, YamlConfiguration snap) {
        ConfigurationSection backup = snap.getConfigurationSection("hudBackup");
        if (backup == null || !Set.of("revision", "parent", "hudBackup").containsAll(snap.getKeys(false))) return false;
        for (String key : backup.getKeys(false)) {
            ConfigurationSection old = backup.getConfigurationSection(key), now = config.getConfigurationSection("hud." + key);
            if (!Objects.equals(old == null ? null : old.getValues(false), now == null ? null : now.getValues(false))) return false;
        }
        return true;
    }

    static JsonObject patchMenu(JsonObject menu, JsonObject patch) {
        JsonObject out = menu.deepCopy();
        for (String field : new String[] {"title", "itemName", "rules"}) if (patch.has(field)) out.add(field, patch.get(field));
        JsonArray games = out.getAsJsonArray("games");
        for (JsonElement e : list(patch, "update")) {
            JsonObject change = e.getAsJsonObject();
            String target = change.get("target").getAsString();
            int at = find(games, target);
            if (at < 0) throw new IllegalArgumentException("jeu introuvable : " + target);
            JsonObject game = games.get(at).getAsJsonObject();
            change.entrySet().forEach(c -> { if (!c.getKey().equals("target")) game.add(c.getKey(), c.getValue()); });
        }
        remove(games, list(patch, "remove"));
        list(patch, "add").forEach(e -> upsert(games, e.getAsJsonObject()));
        if (games.size() < 1 || games.size() > 7) throw new IllegalArgumentException("le menu doit garder 1 à 7 jeux");
        return out;
    }

    static JsonObject patchSystem(JsonObject system, JsonObject patch) {
        JsonObject out = system.deepCopy();
        for (String field : new String[] {"coinsPerKill", "coinsPerMob"}) if (patch.has(field)) out.add(field, patch.get(field));
        JsonArray elements = out.getAsJsonArray("elements");
        remove(elements, list(patch, "remove"));
        list(patch, "upsert").forEach(e -> upsert(elements, e.getAsJsonObject()));
        if (elements.size() > 8) throw new IllegalArgumentException("8 éléments au maximum");
        return out;
    }

    /** Les parties en cours ne sont arrêtées que si une carte existante change ou disparaît. */
    static boolean restartsGames(String before, String after) {
        if (before == null || after == null) return true;
        JsonArray a = JsonParser.parseString(before).getAsJsonObject().getAsJsonArray("games");
        JsonArray b = JsonParser.parseString(after).getAsJsonObject().getAsJsonArray("games");
        if (b.size() < a.size()) return true;
        for (int i = 0; i < a.size(); i++)
            for (String field : new String[] {"mode", "size", "block"})
                if (!Objects.equals(a.get(i).getAsJsonObject().get(field), b.get(i).getAsJsonObject().get(field))) return true;
        return false;
    }

    private static JsonArray list(JsonObject o, String field) { return o.has(field) ? o.getAsJsonArray(field) : new JsonArray(); }

    private static String plain(String name) { return name.replaceAll("&[0-9a-fk-or]", "").trim().toLowerCase(Locale.ROOT); }

    private static int find(JsonArray items, String name) {
        for (int i = 0; i < items.size(); i++)
            if (plain(items.get(i).getAsJsonObject().get("name").getAsString()).equals(plain(name))) return i;
        return -1;
    }

    private static void upsert(JsonArray items, JsonObject item) {
        int at = find(items, item.get("name").getAsString());
        if (at < 0) items.add(item);
        else items.set(at, item);
    }

    private static void remove(JsonArray items, JsonArray names) {
        for (JsonElement name : names) {
            int at = find(items, name.getAsString());
            if (at >= 0) items.remove(at);
        }
    }
}
