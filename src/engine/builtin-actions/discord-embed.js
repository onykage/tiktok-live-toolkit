import { EmbedBuilder } from "discord.js";
import { sanitizeDiscordText } from "../../util/sanitize.js";

export function discordEmbedAction(discordBot) {
  return async (config, envelope) => {
    if (!discordBot?.client?.isReady()) return;

    const channel = await discordBot.client.channels.fetch(config.channelId).catch(() => null);
    if (!channel?.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setColor(Number(config.color) || 0x5865f2)
      .setDescription(sanitizeDiscordText(config.description ?? config.message ?? ""))
      .setTimestamp();

    if (config.title) embed.setTitle(config.title);
    if (config.thumbnailUrl) embed.setThumbnail(config.thumbnailUrl);
    if (config.authorName) {
      embed.setAuthor({
        name: sanitizeDiscordText(config.authorName),
        iconURL: config.authorIcon || undefined,
      });
    }

    await channel.send({
      embeds: [embed],
      allowedMentions: { parse: [] },
    });
  };
}
