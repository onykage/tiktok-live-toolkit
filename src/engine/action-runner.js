import { createLogger } from "../util/logger.js";

const log = createLogger("actions");

export class ActionRunner {
  constructor({ bus }) {
    this.bus = bus;
    this.handlers = new Map();
  }

  register(type, handler) {
    this.handlers.set(type, handler);
  }

  execute(action, envelope) {
    const handler = this.handlers.get(action.type);
    if (!handler) {
      log.warn(`No handler for action type: ${action.type}`);
      return;
    }

    const config = interpolateConfig(action.config ?? {}, envelope);

    try {
      const result = handler(config, envelope);
      if (result && typeof result.catch === "function") {
        result.catch((err) => {
          log.error(`Async action ${action.type} failed`, err?.message);
        });
      }
    } catch (err) {
      log.error(`Action ${action.type} threw`, err?.message);
    }
  }
}

function interpolateConfig(config, envelope) {
  const result = {};
  for (const [key, value] of Object.entries(config)) {
    if (typeof value === "string") {
      result[key] = value.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (_, path) => {
        return getPath(envelope, path) ?? `{{${path}}}`;
      });
    } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      result[key] = interpolateConfig(value, envelope);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function getPath(obj, path) {
  const parts = path.split(".");
  let current = obj;
  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    current = current[part];
  }
  return current !== undefined ? String(current) : undefined;
}
