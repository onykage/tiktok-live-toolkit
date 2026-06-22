import { TikTokLiveConnection, WebcastEvent, ControlEvent } from "tiktok-live-connector";
import { v4 as uuidv4 } from "uuid";
import { createLogger } from "../util/logger.js";
import { EVENT_TYPES } from "./event-bus.js";
import {
  normalizeChat,
  normalizeGift,
  normalizeFollow,
  normalizeLike,
  normalizeShare,
  normalizeMember,
  normalizeSubscribe,
  normalizeSuperFan,
  normalizeQuestion,
  normalizeEmote,
  normalizeEnvelope,
  normalizeBattleStart,
  normalizeBattleUpdate,
  normalizeRoomStats,
  normalizeGoalUpdate,
  normalizePoll,
  normalizeShopPurchase,
  normalizeRankUpdate,
  normalizePin,
  normalizeStreamEnd,
  normalizeBarrage,
} from "./event-normalizer.js";

const log = createLogger("source");
const RECONNECT_DELAYS_MS = [2_000, 5_000, 10_000, 30_000, 60_000];

const EVENT_MAP = [
  [WebcastEvent.CHAT, EVENT_TYPES.CHAT, normalizeChat],
  [WebcastEvent.GIFT, EVENT_TYPES.GIFT, normalizeGift],
  [WebcastEvent.FOLLOW, EVENT_TYPES.FOLLOW, normalizeFollow],
  [WebcastEvent.LIKE, EVENT_TYPES.LIKE, normalizeLike],
  [WebcastEvent.SHARE, EVENT_TYPES.SHARE, normalizeShare],
  [WebcastEvent.MEMBER, EVENT_TYPES.MEMBER, normalizeMember],
  [WebcastEvent.EMOTE, EVENT_TYPES.EMOTE, normalizeEmote],
  [WebcastEvent.ENVELOPE, EVENT_TYPES.ENVELOPE, normalizeEnvelope],
  [WebcastEvent.QUESTION_NEW, EVENT_TYPES.QUESTION, normalizeQuestion],
  [WebcastEvent.LINK_MIC_BATTLE, EVENT_TYPES.BATTLE_START, normalizeBattleStart],
  [WebcastEvent.LINK_MIC_ARMIES, EVENT_TYPES.BATTLE_UPDATE, normalizeBattleUpdate],
  [WebcastEvent.ROOM_USER, EVENT_TYPES.ROOM_STATS, normalizeRoomStats],
  [WebcastEvent.GOAL_UPDATE, EVENT_TYPES.GOAL_UPDATE, normalizeGoalUpdate],
  [WebcastEvent.POLL_MESSAGE, EVENT_TYPES.POLL, normalizePoll],
  [WebcastEvent.OEC_LIVE_SHOPPING, EVENT_TYPES.SHOP_PURCHASE, normalizeShopPurchase],
  [WebcastEvent.RANK_UPDATE, EVENT_TYPES.RANK_UPDATE, normalizeRankUpdate],
  [WebcastEvent.ROOM_PIN, EVENT_TYPES.PIN, normalizePin],
  [WebcastEvent.BARRAGE, EVENT_TYPES.BARRAGE, normalizeBarrage],
];

const SUB_EVENTS = [
  [WebcastEvent.SUB_NOTIFY, EVENT_TYPES.SUBSCRIBE, normalizeSubscribe],
  [WebcastEvent.SUPER_FAN, EVENT_TYPES.SUPER_FAN, normalizeSuperFan],
  [WebcastEvent.SUPER_FAN_JOIN, EVENT_TYPES.SUPER_FAN, normalizeSuperFan],
];

export class SourceManager {
  constructor({ bus, tiktokConfig }) {
    this.bus = bus;
    this.tiktokConfig = tiktokConfig;
    this.sources = new Map();
  }

  addCreator(username, creatorId) {
    const lower = username.toLowerCase();
    if (this.sources.has(lower)) return this.sources.get(lower);

    const source = {
      username: lower,
      creatorId,
      connection: null,
      connected: false,
      running: false,
      stopped: false,
      roomId: null,
      sessionId: null,
      retry: 0,
      timer: null,
      recentIds: new Map(),
    };
    this.sources.set(lower, source);
    void this.connect(source);
    return source;
  }

  removeCreator(username) {
    const lower = username.toLowerCase();
    const source = this.sources.get(lower);
    if (!source) return;

    source.stopped = true;
    clearTimeout(source.timer);
    if (source.connection) {
      source.connection.disconnect().catch(() => {});
    }
    if (source.sessionId) {
      this.bus.publish(EVENT_TYPES.SESSION_END, lower, {
        username: lower,
        sessionId: source.sessionId,
      });
    }
    this.sources.delete(lower);
    log.info(`Removed creator ${lower}`);
  }

  status(username) {
    const source = this.sources.get(username.toLowerCase());
    if (!source) return { status: "not_configured" };
    if (source.connected) return { status: "connected", roomId: source.roomId, sessionId: source.sessionId };
    if (source.running) return { status: "connecting" };
    return { status: "waiting" };
  }

