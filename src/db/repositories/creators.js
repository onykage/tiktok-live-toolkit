import { getDb } from "../database.js";

export const creatorsRepo = {
  findAll() {
    return getDb().prepare("SELECT * FROM creators ORDER BY username").all();
  },

  findActive() {
    return getDb().prepare("SELECT * FROM creators WHERE is_active = 1 ORDER BY username").all();
  },

  findById(id) {
    return getDb().prepare("SELECT * FROM creators WHERE id = ?").get(id);
  },

  findByUsername(username) {
    return getDb().prepare("SELECT * FROM creators WHERE username = ?").get(username.toLowerCase());
  },

  create({ username, displayName, avatarUrl }) {
    const result = getDb()
      .prepare("INSERT INTO creators (username, display_name, avatar_url) VALUES (?, ?, ?)")
      .run(username.toLowerCase(), displayName ?? null, avatarUrl ?? null);
    return this.findById(result.lastInsertRowid);
  },

  upsert({ username, displayName, avatarUrl }) {
    const existing = this.findByUsername(username);
    if (existing) {
      if (displayName || avatarUrl) {
        getDb()
          .prepare(
            "UPDATE creators SET display_name = COALESCE(?, display_name), avatar_url = COALESCE(?, avatar_url), updated_at = datetime('now') WHERE id = ?",
          )
          .run(displayName ?? null, avatarUrl ?? null, existing.id);
      }
      return this.findById(existing.id);
    }
    return this.create({ username, displayName, avatarUrl });
  },

  update(id, fields) {
    const sets = [];
    const values = [];
    for (const [key, value] of Object.entries(fields)) {
      const col = key === "displayName" ? "display_name" : key === "avatarUrl" ? "avatar_url" : key === "isActive" ? "is_active" : key;
      sets.push(`${col} = ?`);
      values.push(value);
    }
    if (sets.length === 0) return this.findById(id);
    sets.push("updated_at = datetime('now')");
    values.push(id);
    getDb().prepare(`UPDATE creators SET ${sets.join(", ")} WHERE id = ?`).run(...values);
    return this.findById(id);
  },

  remove(id) {
    return getDb().prepare("DELETE FROM creators WHERE id = ?").run(id).changes > 0;
  },
};
