import { creatorsRepo } from "../../db/repositories/creators.js";

export function systemRoutes(app) {
  const { sourceManager, config } = app.context;

  app.get("/api/system/health", async () => {
    return { status: "ok", timestamp: new Date().toISOString() };
  });

  app.get("/api/system/status", async () => {
    const sources = sourceManager.getAll();
    const creators = creatorsRepo.findAll();
    return {
      uptime: process.uptime(),
      memoryMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      creators: creators.length,
      connectedSources: sources.filter((s) => s.status === "connected").length,
      sources,
      discord: config.discord.enabled,
    };
  });
}
