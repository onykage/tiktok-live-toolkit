import { EventEmitter } from "node:events";

export class EventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(100);
    this._wildcardListeners = new Map();
  }

  publish(type, source, data, raw) {
    const envelope = {
      type,
      source,
      timestamp: Date.now(),
      data,
      raw: raw ?? null,
    };
    this.emit(type, envelope);

    for (const [prefix, handlers] of this._wildcardListeners) {
      if (type.startsWith(prefix)) {
        for (const handler of handlers) {
          try {
            handler(envelope);
          } catch (err) {
            this.emit("error", err);
          }
        }
      }
    }
    return envelope;
  }

  onWildcard(prefix, handler) {
    if (!this._wildcardListeners.has(prefix)) {
      this._wildcardListeners.set(prefix, new Set());
    }
    this._wildcardListeners.get(prefix).add(handler);
    return () => this.offWildcard(prefix, handler);
  }

  offWildcard(prefix, handler) {
    const handlers = this._wildcardListeners.get(prefix);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) this._wildcardListeners.delete(prefix);
    }
  }
}

export const EVENT_TYPES = {
  CHAT: "tiktok:chat",
  GIFT: "tiktok:gift",
  FOLLOW: "tiktok:follow",
  LIKE: "tiktok:like",
  SHARE: "tiktok:share",
  MEMBER: "tiktok:member",
  SUBSCRIBE: "tiktok:subscribe",
  SUPER_FAN: "tiktok:super_fan",
  QUESTION: "tiktok:question",
  EMOTE: "tiktok:emote",
  ENVELOPE: "tiktok:envelope",
  BATTLE_START: "tiktok:battle_start",
  BATTLE_UPDATE: "tiktok:battle_update",
  ROOM_STATS: "tiktok:room_stats",
  GOAL_UPDATE: "tiktok:goal_update",
  POLL: "tiktok:poll",
  SHOP_PURCHASE: "tiktok:shop_purchase",
  RANK_UPDATE: "tiktok:rank_update",
  PIN: "tiktok:pin",
  STREAM_END: "tiktok:stream_end",
  BARRAGE: "tiktok:barrage",

  SOURCE_CONNECTED: "system:source_connected",
  SOURCE_DISCONNECTED: "system:source_disconnected",
  SESSION_START: "system:session_start",
  SESSION_END: "system:session_end",
};
