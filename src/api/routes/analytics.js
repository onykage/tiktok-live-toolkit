import { sessionsRepo } from "../../db/repositories/sessions.js";
import { viewersRepo } from "../../db/repositories/viewers.js";
import { getDb } from "../../db/database.js";

export function analyticsRoutes(app) {
  app.get("/api/analytics/sessions", async (request) => {
    const { creator_id, limit, offset } = request.query ?? {};
    if (!creator_id) return [];
    return sessionsRepo.findByCreator(Number(creator_id), {
      limit: Number(limit) || 20,
      offset: Number(offset) || 0,
    });
  });

  app.get("/api/analytics/sessions/:id", async (request, reply) => {
    const session = sessionsRepo.findById(request.params.id);
    if (!session) return reply.code(404).send({ error: "Session not found" });
    const snapshots = sessionsRepo.getSnapshots(request.params.id);
    return { ...session, snapshots };
  });

  app.get("/api/analytics/summary/:creatorId", async (request) => {
    return sessionsRepo.getSummary(Number(request.params.creatorId));
  });

  app.get("/api/analytics/top-gifters/:creatorId", async (request) => {
    const limit = Number(request.query.limit) || 10;
    return getDb()
      .prepare(
        `SELECT v.*, la.points
         FROM viewers v
         LEFT JOIN loyalty_accounts la ON la.viewer_id = v.id AND la.creator_id = ?
         ORDER BY v.total_diamonds_sent DESC LIMIT ?`,
      )
      .all(Number(request.params.creatorId), limit);
  });

  app.get("/api/analytics/gifts", async () => {
    return getDb().prepare("SELECT * FROM gift_catalog ORDER BY diamond_count DESC").all();
  });
}
