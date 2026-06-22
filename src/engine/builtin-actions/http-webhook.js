import { createLogger } from "../../util/logger.js";

const log = createLogger("webhook");

export function httpWebhookAction() {
  return async (config, envelope) => {
    const url = config.url;
    if (!url) return;

    try {
      const response = await fetch(url, {
        method: config.method ?? "POST",
        headers: {
          "Content-Type": "application/json",
          ...(config.headers ?? {}),
        },
        body: JSON.stringify({
          type: envelope.type,
          source: envelope.source,
          timestamp: envelope.timestamp,
          data: envelope.data,
        }),
        signal: AbortSignal.timeout(10_000),
      });

      if (!response.ok) {
        log.warn(`Webhook ${url} returned ${response.status}`);
      }
    } catch (err) {
      log.error(`Webhook ${url} failed`, err?.message);
    }
  };
}
