import { getDb } from "../database.js";

export const sessionsRepo = {
  create({ id, creatorId, roomId }) {
    getDb()
      .prepare("INSERT INTO sessions (id, creator_id, room_id) VALUES (?, ?, ?)")
      .run(id, creatorId, roomId ?? null);
    return this.findById(id);
  },

  findById(id) {
    return getDb().prepare("SELECT * FROM sessions WHERE id = ?").get(id);
  },

  findByCreator(creatorId, { limit = 20, offset = 0 } = {}) {
    return getDb()
      .prepare("SELECT * FROM sessions WHERE creator_id = ? ORDER BY started_at DESC LIMIT ? OFFSET ?")
      .all(creatorId, limit, offset);
  },

  findActive(creatorId) {
    return getDb()
      .prepare("SELECT * FROM sessions WHERE creator_id = ? AND ended_at IS NULL ORDER BY started_at DESC LIMIT 1")
      .get(creatorId);
  },

  end(id) {
    getDb().prepare("UPDATE sessions SET ended_at = datetime('now') WHERE id = ? AND ended_at IS NULL").run(id);
    return this.findById(id);
  },

  incrementStat(id, field, amount = 1) {
    const allowed = ["peak_viewers", "total_likes", "total_gifts", "total_diamonds", "total_shares", "total_follows", "total_messages", "unique_chatters"];
    if (!allowed.includes(field)) return;
    getDb().prepare(`UPDATE sessions SET ${field} = ${field} + ? WHERE id = ?`).run(amount, id);
  },

  updatePeakViewers(id, viewerCount) {
    getDb()
      .prepare("UPDATE sessions SET peak_viewers = MAX(peak_viewers, ?) WHERE id = ?")
      .run(viewerCount, id);
  },

  addSnapshot({ sessionId, viewerCount, likesDelta, giftsDelta, diamondsDelta, messagesDelta }) {
    getDb()
      .prepare(
        `INSERT INTO session_snapshots (session_id, viewer_count, likes_delta, gifts_delta, diamonds_delta, messages_delta)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(sessionId, viewerCount ?? 0, likesDelta ?? 0, giftsDelta ?? 0, diamondsDelta ?? 0, messagesDelta ?? 0);
  },

  getSnapshots(sessionId) {
    return getDb()
      .prepare("SELECT * FROM session_snapshots WHERE session_id = ? ORDER BY captured_at ASC")
      .all(sessionId);
  },

  getSummary(creatorId) {
    return getDb()
      .prepare(
        `SELECT
          COUNT(*) as total_sessions,
          COALESCE(SUM(total_gifts), 0) as total_gifts,
          COALESCE(SUM(total_diamonds), 0) as total_diamonds,
          COALESCE(SUM(total_messages), 0) as total_messages,
          COALESCE(SUM(total_follows), 0) as total_follows,
          COALESCE(MAX(peak_viewers), 0) as all_time_peak,
          COALESCE(AVG(peak_viewers), 0) as avg_peak_viewers
        FROM sessions WHERE creator_id = ? AND ended_at IS NOT NULL`,
      )
      .get(creatorId);
  },
};
