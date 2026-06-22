import {
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
} from "discord.js";
import { normalizeUsername } from "../../util/sanitize.js";
import { creatorsRepo } from "../../db/repositories/creators.js";
import { getDb } from "../../db/database.js";
import { streamStartEmbed } from "../embeds.js";

export const tiktokCommand = new SlashCommandBuilder()
  .setName("tiktok")
  .setDescription("TikTok LIVE tools and relay configuration")
  .addSubcommand((sub) =>
    sub
      .setName("add")
      .setDescription("Relay a creator's LIVE events into a channel")
      .addStringOption((opt) =>
        opt.setName("creator").setDescription("TikTok username, @username, or LIVE URL").setRequired(true),
      )
      .addChannelOption((opt) =>
        opt.setName("channel").setDescription("Discord destination channel").addChannelTypes(ChannelType.GuildText).setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName("remove")
      .setDescription("Remove a LIVE relay")
      .addStringOption((opt) => opt.setName("creator").setDescription("TikTok username").setRequired(true))
      .addChannelOption((opt) =>
        opt.setName("channel").setDescription("Discord channel").addChannelTypes(ChannelType.GuildText).setRequired(true),
      ),
  )
  .addSubcommand((sub) => sub.setName("list").setDescription("List this server's relays"))
  .addSubcommand((sub) =>
    sub
      .setName("status")
      .setDescription("Check connection status")
      .addStringOption((opt) => opt.setName("creator").setDescription("TikTok username (optional)")),
  )
  .addSubcommand((sub) =>
    sub
      .setName("watch")
      .setDescription("Get a LIVE stream viewer link via DM")
      .addStringOption((opt) =>
        opt.setName("creator").setDescription("TikTok username").setRequired(true),
      ),
  );

export async function handleTiktokCommand(interaction, { sourceManager, config }) {
  const action = interaction.options.getSubcommand();

  if (action === "list") {
    const relays = getDb()
      .prepare(
        `SELECT rt.*, c.username FROM relay_targets rt
         JOIN creators c ON c.id = rt.creator_id
         WHERE rt.guild_id = ?`,
      )
      .all(interaction.guildId);

    if (relays.length === 0) {
      await interaction.reply({ content: "No TikTok LIVE relays configured for this server.", ephemeral: true });
      return;
    }

    const lines = relays.map((r) => {
      const status = sourceManager.status(r.username);
      const statusText = status.status === "connected"
        ? `connected (room ${status.roomId})`
        : status.status;
      return `- **@${r.username}** -> <#${r.channel_id}> — ${statusText}`;
    });

    await interaction.reply({ content: lines.join("\n"), ephemeral: true });
    return;
  }

  if (action === "status") {
    const creatorOpt = interaction.options.getString("creator");
    if (creatorOpt) {
      const username = normalizeUsername(creatorOpt);
      const status = sourceManager.status(username);
      await interaction.reply({ content: `**@${username}**: ${status.status}${status.roomId ? ` (room ${status.roomId})` : ""}`, ephemeral: true });
    } else {
      const sources = sourceManager.getAll();
      if (sources.length === 0) {
        await interaction.reply({ content: "No creators are being monitored.", ephemeral: true });
        return;
      }
      const lines = sources.map((s) => `- **@${s.username}**: ${s.status}${s.roomId ? ` (room ${s.roomId})` : ""}`);
      await interaction.reply({ content: lines.join("\n"), ephemeral: true });
    }
    return;
  }

  if (action === "watch") {
    const creatorOpt = interaction.options.getString("creator", true);
    const watchUsername = normalizeUsername(creatorOpt);
    const streamUrl = `${config.overlay.publicUrl}/stream/${encodeURIComponent(watchUsername)}`;
    const tiktokUrl = `https://www.tiktok.com/@${encodeURIComponent(watchUsername)}/live`;

    const embed = new EmbedBuilder()
      .setColor(0xfe2c55)
      .setTitle(`Watch @${watchUsername} LIVE`)
      .setDescription(
        "Click the button below to open the stream viewer. Use the **⧉** button in the viewer for Picture-in-Picture mode (docks to your desktop corner).\n\n" +
        "**Tip:** Click the video to unmute.",
      )
      .setFooter({ text: "TikTok LIVE Toolkit" })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel("Open Stream Viewer")
        .setStyle(ButtonStyle.Link)
        .setURL(streamUrl)
        .setEmoji("📺"),
      new ButtonBuilder()
        .setLabel("Open on TikTok")
        .setStyle(ButtonStyle.Link)
        .setURL(tiktokUrl),
    );

    try {
      await interaction.user.send({ embeds: [embed], components: [row] });
      await interaction.reply({
        content: `Sent you a DM with the stream viewer link for **@${watchUsername}**.`,
        ephemeral: true,
      });
    } catch {
      await interaction.reply({
        embeds: [embed],
        components: [row],
        ephemeral: true,
      });
    }
    return;
  }

  // add/remove require Manage Guild permission
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: "You need **Manage Server** permission to add or remove relays.", ephemeral: true });
    return;
  }

  const username = normalizeUsername(interaction.options.getString("creator", true));
  const channel = interaction.options.getChannel("channel", true);

  if (!/^[a-z0-9._-]{2,64}$/i.test(username)) {
    await interaction.reply({ content: "Invalid TikTok username or URL.", ephemeral: true });
    return;
  }

  if (action === "add") {
    const permissions = channel.permissionsFor(interaction.client.user);
    if (!permissions?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) {
      await interaction.reply({
        content: "I need View Channel, Send Messages, and Embed Links permissions in that channel.",
        ephemeral: true,
      });
      return;
    }

    const creator = creatorsRepo.upsert({ username });
    try {
      getDb()
        .prepare("INSERT INTO relay_targets (creator_id, guild_id, channel_id, created_by) VALUES (?, ?, ?, ?)")
        .run(creator.id, interaction.guildId, channel.id, interaction.user.id);
    } catch (err) {
      if (err.message?.includes("UNIQUE")) {
        await interaction.reply({ content: "That relay already exists.", ephemeral: true });
        return;
      }
      throw err;
    }

    sourceManager.addCreator(creator.username, creator.id);
    await interaction.reply({
      content: `Relaying **@${username}** into ${channel}. I'll start forwarding events when they go LIVE.`,
      ephemeral: true,
    });
    return;
  }

  if (action === "remove") {
    const creator = creatorsRepo.findByUsername(username);
    if (!creator) {
      await interaction.reply({ content: "No matching relay found.", ephemeral: true });
      return;
    }

    const changes = getDb()
      .prepare("DELETE FROM relay_targets WHERE creator_id = ? AND guild_id = ? AND channel_id = ?")
      .run(creator.id, interaction.guildId, channel.id).changes;

    if (!changes) {
      await interaction.reply({ content: "No matching relay found.", ephemeral: true });
      return;
    }

    const remaining = getDb()
      .prepare("SELECT COUNT(*) as c FROM relay_targets WHERE creator_id = ?")
      .get(creator.id);
    if (remaining.c === 0) {
      sourceManager.removeCreator(creator.username);
    }

    await interaction.reply({
      content: `Removed the **@${username}** relay from ${channel}.`,
      ephemeral: true,
    });
  }
}
