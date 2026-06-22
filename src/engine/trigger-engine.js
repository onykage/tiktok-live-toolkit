import { createLogger } from "../util/logger.js";
import { triggersRepo } from "../db/repositories/triggers.js";
import { evaluateConditions } from "./condition-evaluator.js";
import { CooldownManager } from "./cooldown-manager.js";

const log = createLogger("triggers");

export class TriggerEngine {
  constructor({ bus, actionRunner }) {
    this.bus = bus;
    this.actionRunner = actionRunner;
    this.cooldowns = new CooldownManager();
    this.triggersByEvent = new Map();
    this.unsub = null;
  }

  start() {
    this.reload();
    this.unsub = this.bus.onWildcard("tiktok:", (envelope) => {
      this.evaluate(envelope);
    });
    log.info("Trigger engine started");
  }

  stop() {
    if (this.unsub) {
      this.unsub();
      this.unsub = null;
    }
  }

  reload() {
    const all = triggersRepo.findAll({ enabled: true });
    this.triggersByEvent.clear();
    for (const trigger of all) {
      const eventType = trigger.event_type ?? trigger.eventType;
      if (!this.triggersByEvent.has(eventType)) {
        this.triggersByEvent.set(eventType, []);
      }
      this.triggersByEvent.get(eventType).push(trigger);
    }
    log.info(`Loaded ${all.length} trigger(s)`);
  }

  evaluate(envelope) {
    const triggers = this.triggersByEvent.get(envelope.type);
    if (!triggers || triggers.length === 0) return;

    for (const trigger of triggers) {
      const creatorUser = trigger.creator_username ?? trigger.creatorUsername;
      if (creatorUser !== "*" && creatorUser !== envelope.source) continue;

      if (!evaluateConditions(trigger.conditions, envelope.data)) continue;

      const userId = envelope.data?.userId;
      if (!this.cooldowns.check(trigger.id, userId, trigger)) continue;

      this.cooldowns.record(trigger.id, userId);

      const actions = trigger.actions ?? [];
      for (const action of actions) {
        try {
          this.actionRunner.execute(action, envelope);
        } catch (err) {
          log.error(`Action ${action.type} failed for trigger ${trigger.name}`, err?.message);
        }
      }
    }
  }
}
