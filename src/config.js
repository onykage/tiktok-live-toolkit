import "dotenv/config";

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing required environment variable: ${name}`);
    process.exit(1);
  }
  return value;
}

function intEnv(name, fallback, min) {
  const value = Number.parseInt(process.env[name] ?? `${fallback}`, 10);
  return Number.isFinite(value) && value >= min ? value : fallback;
}

const discordToken = process.env.DISCORD_TOKEN ?? "";
const discordClientId = process.env.DISCORD_CLIENT_ID ?? "";

export const config = {
  port: intEnv("PORT", 3000, 1),
  host: process.env.HOST ?? "0.0.0.0",

  dbPath: process.env.DB_PATH ?? "./data/tiktok-toolkit.db",

  discord: {
    token: discordToken,
    clientId: discordClientId,
    enabled: Boolean(discordToken && discordClientId),
  },

  tiktok: {
    signApiKey: process.env.TIKTOK_SIGN_API_KEY ?? "",
    batchWindowMs: intEnv("BATCH_WINDOW_MS", 750, 100),
    offlinePollMs: intEnv("OFFLINE_POLL_MS", 60_000, 30_000),
    enableExtendedGiftInfo: process.env.EXTENDED_GIFT_INFO === "true",
  },

  overlay: {
    publicUrl: process.env.PUBLIC_URL ?? "http://localhost:3000",
  },

  logLevel: process.env.LOG_LEVEL ?? "info",

  pluginsDir: process.env.PLUGINS_DIR ?? "./plugins",
  externalPluginsDir: process.env.EXTERNAL_PLUGINS_DIR ?? "",

  v1DataPath: process.env.V1_DATA_PATH ?? "",

  apiKeyHash: process.env.API_KEY ?? "",
};
