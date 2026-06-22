import { chatbotRepo } from "../../db/repositories/chatbot.js";

export function chatbotRoutes(app) {
  app.get("/api/chatbot/rules", async (request) => {
    const creatorId = request.query.creator_id;
    if (!creatorId) return [];
    return chatbotRepo.getAllRules(Number(creatorId));
  });

  app.post("/api/chatbot/rules", async (request, reply) => {
    const body = request.body ?? {};
    if (!body.creatorId || !body.matchValue || !body.response) {
      return reply.code(400).send({ error: "creatorId, matchValue, and response are required" });
    }
    const rule = chatbotRepo.createRule(body);
    return reply.code(201).send(rule);
  });

  app.put("/api/chatbot/rules/:id", async (request, reply) => {
    const existing = chatbotRepo.findRuleById(request.params.id);
    if (!existing) return reply.code(404).send({ error: "Rule not found" });
    const updated = chatbotRepo.updateRule(Number(request.params.id), request.body ?? {});
    return updated;
  });

  app.delete("/api/chatbot/rules/:id", async (request, reply) => {
    const removed = chatbotRepo.removeRule(Number(request.params.id));
    if (!removed) return reply.code(404).send({ error: "Rule not found" });
    return { ok: true };
  });

  app.get("/api/chatbot/welcome", async (request) => {
    const creatorId = request.query.creator_id;
    if (!creatorId) return [];
    return chatbotRepo.getWelcomeMessages(Number(creatorId));
  });

  app.post("/api/chatbot/welcome", async (request, reply) => {
    const body = request.body ?? {};
    if (!body.creatorId || !body.message) {
      return reply.code(400).send({ error: "creatorId and message are required" });
    }
    const msg = chatbotRepo.createWelcomeMessage(body);
    return reply.code(201).send(msg);
  });

  app.put("/api/chatbot/welcome/:id", async (request, reply) => {
    chatbotRepo.updateWelcomeMessage(Number(request.params.id), request.body ?? {});
    return { ok: true };
  });

  app.delete("/api/chatbot/welcome/:id", async (request, reply) => {
    const removed = chatbotRepo.removeWelcomeMessage(Number(request.params.id));
    if (!removed) return reply.code(404).send({ error: "Welcome message not found" });
    return { ok: true };
  });
}
