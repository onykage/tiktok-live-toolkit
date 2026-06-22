PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS creators (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  username    TEXT NOT NULL UNIQUE COLLATE NOCASE,
  display_name TEXT,
  avatar_url  TEXT,
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS relay_targets (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  creator_id  INTEGER NOT NULL REFERENCES creators(id) ON DELETE CASCADE,
  guild_id    TEXT NOT NULL,
  channel_id  TEXT NOT NULL,
  event_types TEXT NOT NULL DEFAULT '["tiktok:chat","tiktok:gift","tiktok:follow","tiktok:share","tiktok:subscribe"]',
  created_by  TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(creator_id, guild_id, channel_id)
);

CREATE TABLE IF NOT EXISTS triggers (
  id               TEXT PRIMARY KEY,
  creator_username TEXT NOT NULL DEFAULT '*',
  name             TEXT NOT NULL,
  enabled          INTEGER NOT NULL DEFAULT 1,
  event_type       TEXT NOT NULL,
  conditions       TEXT NOT NULL DEFAULT '[]',
  actions          TEXT NOT NULL DEFAULT '[]',
  cooldown_global  INTEGER DEFAULT 0,
  cooldown_per_user INTEGER DEFAULT 0,
  role_filter      TEXT,
  priority         INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_triggers_event ON triggers(event_type, enabled);

CREATE TABLE IF NOT EXISTS sessions (
  id             TEXT PRIMARY KEY,
  creator_id     INTEGER NOT NULL REFERENCES creators(id),
  room_id        TEXT,
  started_at     TEXT NOT NULL DEFAULT (datetime('now')),
  ended_at       TEXT,
  peak_viewers   INTEGER DEFAULT 0,
  total_likes    INTEGER DEFAULT 0,
  total_gifts    INTEGER DEFAULT 0,
  total_diamonds INTEGER DEFAULT 0,
  total_shares   INTEGER DEFAULT 0,
  total_follows  INTEGER DEFAULT 0,
  total_messages INTEGER DEFAULT 0,
  unique_chatters INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_sessions_creator ON sessions(creator_id, started_at);

CREATE TABLE IF NOT EXISTS session_snapshots (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id  TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  captured_at TEXT NOT NULL DEFAULT (datetime('now')),
  viewer_count INTEGER DEFAULT 0,
  likes_delta  INTEGER DEFAULT 0,
  gifts_delta  INTEGER DEFAULT 0,
  diamonds_delta INTEGER DEFAULT 0,
  messages_delta INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_snapshots_session ON session_snapshots(session_id, captured_at);

CREATE TABLE IF NOT EXISTS viewers (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  tiktok_user_id TEXT NOT NULL UNIQUE,
  username      TEXT,
  display_name  TEXT,
  avatar_url    TEXT,
  first_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_seen_at  TEXT NOT NULL DEFAULT (datetime('now')),
  total_diamonds_sent INTEGER DEFAULT 0,
  total_messages INTEGER DEFAULT 0,
  total_likes   INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_viewers_username ON viewers(username);

CREATE TABLE IF NOT EXISTS loyalty_accounts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  viewer_id   INTEGER NOT NULL REFERENCES viewers(id),
  creator_id  INTEGER NOT NULL REFERENCES creators(id),
  points      INTEGER NOT NULL DEFAULT 0,
  watch_time_minutes INTEGER DEFAULT 0,
  level       INTEGER DEFAULT 1,
  updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(viewer_id, creator_id)
);
CREATE INDEX IF NOT EXISTS idx_loyalty_creator ON loyalty_accounts(creator_id, points DESC);

CREATE TABLE IF NOT EXISTS loyalty_rules (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  creator_id  INTEGER NOT NULL REFERENCES creators(id),
  event_type  TEXT NOT NULL,
  points      INTEGER NOT NULL DEFAULT 1,
  cooldown_ms INTEGER DEFAULT 0,
  enabled     INTEGER NOT NULL DEFAULT 1,
  UNIQUE(creator_id, event_type)
);

CREATE TABLE IF NOT EXISTS loyalty_rewards (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  creator_id  INTEGER NOT NULL REFERENCES creators(id),
  name        TEXT NOT NULL,
  cost        INTEGER NOT NULL,
  description TEXT,
  action      TEXT NOT NULL DEFAULT '{}',
  enabled     INTEGER NOT NULL DEFAULT 1,
  max_per_stream INTEGER,
  cooldown_ms INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS chatbot_rules (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  creator_id      INTEGER NOT NULL REFERENCES creators(id),
  name            TEXT NOT NULL,
  match_type      TEXT NOT NULL DEFAULT 'contains',
  match_value     TEXT NOT NULL,
  response        TEXT NOT NULL,
  enabled         INTEGER NOT NULL DEFAULT 1,
  cooldown_ms     INTEGER DEFAULT 5000,
  user_cooldown_ms INTEGER DEFAULT 15000,
  mod_only        INTEGER DEFAULT 0,
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_chatbot_creator ON chatbot_rules(creator_id, enabled);

CREATE TABLE IF NOT EXISTS welcome_messages (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  creator_id  INTEGER NOT NULL REFERENCES creators(id),
  message     TEXT NOT NULL,
  first_time_only INTEGER DEFAULT 0,
  enabled     INTEGER NOT NULL DEFAULT 1,
  cooldown_ms INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS overlays (
  id          TEXT PRIMARY KEY,
  creator_id  INTEGER NOT NULL REFERENCES creators(id),
  type        TEXT NOT NULL,
  name        TEXT NOT NULL,
  token       TEXT NOT NULL UNIQUE,
  config      TEXT NOT NULL DEFAULT '{}',
  enabled     INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS gift_catalog (
  gift_id     INTEGER PRIMARY KEY,
  name        TEXT NOT NULL,
  diamond_count INTEGER NOT NULL DEFAULT 0,
  image_url   TEXT,
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS plugin_config (
  plugin_name TEXT NOT NULL,
  key         TEXT NOT NULL,
  value       TEXT,
  PRIMARY KEY (plugin_name, key)
);

CREATE TABLE IF NOT EXISTS api_keys (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  key_hash    TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  permissions TEXT NOT NULL DEFAULT '["*"]',
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  last_used_at TEXT
);

CREATE TABLE IF NOT EXISTS schema_version (
  version INTEGER PRIMARY KEY
);
INSERT OR IGNORE INTO schema_version (version) VALUES (1);
