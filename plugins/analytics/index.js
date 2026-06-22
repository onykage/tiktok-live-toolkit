import { sessionsRepo } from "../../src/db/repositories/sessions.js";
import { viewersRepo } from "../../src/db/repositories/viewers.js";
import { creatorsRepo } from "../../src/db/repositories/creators.js";
import { createLogger } from "../../src/util/logger.js";

const log = createLogger("plugin:analytics");

export default function analyticsPlugin({ bus }) {
  const activeSessions = new Map();
  const sessionChatters = new Map();
  const snapshotIntervals = new Map();
  const sessionDeltas = new Map();
  const handlers = [];

  function on(event, handler) {
    bus.on(event, handler);
    handlers.push([event, handler]);
  }

  function getDelta(sessionId) {
    if (!sessionDeltas.has(sessionId)) {
      sessionDeltas.set(sessionId, { likes: 0, gifts: 0, diamonds: 0, messages: 0 });
    }
    return sessionDeltas.get(sessionId);
  }

  on("system:session_start", (envelope) => {
    const { sessionId, username, roomId, creatorId } = envelope.data;
    const creator = creatorsRepo.findById(creatorId);
    if (!creator) return;

    sessionsRepo.create({ id: sessionId, creatorId: creator.id, roomId });
    activeSessions.set(sessionId, { creatorId: creator.id, username });
    sessionChatters.set(sessionId, new Set());
    sessionDeltas.set(sessionId, { likes: 0, gifts: 0, diamonds: 0, messages: 0 });

    const interval = setInterval(() => {
      const delta = getDelta(sessionId);
      sessionsRepo.addSnapshot({
        sessionId,
        viewerCount: 0,
        likesDelta: delta.likes,
        giftsDelta: delta.gifts,
        diamondsDelta: delta.diamonds,
        messagesDelta: delta.messages,
      });
      sessionDeltas.set(sessionId, { likes: 0, gifts: 0, diamonds: 0, messages: 0 });
    }, 60_000);
    snapshotIntervals.set(sessionId, interval);

    log.info(`Session started: ${sessionId} for @${username}`);
  });

  on("system:session_end", (envelope) => {
    const { sessionId } = envelope.data;
    sessionsRepo.end(sessionId);
    activeSessions.delete(sessionId);

    const chatters = sessionChatters.get(sessionId);
    if (chatters) {
      sessionsRepo.incrementStat(sessionId, "unique_chatters", chatters.size);
      sessionChatters.delete(sessionId);
    }

    const interval = snapshotIntervals.get(sessionId);
    if (interval) {
      clearInterval(interval);
      snapshotIntervals.delete(sessionId);
    }
    sessionDeltas.delete(sessionId);

    log.info(`Session ended: ${sessionId}`);
  });

  function upsertViewer(data) {
    if (!data.userId) return;
    viewersRepo.upsert({
      tiktokUserId: data.userId,
      username: data.username,
      displayName: data.displayName,
      avatarUrl: data.avatarUrl,
    });
  }

  on("tiktok:chat", (envelope) => {
    const { data } = envelope;
    upsertViewer(data);
    if (data.userId) viewersRepo.incrementStat(data.userId, "total_messages");

    if (data.sessionId) {
      sessionsRepo.incrementStat(data.sessionId, "total_messages");
      getDelta(data.sessionId).messages++;
      const chatters = sessionChatters.get(data.sessionId);
      if (chatters && data.userId) chatters.add(data.userId);
    }
  });

  on("tiktok:gift", (envelope) => {
    const { data } = envelope;
    if (!data.streakEnd) return;

    upsertViewer(data);
    if (data.userId) viewersRepo.incrementStat(data.userId, "total_diamonds_sent", data.totalDiamonds);

    if (data.sessionId) {
      sessionsRepo.incrementStat(data.sessionId, "total_gifts");
      sessionsRepo.incrementStat(data.sessionId, "total_diamonds", data.totalDiamonds);
      const delta = getDelta(data.sessionId);
      delta.gifts++;
      delta.diamonds += data.totalDiamonds;
    }
  });

  on("tiktok:follow", (envelope) => {
    upsertViewer(envelope.data);
    if (envelope.data.sessionId) {
      sessionsRepo.incrementStat(envelope.data.sessionId, "total_follows");
    }
  });

  on("tiktok:like", (envelope) => {
    const { data } = envelope;
    upsertViewer(data);
    if (data.userId) viewersRepo.incrementStat(data.userId, "total_likes", data.likeCount ?? 1);
    if (data.sessionId) {
      sessionsRepo.incrementStat(data.sessionId, "total_likes", data.likeCount ?? 1);
      getDelta(data.sessionId).likes += data.likeCount ?? 1;
    }
  });

  on("tiktok:share", (envelope) => {
    upsertViewer(envelope.data);
    if (envelope.data.sessionId) {
      sessionsRepo.incrementStat(envelope.data.sessionId, "total_shares");
    }
  });

  on("tiktok:room_stats", (envelope) => {
    if (envelope.data.sessionId) {
      sessionsRepo.updatePeakViewers(envelope.data.sessionId, envelope.data.viewerCount);
    }
  });

  return {
    disable() {
      for (const [event, handler] of handlers) bus.off(event, handler);
      for (const interval of snapshotIntervals.values()) clearInterval(interval);
    },
  };
}
