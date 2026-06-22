import { getDb } from "../database.js";

export const triggersRepo = {
  findAll({ creatorUsername, eventType, enabled } = {}) {
    let sql = "SELECT * FROM triggers WHERE 1=1";
    const params = [];
    if (creatorUsername) {
      sql += " AND (creator_username = ? OR creator_username = '*')";
      params.push(creatorUsername);
    }
    if (eventType) {
      sql += " AND event_type = ?";
      params.push(eventType);
    }
    if (enabled !== undefined) {
      sql += " AND enabled = ?";
      params.push(enabled ? 1 : 0);
    }
    sql += " ORDER BY priority DESC, created_at ASC";
    return getDb().prepare(sql).all(...params).map(deserialize);
  },

  findById(id) {
    const row = getDb().prepare("SELECT * FROM triggers WHERE id = ?").get(id);
    return row ? deserialize(row) : null;
  },

  create(trigger) {
    getDb()
      .prepare(
        `INSERT INTO triggers (id, creator_username, name, enabled, event_type, conditions, actions, cooldown_global, cooldown_per_user, role_filter, priority)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        trigger.id,
        trigger.creatorUsername ?? "*",
        trigger.name,
        trigger.enabled !== false ? 1 : 0,
        trigger.eventType,
        JSON.stringify(trigger.conditions ?? []),
        JSON.stringify(trigger.actions ?? []),
        trigger.cooldownGlobal ?? 0,
        trigger.cooldownPerUser ?? 0,
        trigger.roleFilter ? JSON.stringify(trigger.roleFilter) : null,
        trigger.priority ?? 0,
      );
    return this.findById(trigger.id);
  },

  update(id, fields) {
    const mapping = {
      creatorUsername: "creator_username",
      eventType: "event_type",
      cooldownGlobal: "cooldown_global",
      cooldownPerUser: "cooldown_per_user",
      roleFilter: "role_filter",
    };
    const sets = [];
    const values = [];
    for (const [key, value] of Object.entries(fields)) {
      const col = mapping[key] ?? key;
      if (["conditions", "actions", "roleFilter"].includes(key)) {
        sets.push(`${col} = ?`);
        values.push(value ? JSON.stringify(value) : null);
      } else {
        sets.push(`${col} = ?`);
        values.push(value);
      }
    }
    if (sets.length === 0) return this.findById(id);
    sets.push("updated_at = datetime('now')");
    values.push(id);
    getDb().prepare(`UPDATE triggers SET ${sets.join(", ")} WHERE id = ?`).run(...values);
    return this.findById(id);
  },

  remove(id) {
    return getDb().prepare("DELETE FROM triggers WHERE id = ?").run(id).changes > 0;
  },
};

function deserialize(row) {
  return {
    ...row,
    conditions: JSON.parse(row.conditions || "[]"),
    actions: JSON.parse(row.actions || "[]"),
    roleFilter: row.role_filter ? JSON.parse(row.role_filter) : null,
    enabled: Boolean(row.enabled),
  };
}