  getAll() {
    const result = [];
    for (const source of this.sources.values()) {
      result.push({
        username: source.username,
        creatorId: source.creatorId,
        ...this.status(source.username),
      });
    }
    return result;
  }

  async connect(source) {
    if (source.stopped || source.running || source.connected) return;
    source.running = true;

    const opts = {
      processInitialData: false,
      fetchRoomInfoOnConnect: true,
      enableExtendedGiftInfo: this.tiktokConfig.enableExtendedGiftInfo,
    };
    if (this.tiktokConfig.signApiKey) {
      opts.signApiKey = this.tiktokConfig.signApiKey;
    }

    const connection = new TikTokLiveConnection(source.username, opts);
    source.connection = connection;

    for (const [webcastEvent, internalType, normalizer] of EVENT_MAP) {
      connection.on(webcastEvent, (data) => {
        this.handleEvent(source, internalType, normalizer, data);
      });
    }
    for (const [webcastEvent, internalType, normalizer] of SUB_EVENTS) {
      connection.on(webcastEvent, (data) => {
        this.handleEvent(source, internalType, normalizer, data);
      });
    }

    connection.on(WebcastEvent.STREAM_END, (data) => {
      const normalized = normalizeStreamEnd(data);
      this.bus.publish(EVENT_TYPES.STREAM_END, source.username, normalized, data);
      this.endSession(source);
      this.scheduleReconnect(source, true, "stream ended", connection);
    });
    connection.on(ControlEvent.DISCONNECTED, () => {
      this.scheduleReconnect(source, false, "connection closed", connection);
    });
    connection.on(ControlEvent.ERROR, (error) => {
      log.error(`[${source.username}] connection error`, error?.message ?? error);
    });

    try {
      const state = await connection.connect();
      if (source.stopped) {
        await connection.disconnect().catch(() => {});
        return;
      }
      source.connected = true;
      source.running = false;
      source.retry = 0;
      source.roomId = state.roomId;

      this.startSession(source);
      this.bus.publish(EVENT_TYPES.SOURCE_CONNECTED, source.username, {
        username: source.username,
        roomId: state.roomId,
        creatorId: source.creatorId,
      });

      log.info(`[${source.username}] connected to room ${state.roomId}`);
    } catch (error) {
      source.running = false;
      const offline = /offline|not live|room.*not found/i.test(
        `${error?.name ?? ""} ${error?.message ?? error}`,
      );
      log.info(
        `[${source.username}] ${offline ? "offline" : "connect failed"}: ${error?.message ?? error}`,
      );
      this.scheduleReconnect(source, offline, "connect failed", connection);
    }
  }

  scheduleReconnect(source, offline, reason, connection) {
    if (source.stopped || source.timer || (connection && source.connection !== connection)) {
      return;
    }
    source.connected = false;
    source.running = false;
    source.roomId = null;
    source.connection = null;
    connection?.disconnect().catch(() => {});

    if (source.sessionId) {
      this.endSession(source);
    }

    this.bus.publish(EVENT_TYPES.SOURCE_DISCONNECTED, source.username, {
      username: source.username,
      reason,
      creatorId: source.creatorId,
    });

    const delay = offline
      ? this.tiktokConfig.offlinePollMs
      : RECONNECT_DELAYS_MS[Math.min(source.retry++, RECONNECT_DELAYS_MS.length - 1)];

    log.info(`[${source.username}] ${reason}; retrying in ${Math.round(delay / 1000)}s`);
    source.timer = setTimeout(() => {
      source.timer = null;
      void this.connect(source);
    }, delay);
  }

  handleEvent(source, type, normalizer, rawData) {
    const msgId = String(rawData?.msgId ?? rawData?.messageId ?? rawData?.common?.msgId ?? "");
    if (msgId) {
      const now = Date.now();
      for (const [seenId, timestamp] of source.recentIds) {
        if (now - timestamp > 120_000) source.recentIds.delete(seenId);
      }
      if (source.recentIds.has(msgId)) return;
      source.recentIds.set(msgId, now);
    }

    try {
      const data = normalizer(rawData);
      data.sessionId = source.sessionId;
      this.bus.publish(type, source.username, data, rawData);
    } catch (err) {
      log.error(`[${source.username}] normalize error for ${type}`, err?.message);
    }
  }

  startSession(source) {
    source.sessionId = uuidv4();
    this.bus.publish(EVENT_TYPES.SESSION_START, source.username, {
      username: source.username,
      sessionId: source.sessionId,
      roomId: source.roomId,
      creatorId: source.creatorId,
    });
  }

  endSession(source) {
    if (!source.sessionId) return;
    this.bus.publish(EVENT_TYPES.SESSION_END, source.username, {
      username: source.username,
      sessionId: source.sessionId,
      creatorId: source.creatorId,
    });
    source.sessionId = null;
  }

  async stop() {
    const ops = [];
    for (const source of this.sources.values()) {
      source.stopped = true;
      clearTimeout(source.timer);
      if (source.sessionId) this.endSession(source);
      if (source.connection) {
        ops.push(source.connection.disconnect().catch(() => {}));
      }
    }
    await Promise.allSettled(ops);
    this.sources.clear();
  }
}
