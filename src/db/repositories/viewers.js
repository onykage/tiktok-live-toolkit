import { getDb } from "../database.js";

export const viewersRepo = {
  upsert({ tiktokUserId, username, displayName, avatarUrl }) {
    getDb()
      .prepare(
        `INSERT INTO viewers (tiktok_user_id, username, display_name, avatar_url)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(tiktok_user_id) DO UPDATE SET
           username = COALESCE(excluded.username, viewers.username),
           display_name = COALESCE(excluded.display_name, viewers.display_name),
           avatar_url = COALESCE(excluded.avatar_url, viewers.avatar_url),
           last_seen_at = datetime('now')`,
      )
      .run(tiktokUserId, username ?? null, displayName ?? null, avatarUrl ?? null);
    return this.findByTiktokId(tiktokUserId);
  },

  findByTiktokId(tiktokUserId) {
    return getDb().prepare("SELECT * FROM viewers WHERE tiktok_user_id = ?").get(tiktokUserId);
  },

  findById(id) {
    return getDb().prepare("SELECT * FROM viewers WHERE id = ?").get(id);
  },

  incrementStat(tiktokUserId, field, amount = 1) {
    const allowed = ["total_diamonds_sent", "total_messages", "total_likes"];
    if (!allowed.includes(field)) return;
    getDb()
      .prepare(`UPDATE viewers SET ${field} = ${field} + ?, last_seen_at = datetime('now') WHERE tiktok_user_id = ?`)
      .run(amount, tiktokUserId);
  },

  topGifters({ limit = 10 } = {}) {
    return getDb()
      .prepare("SELECT * FROM viewers ORDER BY total_diamonds_sent DESC LIMIT ?")
      .all(limit);
  },
};
