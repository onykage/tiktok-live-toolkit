import { readdirSync, existsSync } from "node:fs";
import { readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { createLogger } from "../util/logger.js";

const log = createLogger("plugins");

export class PluginLoader {
  constructor() {
    this.plugins = new Map();
  }

  async scanAndLoad(dir, context) {
    const resolved = resolve(dir);
    if (!existsSync(resolved)) return;

    for (const entry of readdirSync(resolved, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const manifestPath = join(resolved, entry.name, "plugin.json");
      const mainPath = join(resolved, entry.name, "index.js");

      if (!existsSync(manifestPath) || !existsSync(mainPath)) continue;

      try {
        const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
        const mod = await import(mainPath);
        const initFn = mod.default ?? mod;

        if (typeof initFn !== "function") {
          log.warn(`Plugin ${manifest.name} does not export a function, skipping`);
          continue;
        }

        const instance = initFn(context);
        this.plugins.set(manifest.name, {
          manifest,
          instance,
          enabled: true,
        });

        log.info(`Loaded plugin: ${manifest.name} v${manifest.version}`);
      } catch (err) {
        log.error(`Failed to load plugin from ${entry.name}`, err?.message);
      }
    }
  }

  disable(name) {
    const plugin = this.plugins.get(name);
    if (!plugin || !plugin.enabled) return false;
    if (plugin.instance?.disable) plugin.instance.disable();
    plugin.enabled = false;
    log.info(`Disabled plugin: ${name}`);
    return true;
  }

  enable(name) {
    const plugin = this.plugins.get(name);
    if (!plugin || plugin.enabled) return false;
    if (plugin.instance?.enable) plugin.instance.enable();
    plugin.enabled = true;
    log.info(`Enabled plugin: ${name}`);
    return true;
  }

  list() {
    return [...this.plugins.entries()].map(([name, p]) => ({
      name,
      version: p.manifest.version,
      description: p.manifest.description,
      enabled: p.enabled,
    }));
  }

  async stopAll() {
    for (const [name, plugin] of this.plugins) {
      if (plugin.enabled && plugin.instance?.disable) {
        try {
          plugin.instance.disable();
        } catch (err) {
          log.error(`Error disabling plugin ${name}`, err?.message);
        }
      }
    }
  }
}
