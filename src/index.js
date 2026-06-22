import { config } from "./config.js";
import { setLogLevel, createLogger } from "./util/logger.js";
import { initDatabase, closeDatabase } from "./db/database.js";
import { EventBus } from "./core/event-bus.js";
import { SourceManager } from "./core/source-manager.js";
import { TriggerEngine } from "./engine/trigger-engine.js";
import { ActionRunner } from "./engine/action-runner.js";
import { DiscordBot } from "./discord/bot.js";
import { createApiServer, registerRoutes } from "./api/server.js";
import { OverlayRegistry } from "./overlay/overlay-registry.js";
import { registerOverlayRoutes } from "./overlay/overlay-server.js";
import { PluginLoader } from "./plugins/plugin-loader.js";
import { creatorsRepo } from "./db/repositories/creators.js";

import { creatorsRoutes } from "./api/routes/creators.js";
import { systemRoutes } from "./api/routes/system.js";
import { triggersRoutes } from "./api/routes/triggers.js";
import { overlaysRoutes } from "./api/routes/overlays.js";
import { chatbotRoutes } from "./api/routes/chatbot.js";
import { loyaltyRoutes } from "./api/routes/loyalty.js";
import { analyticsRoutes } from "./api/routes/analytics.js";
import { discordRoutes } from "./api/routes/discord.js";
import { streamRoutes } from "./api/routes/stream.js";

import { discordMessageAction } from "./engine/builtin-actions/discord-message.js";
import { discordEmbedAction } from "./engine/builtin-actions/discord-embed.js";
import { overlayAlertAction } from "./engine/builtin-actions/overlay-alert.js";
import { httpWebhookAction } from "./engine/builtin-actions/http-webhook.js";
import { playSoundAction } from "./engine/builtin-actions/play-sound.js";
import { ttsAction } from "./engine/builtin-actions/tts.js";

const log = createLogger("main");

async function main() {
  setLogLevel(config.logLevel);
  log.info("TikTok LIVE Toolkit v2 starting...");

  // 1. Database
  initDatabase(config.dbPath);
  log.info("Database initialized");

  // 2. Event bus
  const bus = new EventBus();

  // 3. Source manager (TikTok connections)
  const sourceManager = new SourceManager({
    bus,
    tiktokConfig: config.tiktok,
  });

  // 4. Discord bot
  const discordBot = new DiscordBot({ config, bus, sourceManager });

  // 5. Action runner + built-in actions
  const actionRunner = new ActionRunner({ bus });

  // 6. Trigger engine
  const triggerEngine = new TriggerEngine({ bus, actionRunner });

  // 7. API server
  const app = await createApiServer({ config, bus, sourceManager });
  app.context.discordBot = discordBot;
  app.context.triggerEngine = triggerEngine;

  // Register built-in actions (needs app.overlayNs)
  actionRunner.register("discord-message", discordMessageAction(discordBot));
  actionRunner.register("discord-embed", discordEmbedAction(discordBot));
  actionRunner.register("overlay-alert", overlayAlertAction(app.overlayNs));
  actionRunner.register("http-webhook", httpWebhookAction());
  actionRunner.register("play-sound", playSoundAction(app.overlayNs));
  actionRunner.register("tts", ttsAction(app.overlayNs));

  // 8. Overlay registry
  const overlayRegistry = new OverlayRegistry();
  overlayRegistry.scan("./overlays");

  // 9. Register API routes
  registerRoutes(app, [
    creatorsRoutes,
    systemRoutes,
    triggersRoutes,
    overlaysRoutes,
    chatbotRoutes,
    loyaltyRoutes,
    analyticsRoutes,
    discordRoutes,
    streamRoutes,
  ]);
  registerOverlayRoutes(app, overlayRegistry);

  // Forward events to overlay Socket.IO
  bus.onWildcard("tiktok:", (envelope) => {
    app.overlayNs.emit("event", envelope);
  });

  // 10. Plugin loader
  const pluginLoader = new PluginLoader();
  const pluginContext = { bus, config, sourceManager, discordBot };
  await pluginLoader.scanAndLoad(config.pluginsDir, pluginContext);
  if (config.externalPluginsDir) {
    await pluginLoader.scanAndLoad(config.externalPluginsDir, pluginContext);
  }

  // Plugin management API
  app.get("/api/plugins", async () => pluginLoader.list());
  app.post("/api/plugins/:name/enable", async (request, reply) => {
    const ok = pluginLoader.enable(request.params.name);
    return ok ? { ok: true } : reply.code(404).send({ error: "Plugin not found or already enabled" });
  });
  app.post("/api/plugins/:name/disable", async (request, reply) => {
    const ok = pluginLoader.disable(request.params.name);
    return ok ? { ok: true } : reply.code(404).send({ error: "Plugin not found or already disabled" });
  });

  // 11. Start trigger engine
  triggerEngine.start();

  // 12. Start Discord bot
  await discordBot.start();

  // 13. Load creators and start TikTok connections
  const creators = creatorsRepo.findActive();
  for (const creator of creators) {
    sourceManager.addCreator(creator.username, creator.id);
  }
  log.info(`Loaded ${creators.length} creator(s)`);

  // 14. v1 data migration
  if (config.v1DataPath) {
    await migrateV1Data(config.v1DataPath, sourceManager);
  }

  // 15. Start HTTP server
  await app.listen({ port: config.port, host: config.host });
  log.info(`API server listening on http://${config.host}:${config.port}`);
  log.info(`Overlay URLs: http://${config.host}:${config.port}/overlay/<token>`);

  // Shutdown handlers
  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    log.info(`${signal} received, shutting down...`);

    triggerEngine.stop();
    await pluginLoader.stopAll();
    await sourceManager.stop();
    await discordBot.stop();
    await app.close();
    closeDatabase();

    process.exit(0);
  }

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("unhandledRejection", (error) =>
    log.error("Unhandled rejection", error?.message ?? error),
  );
}

async function migrateV1Data(dataPath, sourceManager) {
  try {
    const { readFile } = await import("node:fs/promises");
    const raw = await readFile(dataPath, "utf8");
    const { relays } = JSON.parse(raw);
    if (!Array.isArray(relays) || relays.length === 0) return;

    const { getDb } = await import("./db/database.js");
    const db = getDb();

    const existing = db.prepare("SELECT COUNT(*) as c FROM relay_targets").get();
    if (existing.c > 0) {
      log.info("v1 migration skipped: relay_targets already has data");
      return;
    }

    let migrated = 0;
    for (const relay of relays) {
      const creator = creatorsRepo.upsert({ username: relay.username });
      try {
        db.prepare(
          "INSERT INTO relay_targets (creator_id, guild_id, channel_id, created_by) VALUES (?, ?, ?, ?)",
        ).run(creator.id, relay.guildId, relay.channelId, relay.createdBy ?? null);
        sourceManager.addCreator(creator.username, creator.id);
        migrated++;
      } catch {
        // duplicate, skip
      }
    }
    log.info(`v1 migration: imported ${migrated} relay(s) from ${dataPath}`);
  } catch (err) {
    if (err.code !== "ENOENT") {
      log.error("v1 migration failed", err?.message);
    }
  }
}

main().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
