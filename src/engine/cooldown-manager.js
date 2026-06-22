export class CooldownManager {
  constructor() {
    this.globalCooldowns = new Map();
    this.userCooldowns = new Map();
  }

  check(triggerId, userId, trigger) {
    const now = Date.now();

    if (trigger.cooldown_global ?? trigger.cooldownGlobal) {
      const globalMs = trigger.cooldown_global ?? trigger.cooldownGlobal;
      const lastGlobal = this.globalCooldowns.get(triggerId);
      if (lastGlobal && now - lastGlobal < globalMs) return false;
    }

    if ((trigger.cooldown_per_user ?? trigger.cooldownPerUser) && userId) {
      const userMs = trigger.cooldown_per_user ?? trigger.cooldownPerUser;
      const key = `${triggerId}:${userId}`;
      const lastUser = this.userCooldowns.get(key);
      if (lastUser && now - lastUser < userMs) return false;
    }

    return true;
  }

  record(triggerId, userId) {
    const now = Date.now();
    this.globalCooldowns.set(triggerId, now);
    if (userId) {
      this.userCooldowns.set(`${triggerId}:${userId}`, now);
    }
    this.cleanup();
  }

  cleanup() {
    const now = Date.now();
    const maxAge = 300_000;
    for (const [key, time] of this.globalCooldowns) {
      if (now - time > maxAge) this.globalCooldowns.delete(key);
    }
    for (const [key, time] of this.userCooldowns) {
      if (now - time > maxAge) this.userCooldowns.delete(key);
    }
  }
}
