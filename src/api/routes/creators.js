import { creatorsRepo } from "../../db/repositories/creators.js";

export function creatorsRoutes(app) {
  const { sourceManager } = app.context;

  app.get("/api/creators", async () => {
    const creators = creatorsRepo.findAll();
    return creators.map((c) => ({
      ...c,
      connectionStatus: sourceManager.status(c.username),
    }));
  });

  app.get("/api/creators/:id", async (request, reply) => {
    const creator = creatorsRepo.findById(request.params.id);
    if (!creator) return reply.code(404).send({ error: "Creator not found" });
    return {
      ...creator,
      connectionStatus: sourceManager.status(creator.username),
    };
  });

  app.post("/api/creators", async (request, reply) => {
    const { username } = request.body ?? {};
    if (!username || !/^[a-z0-9._-]{2,64}$/i.test(username)) {
      return reply.code(400).send({ error: "Invalid username" });
    }
    const creator = creatorsRepo.upsert({ username: username.toLowerCase() });
    sourceManager.addCreator(creator.username, creator.id);
    return reply.code(201).send(creator);
  });

  app.patch("/api/creators/:id", async (request, reply) => {
    const creator = creatorsRepo.findById(request.params.id);
    if (!creator) return reply.code(404).send({ error: "Creator not found" });
    const updated = creatorsRepo.update(creator.id, request.body ?? {});
    return updated;
  });

  app.delete("/api/creators/:id", async (request, reply) => {
    const creator = creatorsRepo.findById(request.params.id);
    if (!creator) return reply.code(404).send({ error: "Creator not found" });
    sourceManager.removeCreator(creator.username);
    creatorsRepo.remove(creator.id);
    return { ok: true };
  });

  app.get("/api/creators/:id/status", async (request, reply) => {
    const creator = creatorsRepo.findById(request.params.id);
    if (!creator) return reply.code(404).send({ error: "Creator not found" });
    return sourceManager.status(creator.username);
  });
}
