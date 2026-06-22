import { loyaltyRepo } from "../../db/repositories/loyalty.js";

export function loyaltyRoutes(app) {
  app.get("/api/loyalty/config/:creatorId", async (request) => {
    return loyaltyRepo.getRules(Number(request.params.creatorId));
  });

  app.put("/api/loyalty/config/:creatorId", async (request, reply) => {
    const rules = request.body?.rules;
    if (!Array.isArray(rules)) return reply.code(400).send({ error: "rules array required" });
    for (const rule of rules) {
      loyaltyRepo.upsertRule({
        creatorId: Number(request.params.creatorId),
        eventType: rule.eventType,
        points: rule.points,
        cooldownMs: rule.cooldownMs,
      });
    }
    return loyaltyRepo.getRules(Number(request.params.creatorId));
  });

  app.get("/api/loyalty/leaderboard/:creatorId", async (request) => {
    const limit = Number(request.query.limit) || 10;
    return loyaltyRepo.leaderboard(Number(request.params.creatorId), { limit });
  });

  app.get("/api/loyalty/rewards/:creatorId", async (request) => {
    return loyaltyRepo.getRewards(Number(request.params.creatorId));
  });

  app.post("/api/loyalty/rewards", async (request, reply) => {
    const body = request.body ?? {};
    if (!body.creatorId || !body.name || !body.cost) {
      return reply.code(400).send({ error: "creatorId, name, and cost are required" });
    }
    const reward = loyaltyRepo.createReward(body);
    return reply.code(201).send(reward);
  });

  app.get("/api/loyalty/viewer/:viewerId", async (request) => {
    const creatorId = request.query.creator_id;
    if (!creatorId) return { error: "creator_id query param required" };
    const account = loyaltyRepo.getAccount(Number(request.params.viewerId), Number(creatorId));
    return account ?? { points: 0, level: 1 };
  });

  app.post("/api/loyalty/viewer/:viewerId/adjust", async (request, reply) => {
    const { creatorId, amount } = request.body ?? {};
    if (!creatorId || amount === undefined) {
      return reply.code(400).send({ error: "creatorId and amount are required" });
    }
    const account = loyaltyRepo.addPoints(Number(request.params.viewerId), Number(creatorId), Number(amount));
    return account;
  });
}
