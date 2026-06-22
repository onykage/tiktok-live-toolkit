import Database from "better-sqlite3";
import { readFileSync, readdirSync } from "node:fs";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createLogger } from "../util/logger.js";

const log = createLogger("db");

let db;

export function getDb() {
  if (!db) throw new Error("Database not initialized. Call initDatabase() first.");
  return db;
}

export function initDatabase(dbPath) {
  const resolved = resolve(dbPath);
  mkdirSync(dirname(resolved), { recursive: true });

  db = new Database(resolved);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  runMigrations(db);
  log.info(`Database ready at ${resolved}`);
  return db;
}

function runMigrations(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_version (version INTEGER PRIMARY KEY)`);
  const row = db.prepare("SELECT MAX(version) AS v FROM schema_version").get();
  const current = row?.v ?? 0;

  const migrationsDir = resolve(import.meta.dirname, "../../migrations");
  let files;
  try {
    files = readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();
  } catch {
    files = [];
  }

  for (const file of files) {
    const version = Number.parseInt(file.split("-")[0], 10);
    if (Number.isNaN(version) || version <= current) continue;

    log.info(`Running migration ${file}`);
    const sql = readFileSync(join(migrationsDir, file), "utf8");
    db.exec(sql);
    db.prepare("INSERT OR REPLACE INTO schema_version (version) VALUES (?)").run(version);
  }
}

export function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}
