import { getDb } from "../database.js";

export const loyaltyRepo = {
  getAccount(viewerId, creatorId) {
    return getDb()
      .prepare("SELECT * FROM loyalty_accounts WHERE viewer_id = ? AND creator_id = ?")
      .get(viewerId, creatorId);
  },

  upsertAccount(viewerId, creatorId) {
    getDb()
      .prepare(
        `INSERT INTO loyalty_accounts (viewer_id, creator_id) VALUES (?, ?)
         ON CONFLICT(viewer_id, creator_id) DO NOTHING`,
      )
      .run(viewerId, creatorId);
    return this.getAccount(viewerId, creatorId);
  },

  addPoints(viewerId, creatorId, amount) {
    getDb()
      .prepare(
        `INSERT INTO loyalty_accounts (viewer_id, creator_id, points)
         VALUES (?, ?, ?)
         ON CONFLICT(viewer_id, creator_id) DO UPDATE SET
           points = points + excluded.points,
           updated_at = datetime('now')`,
      )
      .run(viewerId, creatorId, amount);
    return this.getAccount(viewerId, creatorId);
  },

  spendPoints(viewerId, creatorId, amount) {
    const account = this.getAccount(viewerId, creatorId);
    if (!account || account.points < amount) return null;
    getDb()
      .prepare("UPDATE loyalty_accounts SET points = points - ?, updated_at = datetime('now') WHERE viewer_id = ? AND creator_id = ?")
      .run(amount, viewerId, creatorId);
    return this.getAccount(viewerId, creatorId);
  },

  leaderboard(creatorId, { limit = 10 } = {}) {
    return getDb()
      .prepare(
        `SELECT la.*, v.username, v.display_name, v.avatar_url
         FROM loyalty_accounts la
         JOIN viewers v ON v.id = la.viewer_id
         WHERE la.creator_id = ?
         ORDER BY la.points DESC LIMIT ?`,
      )
      .all(creatorId, limit);
  },

  getRules(creatorId) {
    return getDb().prepare("SELECT * FROM loyalty_rules WHERE creator_id = ? AND enabled = 1").all(creatorId);
  },

  upsertRule({ creatorId, eventType, points, cooldownMs }) {
    getDb()
      .prepare(
        `INSERT INTO loyalty_rules (creator_id, event_type, points, cooldown_ms)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(creator_id, event_type) DO UPDATE SET
           points = excluded.points,
           cooldown_ms = excluded.cooldown_ms`,
      )
      .run(creatorId, eventType, points, cooldownMs ?? 0);
  },

  getRewards(creatorId) {
    return getDb().prepare("SELECT * FROM loyalty_rewards WHERE creator_id = ? AND enabled = 1").all(creatorId);
  },

  createReward({ creatorId, name, cost, description, action }) {
    const result = getDb()
      .prepare("INSERT INTO loyalty_rewards (creator_id, name, cost, description, action) VALUES (?, ?, ?, ?, ?)")
      .run(creatorId, name, cost, description ?? null, JSON.stringify(action ?? {}));
    return getDb().prepare("SELECT * FROM loyalty_rewards WHERE id = ?").get(result.lastInsertRowid);
  },
};
