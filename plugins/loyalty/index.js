import { loyaltyRepo } from "../../src/db/repositories/loyalty.js";
import { viewersRepo } from "../../src/db/repositories/viewers.js";
import { creatorsRepo } from "../../src/db/repositories/creators.js";
import { createLogger } from "../../src/util/logger.js";

const log = createLogger("plugin:loyalty");

const EVENT_TYPE_MAP = {
  "tiktok:chat": "chat",
  "tiktok:gift": "gift",
  "tiktok:follow": "follow",
  "tiktok:like": "like",
  "tiktok:share": "share",
  "tiktok:subscribe": "subscribe",
  "tiktok:member": "join",
};

export default function loyaltyPlugin({ bus }) {
  const cooldowns = new Map();
  const handlers = [];

  function on(event, handler) {
    bus.on(event, handler);
    handlers.push([event, handler]);
  }

  function checkCooldown(key, ms) {
    if (!ms) return true;
    const now = Date.now();
    const last = cooldowns.get(key);
    if (last && now - last < ms) return false;
    cooldowns.set(key, now);
    return true;
  }

  function processEvent(envelope) {
    const { data, source, type } = envelope;
    if (!data.userId) return;

    const ruleType = EVENT_TYPE_MAP[type];
    if (!ruleType) return;

    const creator = creatorsRepo.findByUsername(source);
    if (!creator) return;

    const rules = loyaltyRepo.getRules(creator.id);
    const rule = rules.find((r) => r.event_type === ruleType);
    if (!rule || !rule.points) return;

    const cooldownKey = `loyalty:${creator.id}:${data.userId}:${ruleType}`;
    if (!checkCooldown(cooldownKey, rule.cooldown_ms)) return;

    const viewer = viewersRepo.findByTiktokId(data.userId);
    if (!viewer) return;

    let points = rule.points;
    if (type === "tiktok:gift" && data.totalDiamonds) {
      points = Math.max(rule.points, Math.floor(data.totalDiamonds / 10));
    }

    loyaltyRepo.addPoints(viewer.id, creator.id, points);
  }

  for (const eventType of Object.keys(EVENT_TYPE_MAP)) {
    on(eventType, processEvent);
  }

  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, time] of cooldowns) {
      if (now - time > 300_000) cooldowns.delete(key);
    }
  }, 60_000);

  return {
    disable() {
      for (const [event, handler] of handlers) bus.off(event, handler);
      clearInterval(cleanupInterval);
    },
  };
}
