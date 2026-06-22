import { EmbedBuilder, SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { creatorsRepo } from "../../db/repositories/creators.js";
import { viewersRepo } from "../../db/repositories/viewers.js";
import { loyaltyRepo } from "../../db/repositories/loyalty.js";
import { formatUsd, diamondsToUsd } from "../../util/gift-calculator.js";
import { sanitizeDiscordText } from "../../util/sanitize.js";

export const leaderboardCommand = new SlashCommandBuilder()
  .setName("leaderboard")
  .setDescription("View top gifters and point leaders")
  .addStringOption((opt) => opt.setName("creator").setDescription("TikTok username").setRequired(false))
  .addStringOption((opt) =>
    opt
      .setName("type")
      .setDescription("Leaderboard type")
      .addChoices(
        { name: "Gifts", value: "gifts" },
        { name: "Points", value: "points" },
      ),
  );

export async function handleLeaderboardCommand(interaction) {
  const creatorOpt = interaction.options.getString("creator");
  const type = interaction.options.getString("type") ?? "gifts";

  if (type === "gifts") {
    const topGifters = viewersRepo.topGifters({ limit: 10 });
    if (topGifters.length === 0) {
      await interaction.reply({ content: "No gift data yet.", ephemeral: true });
      return;
    }

    const lines = topGifters.map((v, i) => {
      const medal = i < 3 ? ["1st", "2nd", "3rd"][i] : `${i + 1}th`;
      const name = sanitizeDiscordText(v.display_name || v.username || "Unknown");
      const usd = formatUsd(diamondsToUsd(v.total_diamonds_sent));
      return `**${medal}** — ${name}: ${v.total_diamonds_sent} diamonds (${usd})`;
    });

    const embed = new EmbedBuilder()
      .setColor(0xffd700)
      .setTitle("Top Gifters (All Time)")
      .setDescription(lines.join("\n"))
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
    return;
  }

  if (type === "points") {
    if (!creatorOpt) {
      await interaction.reply({ content: "Specify a creator for points leaderboard: `/leaderboard creator:@username type:Points`", ephemeral: true });
      return;
    }

    const username = creatorOpt.toLowerCase().replace(/^@/, "");
    const creator = creatorsRepo.findByUsername(username);
    if (!creator) {
      await interaction.reply({ content: `Creator **@${username}** not found.`, ephemeral: true });
      return;
    }

    const leaders = loyaltyRepo.leaderboard(creator.id, { limit: 10 });
    if (leaders.length === 0) {
      await interaction.reply({ content: "No points data yet.", ephemeral: true });
      return;
    }

    const lines = leaders.map((l, i) => {
      const medal = i < 3 ? ["1st", "2nd", "3rd"][i] : `${i + 1}th`;
      const name = sanitizeDiscordText(l.display_name || l.username || "Unknown");
      return `**${medal}** — ${name}: ${l.points} points (Level ${l.level})`;
    });

    const embed = new EmbedBuilder()
      .setColor(0x9b59b6)
      .setTitle(`Points Leaderboard — @${creator.username}`)
      .setDescription(lines.join("\n"))
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
}
