import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getDb } from "../db/database.js";
import { createLogger } from "../util/logger.js";

const log = createLogger("overlay-server");

export function registerOverlayRoutes(app, registry) {
  app.get("/overlay/:token", async (request, reply) => {
    const { token } = request.params;

    const overlay = getDb()
      .prepare("SELECT o.*, c.username FROM overlays o JOIN creators c ON c.id = o.creator_id WHERE o.token = ? AND o.enabled = 1")
      .get(token);

    if (!overlay) {
      return reply.code(404).send("Overlay not found");
    }

    const overlayType = registry.get(overlay.type);
    if (!overlayType) {
      return reply.code(404).send(`Overlay type "${overlay.type}" not found`);
    }

    let html = readFileSync(overlayType.indexPath, "utf8");

    const overlayConfig = {
      id: overlay.id,
      type: overlay.type,
      token: overlay.token,
      creator: overlay.username,
      config: JSON.parse(overlay.config || "{}"),
      socketUrl: app.context.config.overlay.publicUrl,
    };

    html = html.replace(
      "<!-- OVERLAY_CONFIG -->",
      `<script>window.__OVERLAY_CONFIG__ = ${JSON.stringify(overlayConfig)};</script>`,
    );

    reply.type("text/html").send(html);
  });

  app.get("/overlay/:token/style.css", async (request, reply) => {
    const overlay = getDb().prepare("SELECT type FROM overlays WHERE token = ?").get(request.params.token);
    if (!overlay) return reply.code(404).send("");

    const overlayType = registry.get(overlay.type);
    if (!overlayType) return reply.code(404).send("");

    try {
      const css = readFileSync(join(overlayType.dir, "style.css"), "utf8");
      reply.type("text/css").send(css);
    } catch {
      reply.type("text/css").send("");
    }
  });
}
