import { readdirSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { createLogger } from "../util/logger.js";

const log = createLogger("overlays");

export class OverlayRegistry {
  constructor() {
    this.types = new Map();
  }

  scan(overlaysDir) {
    const dir = resolve(overlaysDir);
    if (!existsSync(dir)) return;

    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const indexPath = join(dir, entry.name, "index.html");
      if (!existsSync(indexPath)) continue;

      this.types.set(entry.name, {
        name: entry.name,
        dir: join(dir, entry.name),
        indexPath,
      });
    }
    log.info(`Registered ${this.types.size} overlay type(s)`);
  }

  get(type) {
    return this.types.get(type);
  }

  list() {
    return [...this.types.values()];
  }
}
