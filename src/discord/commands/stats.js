import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { sessionsRepo } from "../../db/repositories/sessions.js";
import { creatorsRepo } from "../../db/repositories/creators.js";
import { formatUsd, diamondsToUsd } from "../../util/gift-calculator.js";

export const statsCommand = new SlashCommandBuilder()
  .setName("stats")
  .setDescription("View stream statistics")
  .addStringOption((opt) =>
    opt.setName("creator").setDescription("TikTok username").setRequired(false),
  );

export async function handleStatsCommand(interaction) {
  const creatorOpt = interaction.options.getString("creator");

  if (!creatorOpt) {
    const creators = creatorsRepo.findActive();
    if (creators.length === 0) {
      await interaction.reply({ content: "No creators are being monitored.", ephemeral: true });
      return;
    }

    const embeds = [];
    for (const creator of creators.slice(0, 5)) {
      const summary = sessionsRepo.getSummary(creator.id);
      embeds.push(
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setTitle(`@${creator.username}`)
          .addFields(
            { name: "Sessions", value: String(summary.total_sessions), inline: true },
            { name: "Total Gifts", value: String(summary.total_gifts), inline: true },
            { name: "Diamonds", value: `${summary.total_diamonds} (${formatUsd(diamondsToUsd(summary.total_diamonds))})`, inline: true },
            { name: "Messages", value: String(summary.total_messages), inline: true },
            { name: "Follows", value: String(summary.total_follows), inline: true },
            { name: "Peak Viewers", value: String(summary.all_time_peak), inline: true },
          ),
      );
    }

    await interaction.reply({ embeds, ephemeral: true });
    return;
  }

  const username = creatorOpt.toLowerCase().replace(/^@/, "");
  const creator = creatorsRepo.findByUsername(username);
  if (!creator) {
    await interaction.reply({ content: `Creator **@${username}** not found.`, ephemeral: true });
    return;
  }

  const summary = sessionsRepo.getSummary(creator.id);
  const recent = sessionsRepo.findByCreator(creator.id, { limit: 5 });

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(`Stats for @${creator.username}`)
    .addFields(
      { name: "Total Sessions", value: String(summary.total_sessions), inline: true },
      { name: "Total Gifts", value: String(summary.total_gifts), inline: true },
      { name: "Total Diamonds", value: `${summary.total_diamonds} (${formatUsd(diamondsToUsd(summary.total_diamonds))})`, inline: true },
      { name: "Total Messages", value: String(summary.total_messages), inline: true },
      { name: "Total Follows", value: String(summary.total_follows), inline: true },
      { name: "All-Time Peak", value: String(summary.all_time_peak), inline: true },
    );

  if (recent.length > 0) {
    const recentText = recent
      .map((s) => {
        const date = s.started_at?.split("T")[0] ?? "Unknown";
        return `${date}: ${s.total_gifts} gifts, ${s.peak_viewers} peak viewers`;
      })
      .join("\n");
    embed.addFields({ name: "Recent Sessions", value: recentText });
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
