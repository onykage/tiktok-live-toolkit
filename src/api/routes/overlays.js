import { v4 as uuidv4 } from "uuid";
import { getDb } from "../../db/database.js";

export function overlaysRoutes(app) {
  app.get("/api/overlays", async () => {
    return getDb().prepare("SELECT * FROM overlays ORDER BY created_at DESC").all().map(deserialize);
  });

  app.get("/api/overlays/:id", async (request, reply) => {
    const overlay = getDb().prepare("SELECT * FROM overlays WHERE id = ?").get(request.params.id);
    if (!overlay) return reply.code(404).send({ error: "Overlay not found" });
    return deserialize(overlay);
  });

  app.post("/api/overlays", async (request, reply) => {
    const { creatorId, type, name, config: overlayConfig } = request.body ?? {};
    if (!creatorId || !type || !name) {
      return reply.code(400).send({ error: "creatorId, type, and name are required" });
    }
    const id = uuidv4();
    const token = uuidv4();
    getDb()
      .prepare("INSERT INTO overlays (id, creator_id, type, name, token, config) VALUES (?, ?, ?, ?, ?, ?)")
      .run(id, creatorId, type, name, token, JSON.stringify(overlayConfig ?? {}));

    const overlay = getDb().prepare("SELECT * FROM overlays WHERE id = ?").get(id);
    return reply.code(201).send({
      ...deserialize(overlay),
      url: `${app.context.config.overlay.publicUrl}/overlay/${token}`,
    });
  });

  app.put("/api/overlays/:id", async (request, reply) => {
    const existing = getDb().prepare("SELECT * FROM overlays WHERE id = ?").get(request.params.id);
    if (!existing) return reply.code(404).send({ error: "Overlay not found" });

    const { name, config: overlayConfig, enabled } = request.body ?? {};
    const sets = [];
    const values = [];
    if (name !== undefined) { sets.push("name = ?"); values.push(name); }
    if (overlayConfig !== undefined) { sets.push("config = ?"); values.push(JSON.stringify(overlayConfig)); }
    if (enabled !== undefined) { sets.push("enabled = ?"); values.push(enabled ? 1 : 0); }
    if (sets.length > 0) {
      values.push(request.params.id);
      getDb().prepare(`UPDATE overlays SET ${sets.join(", ")} WHERE id = ?`).run(...values);
    }
    const overlay = getDb().prepare("SELECT * FROM overlays WHERE id = ?").get(request.params.id);
    return deserialize(overlay);
  });

  app.delete("/api/overlays/:id", async (request, reply) => {
    const changes = getDb().prepare("DELETE FROM overlays WHERE id = ?").run(request.params.id).changes;
    if (!changes) return reply.code(404).send({ error: "Overlay not found" });
    return { ok: true };
  });

  app.post("/api/overlays/:id/test", async (request, reply) => {
    const overlay = getDb().prepare("SELECT * FROM overlays WHERE id = ?").get(request.params.id);
    if (!overlay) return reply.code(404).send({ error: "Overlay not found" });
    app.overlayNs.to(`overlay:${overlay.token}`).emit("test", {
      type: "test",
      data: request.body?.testData ?? { message: "Test alert!", username: "TestUser" },
    });
    return { ok: true };
  });

  app.get("/api/overlays/types", async () => {
    return [
      { type: "chat-feed", name: "Chat Feed", description: "Scrolling TikTok LIVE chat messages" },
      { type: "alert-box", name: "Alert Box", description: "Animated alerts for gifts, follows, etc." },
      { type: "goal-bar", name: "Goal Bar", description: "Progress bar toward a target" },
      { type: "leaderboard", name: "Leaderboard", description: "Real-time top gifters" },
      { type: "event-feed", name: "Event Feed", description: "Compact feed of all events" },
    ];
  });
}

function deserialize(row) {
  return { ...row, config: JSON.parse(row.config || "{}"), enabled: Boolean(row.enabled) };
}
