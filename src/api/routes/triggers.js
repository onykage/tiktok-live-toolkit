import { v4 as uuidv4 } from "uuid";
import { triggersRepo } from "../../db/repositories/triggers.js";
import { EVENT_TYPES } from "../../core/event-bus.js";

export function triggersRoutes(app) {
  app.get("/api/triggers", async (request) => {
    const { creator, eventType, enabled } = request.query ?? {};
    return triggersRepo.findAll({
      creatorUsername: creator,
      eventType,
      enabled: enabled === undefined ? undefined : enabled === "true",
    });
  });

  app.get("/api/triggers/:id", async (request, reply) => {
    const trigger = triggersRepo.findById(request.params.id);
    if (!trigger) return reply.code(404).send({ error: "Trigger not found" });
    return trigger;
  });

  app.post("/api/triggers", async (request, reply) => {
    const body = request.body ?? {};
    if (!body.name || !body.eventType) {
      return reply.code(400).send({ error: "name and eventType are required" });
    }
    const trigger = triggersRepo.create({
      id: uuidv4(),
      ...body,
    });
    if (app.context.triggerEngine) app.context.triggerEngine.reload();
    return reply.code(201).send(trigger);
  });

  app.put("/api/triggers/:id", async (request, reply) => {
    const existing = triggersRepo.findById(request.params.id);
    if (!existing) return reply.code(404).send({ error: "Trigger not found" });
    const updated = triggersRepo.update(request.params.id, request.body ?? {});
    if (app.context.triggerEngine) app.context.triggerEngine.reload();
    return updated;
  });

  app.patch("/api/triggers/:id", async (request, reply) => {
    const existing = triggersRepo.findById(request.params.id);
    if (!existing) return reply.code(404).send({ error: "Trigger not found" });
    const updated = triggersRepo.update(request.params.id, request.body ?? {});
    if (app.context.triggerEngine) app.context.triggerEngine.reload();
    return updated;
  });

  app.delete("/api/triggers/:id", async (request, reply) => {
    const removed = triggersRepo.remove(request.params.id);
    if (!removed) return reply.code(404).send({ error: "Trigger not found" });
    if (app.context.triggerEngine) app.context.triggerEngine.reload();
    return { ok: true };
  });

  app.get("/api/triggers/event-types", async () => {
    return Object.entries(EVENT_TYPES)
      .filter(([, v]) => v.startsWith("tiktok:"))
      .map(([key, value]) => ({ key, type: value }));
  });

  app.post("/api/triggers/:id/test", async (request, reply) => {
    const trigger = triggersRepo.findById(request.params.id);
    if (!trigger) return reply.code(404).send({ error: "Trigger not found" });
    if (app.context.triggerEngine) {
      const testEvent = {
        type: trigger.event_type ?? trigger.eventType,
        source: "test",
        timestamp: Date.now(),
        data: request.body?.testData ?? {
          userId: "test_user",
          username: "test_viewer",
          displayName: "Test Viewer",
          comment: "test message",
          diamondCount: 100,
        },
      };
      app.context.triggerEngine.evaluate(testEvent);
    }
    return { ok: true, message: "Test event dispatched" };
  });
}
