import { getDb } from "../database.js";

export const chatbotRepo = {
  getRules(creatorId) {
    return getDb()
      .prepare("SELECT * FROM chatbot_rules WHERE creator_id = ? AND enabled = 1 ORDER BY id")
      .all(creatorId);
  },

  getAllRules(creatorId) {
    return getDb()
      .prepare("SELECT * FROM chatbot_rules WHERE creator_id = ? ORDER BY id")
      .all(creatorId);
  },

  findRuleById(id) {
    return getDb().prepare("SELECT * FROM chatbot_rules WHERE id = ?").get(id);
  },

  createRule({ creatorId, name, matchType, matchValue, response, cooldownMs, userCooldownMs, modOnly }) {
    const result = getDb()
      .prepare(
        `INSERT INTO chatbot_rules (creator_id, name, match_type, match_value, response, cooldown_ms, user_cooldown_ms, mod_only)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(creatorId, name, matchType ?? "contains", matchValue, response, cooldownMs ?? 5000, userCooldownMs ?? 15000, modOnly ? 1 : 0);
    return this.findRuleById(result.lastInsertRowid);
  },

  updateRule(id, fields) {
    const mapping = {
      matchType: "match_type",
      matchValue: "match_value",
      cooldownMs: "cooldown_ms",
      userCooldownMs: "user_cooldown_ms",
      modOnly: "mod_only",
    };
    const sets = [];
    const values = [];
    for (const [key, value] of Object.entries(fields)) {
      const col = mapping[key] ?? key;
      sets.push(`${col} = ?`);
      values.push(typeof value === "boolean" ? (value ? 1 : 0) : value);
    }
    if (sets.length === 0) return this.findRuleById(id);
    values.push(id);
    getDb().prepare(`UPDATE chatbot_rules SET ${sets.join(", ")} WHERE id = ?`).run(...values);
    return this.findRuleById(id);
  },

  removeRule(id) {
    return getDb().prepare("DELETE FROM chatbot_rules WHERE id = ?").run(id).changes > 0;
  },

  getWelcomeMessages(creatorId) {
    return getDb()
      .prepare("SELECT * FROM welcome_messages WHERE creator_id = ? AND enabled = 1")
      .all(creatorId);
  },

  createWelcomeMessage({ creatorId, message, firstTimeOnly, cooldownMs }) {
    const result = getDb()
      .prepare("INSERT INTO welcome_messages (creator_id, message, first_time_only, cooldown_ms) VALUES (?, ?, ?, ?)")
      .run(creatorId, message, firstTimeOnly ? 1 : 0, cooldownMs ?? 0);
    return getDb().prepare("SELECT * FROM welcome_messages WHERE id = ?").get(result.lastInsertRowid);
  },

  updateWelcomeMessage(id, fields) {
    const sets = [];
    const values = [];
    for (const [key, value] of Object.entries(fields)) {
      const col = key === "firstTimeOnly" ? "first_time_only" : key === "cooldownMs" ? "cooldown_ms" : key;
      sets.push(`${col} = ?`);
      values.push(typeof value === "boolean" ? (value ? 1 : 0) : value);
    }
    if (sets.length === 0) return;
    values.push(id);
    getDb().prepare(`UPDATE welcome_messages SET ${sets.join(", ")} WHERE id = ?`).run(...values);
  },

  removeWelcomeMessage(id) {
    return getDb().prepare("DELETE FROM welcome_messages WHERE id = ?").run(id).changes > 0;
  },
};
