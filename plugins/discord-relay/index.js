import { getDb } from "../../src/db/database.js";
import { EMBED_BUILDERS, streamStartEmbed, streamEndEmbed } from "../../src/discord/embeds.js";
import { sanitizeDiscordText } from "../../src/util/sanitize.js";
import { createLogger } from "../../src/util/logger.js";

const log = createLogger("plugin:discord-relay");
const DISCORD_LIMIT = 2000;
const HIGH_FREQ_EVENTS = new Set(["tiktok:chat", "tiktok:like", "tiktok:member"]);

export default function discordRelayPlugin({ bus, discordBot, config }) {
  const batchWindowMs = config.tiktok.batchWindowMs;
  const batches = new Map();

  function getTargets(source, eventType) {
    return getDb()
      .prepare(
        `SELECT rt.*, c.username FROM relay_targets rt
         JOIN creators c ON c.id = rt.creator_id
         WHERE c.username = ?`,
      )
      .all(source)
      .filter((t) => {
        const types = JSON.parse(t.event_types || "[]");
        return types.includes(eventType) || types.includes("*");
      });
  }

  async function sendToChannel(channelId, content) {
    if (!discordBot?.client?.isReady()) return;
    const channel = await discordBot.client.channels.fetch(channelId).catch(() => null);
    if (!channel?.isTextBased()) return;

    if (typeof content === "string") {
      const chunks = splitMessage(content);
      for (const chunk of chunks) {
        await channel.send({ content: chunk, allowedMentions: { parse: [] } }).catch((err) => {
          log.error(`Send failed to ${channelId}`, err?.message);
        });
      }
    } else {
      await channel.send({ ...content, allowedMentions: { parse: [] } }).catch((err) => {
        log.error(`Send failed to ${channelId}`, err?.message);
      });
    }
  }

  function splitMessage(text) {
    if (text.length <= DISCORD_LIMIT) return [text];
    const chunks = [];
    let remaining = text;
    while (remaining.length > DISCORD_LIMIT) {
      const idx = remaining.lastIndexOf("\n", DISCORD_LIMIT);
      const cut = idx > 0 ? idx : DISCORD_LIMIT;
      chunks.push(remaining.slice(0, cut));
      remaining = remaining.slice(cut).trimStart();
    }
    if (remaining) chunks.push(remaining);
    return chunks;
  }

  function flushBatch(key) {
    const batch = batches.get(key);
    if (!batch || batch.lines.length === 0) return;
    batches.delete(key);

    const link = `\n[Join LIVE](https://www.tiktok.com/@${encodeURIComponent(batch.source)}/live)`;
    const text = batch.lines.join("\n") + link;
    sendToChannel(batch.channelId, text);
  }

  const unsubEvent = bus.onWildcard("tiktok:", (envelope) => {
    if (!discordBot?.client?.isReady()) return;

    const targets = getTargets(envelope.source, envelope.type);
    if (targets.length === 0) return;

    const embedBuilder = EMBED_BUILDERS[envelope.type];

    for (const target of targets) {
      if (HIGH_FREQ_EVENTS.has(envelope.type) && envelope.type === "tiktok:chat") {
        const key = `${target.channel_id}:${envelope.source}`;
        let batch = batches.get(key);
        if (!batch) {
          batch = { channelId: target.channel_id, source: envelope.source, lines: [], timer: null };
          batches.set(key, batch);
        }
        batch.lines.push(`**${sanitizeDiscordText(envelope.data.displayName)}:** ${sanitizeDiscordText(envelope.data.comment)}`);
        if (!batch.timer) {
          batch.timer = setTimeout(() => flushBatch(key), batchWindowMs);
        }
      } else if (HIGH_FREQ_EVENTS.has(envelope.type)) {
        // likes/member joins are too frequent for individual messages — skip
      } else if (embedBuilder) {
        const embed = embedBuilder(envelope.data, envelope.source);
        sendToChannel(target.channel_id, { embeds: [embed] });
      }
    }
  });

  const handleStart = (envelope) => {
    if (!discordBot?.client?.isReady()) return;
    const allTargets = getDb()
      .prepare(
        `SELECT rt.channel_id FROM relay_targets rt
         JOIN creators c ON c.id = rt.creator_id
         WHERE c.username = ?`,
      )
      .all(envelope.data.username);

    for (const target of allTargets) {
      const embed = streamStartEmbed(envelope.data);
      sendToChannel(target.channel_id, { embeds: [embed] });
    }
  };
  bus.on("system:session_start", handleStart);

  const handleEnd = (envelope) => {
    if (!discordBot?.client?.isReady()) return;
    const allTargets = getDb()
      .prepare(
        `SELECT rt.channel_id FROM relay_targets rt
         JOIN creators c ON c.id = rt.creator_id
         WHERE c.username = ?`,
      )
      .all(envelope.data.username);

    for (const target of allTargets) {
      const embed = streamEndEmbed(envelope.data);
      sendToChannel(target.channel_id, { embeds: [embed] });
    }
  };
  bus.on("system:session_end", handleEnd);

  return {
    disable() {
      unsubEvent();
      bus.off("system:session_start", handleStart);
      bus.off("system:session_end", handleEnd);
      for (const [key] of batches) {
        flushBatch(key);
      }
    },
  };
}
