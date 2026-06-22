import { chatbotRepo } from "../../src/db/repositories/chatbot.js";
import { creatorsRepo } from "../../src/db/repositories/creators.js";
import { createLogger } from "../../src/util/logger.js";

const log = createLogger("plugin:chatbot");

export default function chatbotPlugin({ bus, sourceManager }) {
  const cooldowns = new Map();
  const seenMembers = new Map();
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

  function matchRule(rule, comment) {
    const val = rule.match_value;
    switch (rule.match_type) {
      case "exact":
        return comment.toLowerCase() === val.toLowerCase();
      case "contains":
        return comment.toLowerCase().includes(val.toLowerCase());
      case "starts_with":
        return comment.toLowerCase().startsWith(val.toLowerCase());
      case "regex":
        try { return new RegExp(val, "i").test(comment); } catch { return false; }
      default:
        return false;
    }
  }

  function interpolateResponse(response, data) {
    return response
      .replace(/\{username\}/g, data.username ?? "")
      .replace(/\{displayName\}/g, data.displayName ?? "")
      .replace(/\{comment\}/g, data.comment ?? "");
  }

  on("tiktok:chat", (envelope) => {
    const { data, source } = envelope;
    const creator = creatorsRepo.findByUsername(source);
    if (!creator) return;

    const rules = chatbotRepo.getRules(creator.id);

    for (const rule of rules) {
      if (!matchRule(rule, data.comment)) continue;

      if (!checkCooldown(`rule:${rule.id}`, rule.cooldown_ms)) continue;
      if (data.userId && !checkCooldown(`rule:${rule.id}:${data.userId}`, rule.user_cooldown_ms)) continue;

      const response = interpolateResponse(rule.response, data);
      const srcObj = sourceManager.sources.get(source);
      if (srcObj?.connection) {
        srcObj.connection.sendMessage(response).catch((err) => {
          log.warn(`Failed to send chatbot response: ${err?.message}`);
        });
      }
      break;
    }
  });

  on("tiktok:member", (envelope) => {
    const { data, source } = envelope;
    const creator = creatorsRepo.findByUsername(source);
    if (!creator) return;

    const messages = chatbotRepo.getWelcomeMessages(creator.id);
    if (messages.length === 0) return;

    const sessionKey = `${source}:${data.sessionId ?? "none"}`;
    if (!seenMembers.has(sessionKey)) seenMembers.set(sessionKey, new Set());
    const seen = seenMembers.get(sessionKey);

    for (const msg of messages) {
      if (msg.first_time_only && data.userId && seen.has(data.userId)) continue;

      if (!checkCooldown(`welcome:${msg.id}`, msg.cooldown_ms)) continue;

      const response = interpolateResponse(msg.message, data);
      const srcObj = sourceManager.sources.get(source);
      if (srcObj?.connection) {
        srcObj.connection.sendMessage(response).catch((err) => {
          log.warn(`Failed to send welcome message: ${err?.message}`);
        });
      }
    }

    if (data.userId) seen.add(data.userId);
  });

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
