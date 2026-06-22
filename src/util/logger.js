const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };

let currentLevel = LEVELS.info;

export function setLogLevel(level) {
  currentLevel = LEVELS[level] ?? LEVELS.info;
}

function fmt(level, scope, msg, data) {
  const ts = new Date().toISOString();
  const prefix = scope ? `[${scope}]` : "";
  const extra = data !== undefined ? ` ${JSON.stringify(data)}` : "";
  return `${ts} ${level.toUpperCase().padEnd(5)} ${prefix} ${msg}${extra}`;
}

export function createLogger(scope) {
  return {
    debug(msg, data) {
      if (currentLevel <= LEVELS.debug) console.debug(fmt("debug", scope, msg, data));
    },
    info(msg, data) {
      if (currentLevel <= LEVELS.info) console.log(fmt("info", scope, msg, data));
    },
    warn(msg, data) {
      if (currentLevel <= LEVELS.warn) console.warn(fmt("warn", scope, msg, data));
    },
    error(msg, data) {
      if (currentLevel <= LEVELS.error) console.error(fmt("error", scope, msg, data));
    },
  };
}
