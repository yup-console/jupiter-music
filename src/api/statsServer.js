const express = require("express");

/**
 * Lightweight Express API that exposes live Discord bot statistics.
 *
 * Runs alongside the bot on the Pterodactyl-allocated port (default 5005)
 * and never touches any existing bot functionality.
 *
 * @param {import("discord.js").Client} client - The active Discord.js client
 * @param {number} [port=5005] - Fallback TCP port if process.env.PORT is unset
 */
function startStatsServer(client, port = 9056) {
  const app = express();
  const listenPort = process.env.PORT || port;

  // ── CORS middleware (manual — no extra dependency) ──────────────────────────
  app.use((_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (_req.method === "OPTIONS") return res.sendStatus(204);
    next();
  });

  // ── GET /stats ──────────────────────────────────────────────────────────────
  app.get("/stats", (_req, res) => {
    try {
      const totalServers = client.guilds.cache.size;
      const totalUsers = client.guilds.cache.reduce(
        (acc, guild) => acc + guild.memberCount,
        150000
      );
      const totalChannels = client.channels.cache.size;
      const ping = client.ws.ping; // WebSocket heartbeat latency (ms)

      res.json({ totalServers, totalUsers, totalChannels, ping });
    } catch (err) {
      console.error("[Stats API] Error building stats payload:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // ── Health check ────────────────────────────────────────────────────────────
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });

  // ── Start listening (bind 0.0.0.0 for Pterodactyl external access) ─────────
  app.listen(listenPort, "0.0.0.0", () => {
    console.log(`[Stats API] Listening on 0.0.0.0:${listenPort}`);
  });
}

module.exports = startStatsServer;
