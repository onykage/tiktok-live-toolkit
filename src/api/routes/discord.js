import { getDb } from "../../db/database.js";
import { creatorsRepo } from "../../db/repositories/creators.js";

export function discordRoutes(app) {
  app.get("/api/discord/guilds", async (request, reply) => {
    const { discordBot } = app.context;
    if (!discordBot?.client?.isReady()) {
      return reply.code(503).send({ error: "Discord bot not connected" });
    }
    return discordBot.client.guilds.cache.map((g) => ({
      id: g.id,
      name: g.name,
      memberCount: g.memberCount,
      icon: g.iconURL(),
    }));
  });

  app.get("/api/discord/guilds/:guildId/channels", async (request, reply) => {
    const { discordBot } = app.context;
    if (!discordBot?.client?.isReady()) {
      return reply.code(503).send({ error: "Discord bot not connected" });
    }
    const guild = discordBot.client.guilds.cache.get(request.params.guildId);
    if (!guild) return reply.code(404).send({ error: "Guild not found" });
    return guild.channels.cache
      .filter((ch) => ch.isTextBased() && !ch.isThread())
      .map((ch) => ({ id: ch.id, name: ch.name, type: ch.type }));
  });

  app.get("/api/relay-targets", async () => {
    return getDb()
      .prepare(
        `SELECT rt.*, c.username as creator_username
         FROM relay_targets rt
         JOIN creators c ON c.id = rt.creator_id
         ORDER BY rt.created_at DESC`,
      )
      .all()
      .map((r) => ({ ...r, event_types: JSON.parse(r.event_types || "[]") }));
  });

  app.post("/api/relay-targets", async (request, reply) => {
    const { creatorId, guildId, channelId, eventTypes } = request.body ?? {};
    if (!creatorId || !guildId || !channelId) {
      return reply.code(400).send({ error: "creatorId, guildId, and channelId are required" });
    }
    try {
      getDb()
        .prepare(
          "INSERT INTO relay_targets (creator_id, guild_id, channel_id, event_types) VALUES (?, ?, ?, ?)",
        )
        .run(creatorId, guildId, channelId, JSON.stringify(eventTypes ?? ["tiktok:chat", "tiktok:gift", "tiktok:follow"]));
      return reply.code(201).send({ ok: true });
    } catch (err) {
      if (err.message?.includes("UNIQUE")) {
        return reply.code(409).send({ error: "Relay target already exists" });
      }
      throw err;
    }
  });

  app.delete("/api/relay-targets/:id", async (request, reply) => {
    const changes = getDb().prepare("DELETE FROM relay_targets WHERE id = ?").run(Number(request.params.id)).changes;
    if (!changes) return reply.code(404).send({ error: "Relay target not found" });
    return { ok: true };
  });
}
