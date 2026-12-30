package fr.seedai;

import io.papermc.paper.scoreboard.numbers.NumberFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.JoinConfiguration;
import net.kyori.adventure.text.serializer.legacy.LegacyComponentSerializer;
import net.luckperms.api.LuckPermsProvider;
import org.bukkit.Bukkit;
import org.bukkit.Statistic;
import org.bukkit.entity.Player;
import org.bukkit.scoreboard.*;

/** Scoreboard latéral et TAB, rafraîchis toutes les 2 secondes. */
final class Hud {
    private final SeedBridge plugin;
    private final Map<UUID, Scoreboard> boards = new HashMap<>();
    private final Set<UUID> tabbed = new HashSet<>();

    Hud(SeedBridge plugin) {
        this.plugin = plugin;
        Bukkit.getScheduler().runTaskTimer(plugin, this::refresh, 20L, 40L);
    }

    void refresh() {
        for (Player p : Bukkit.getOnlinePlayers()) { if (!plugin.pvp.has(p)) sidebar(p); tab(p); }
    }

    private void sidebar(Player p) {
        List<String> lines = plugin.getConfig().getStringList("hud.sidebar.lines");
        if (lines.isEmpty()) {
            if (boards.remove(p.getUniqueId()) != null) p.setScoreboard(Bukkit.getScoreboardManager().getMainScoreboard());
            return;
        }
        Scoreboard board = boards.computeIfAbsent(p.getUniqueId(), k -> Bukkit.getScoreboardManager().getNewScoreboard());
        Objective o = board.getObjective("seedai");
        if (o == null) {
            o = board.registerNewObjective("seedai", Criteria.DUMMY, Component.empty());
            o.setDisplaySlot(DisplaySlot.SIDEBAR);
            o.numberFormat(NumberFormat.blank());
        }
        o.displayName(text(plugin.getConfig().getString("hud.sidebar.title", ""), p));
        for (int i = 0; i < 15; i++) {
            if (i >= lines.size()) { board.resetScores("l" + i); continue; }
            Score score = o.getScore("l" + i);
            score.setScore(15 - i);
            score.customName(text(lines.get(i), p));
        }
        if (p.getScoreboard() != board) p.setScoreboard(board);
    }

    private void tab(Player p) {
        if (plugin.getConfig().contains("hud.tab")) {
            tabbed.add(p.getUniqueId());
            p.sendPlayerListHeaderAndFooter(block("hud.tab.header", p), block("hud.tab.footer", p));
            String format = plugin.getConfig().getString("hud.tab.nameFormat", "");
            p.playerListName(format.isEmpty() ? null : text(format, p));
        } else if (tabbed.remove(p.getUniqueId())) {
            p.sendPlayerListHeaderAndFooter(Component.empty(), Component.empty());
            p.playerListName(null);
        }
    }

    private Component block(String path, Player p) {
        return Component.join(JoinConfiguration.newlines(), plugin.getConfig().getStringList(path).stream().map(l -> text(l, p)).toList());
    }

    private Component text(String raw, Player p) {
        String rank = "joueur", prefix = "";
        if (Bukkit.getPluginManager().isPluginEnabled("LuckPerms")) {
            var user = LuckPermsProvider.get().getUserManager().getUser(p.getUniqueId());
            if (user != null) {
                rank = user.getPrimaryGroup();
                prefix = Objects.toString(user.getCachedData().getMetaData().getPrefix(), "");
            }
        }
        String s = raw.replace("%player%", p.getName())
            .replace("%online%", String.valueOf(Bukkit.getOnlinePlayers().size()))
            .replace("%max%", String.valueOf(Bukkit.getMaxPlayers()))
            .replace("%ping%", String.valueOf(p.getPing()))
            .replace("%kills%", String.valueOf(p.getStatistic(Statistic.PLAYER_KILLS)))
            .replace("%deaths%", String.valueOf(p.getStatistic(Statistic.DEATHS)))
            .replace("%coins%", String.valueOf(plugin.getConfig().getInt("coins." + p.getUniqueId())))
            .replace("%rank%", rank).replace("%prefix%", prefix)
            .replace("%date%", LocalDate.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")));
        return LegacyComponentSerializer.legacyAmpersand().deserialize(s);
    }
}
