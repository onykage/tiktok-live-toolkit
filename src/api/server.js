import Fastify from "fastify";
import cors from "@fastify/cors";
import fstatic from "@fastify/static";
import { Server as SocketIOServer } from "socket.io";
import { resolve } from "node:path";
import { createLogger } from "../util/logger.js";

const log = createLogger("api");

export async function createApiServer({ config, bus, sourceManager, db }) {
  const app = Fastify({ logger: false });

  await app.register(cors, { origin: true });
  await app.register(fstatic, {
    root: resolve("web"),
    prefix: "/",
    decorateReply: false,
    wildcard: false,
  });

  const apiKey = config.apiKeyHash;
  app.addHook("onRequest", async (request, reply) => {
    if (request.url.startsWith("/overlay/") || request.url.startsWith("/stream/") || request.url.startsWith("/api/system/health")) {
      return;
    }
    if (!request.url.startsWith("/api/")) return;

    if (apiKey) {
      const token = request.headers.authorization?.replace("Bearer ", "");
      if (token !== apiKey) {
        reply.code(401).send({ error: "Unauthorized" });
      }
    }
  });

  app.context = { config, bus, sourceManager, db };

  const io = new SocketIOServer(app.server, {
    cors: { origin: "*" },
    path: "/socket.io",
  });

  const panelNs = io.of("/panel");
  panelNs.on("connection", (socket) => {
    if (apiKey) {
      const token = socket.handshake.auth?.token ?? socket.handshake.query?.token;
      if (token !== apiKey) {
        socket.disconnect(true);
        return;
      }
    }
    log.info("Panel client connected");
    socket.on("disconnect", () => log.info("Panel client disconnected"));
  });

  const overlayNs = io.of("/overlay");
  overlayNs.on("connection", (socket) => {
    const token = socket.handshake.query?.token;
    if (token) {
      socket.join(`overlay:${token}`);
      log.info(`Overlay connected with token ${token.slice(0, 8)}...`);
    }
  });

  bus.onWildcard("tiktok:", (envelope) => {
    panelNs.emit("event", envelope);
  });
  bus.onWildcard("system:", (envelope) => {
    panelNs.emit("system", envelope);
  });

  app.io = io;
  app.panelNs = panelNs;
  app.overlayNs = overlayNs;

  return app;
}

export function registerRoutes(app, routeModules) {
  for (const mod of routeModules) {
    mod(app);
  }
}
