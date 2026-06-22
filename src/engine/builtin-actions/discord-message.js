export function discordMessageAction(discordBot) {
  return async (config, envelope) => {
    if (!discordBot?.client?.isReady()) return;

    const channel = await discordBot.client.channels.fetch(config.channelId).catch(() => null);
    if (!channel?.isTextBased()) return;

    await channel.send({
      content: config.message ?? config.content ?? `Event: ${envelope.type}`,
      allowedMentions: { parse: [] },
    });
  };
}
