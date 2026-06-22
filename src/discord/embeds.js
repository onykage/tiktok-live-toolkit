import { EmbedBuilder } from "discord.js";
import { sanitizeDiscordText } from "../util/sanitize.js";
import { formatUsd, diamondsToUsd } from "../util/gift-calculator.js";

const COLORS = {
  chat: 0x5865f2,
  gift: 0xffd700,
  bigGift: 0xff4500,
  follow: 0x2ecc71,
  like: 0xff69b4,
  share: 0x3498db,
  subscribe: 0x9b59b6,
  superFan: 0xe91e63,
  question: 0xf39c12,
  envelope: 0xe74c3c,
  battle: 0xff6b35,
  streamStart: 0x00d4aa,
  streamEnd: 0x95a5a6,
  member: 0x1abc9c,
  info: 0x5865f2,
};

export function chatEmbed(data, source) {
  return new EmbedBuilder()
    .setColor(COLORS.chat)
    .setAuthor({
      name: sanitizeDiscordText(data.displayName),
      iconURL: data.avatarUrl || undefined,
    })
    .setDescription(sanitizeDiscordText(data.comment))
    .setFooter({ text: `@${source} on TikTok LIVE` })
    .setTimestamp();
}

export function giftEmbed(data, source) {
  const isBig = data.totalDiamonds >= 100;
  const usd = diamondsToUsd(data.totalDiamonds);
  const embed = new EmbedBuilder()
    .setColor(isBig ? COLORS.bigGift : COLORS.gift)
    .setAuthor({
      name: sanitizeDiscordText(data.displayName),
      iconURL: data.avatarUrl || undefined,
    })
    .setTitle(isBig ? "Big Gift!" : "Gift Received")
    .addFields(
      { name: "Gift", value: sanitizeDiscordText(data.giftName), inline: true },
      { name: "Count", value: String(data.repeatCount), inline: true },
      { name: "Diamonds", value: `${data.totalDiamonds} (${formatUsd(usd)})`, inline: true },
    )
    .setFooter({ text: `@${source} on TikTok LIVE` })
    .setTimestamp();

  if (data.giftImageUrl) embed.setThumbnail(data.giftImageUrl);
  return embed;
}

export function followEmbed(data, source) {
  return new EmbedBuilder()
    .setColor(COLORS.follow)
    .setAuthor({
      name: sanitizeDiscordText(data.displayName),
      iconURL: data.avatarUrl || undefined,
    })
    .setTitle("New Follower!")
    .setDescription(`**${sanitizeDiscordText(data.displayName)}** followed the stream`)
    .setFooter({ text: `@${source} on TikTok LIVE` })
    .setTimestamp();
}

export function likeEmbed(data, source) {
  return new EmbedBuilder()
    .setColor(COLORS.like)
    .setAuthor({
      name: sanitizeDiscordText(data.displayName),
      iconURL: data.avatarUrl || undefined,
    })
    .setDescription(`Sent **${data.likeCount}** likes (total: ${data.totalLikes})`)
    .setFooter({ text: `@${source} on TikTok LIVE` })
    .setTimestamp();
}

export function shareEmbed(data, source) {
  return new EmbedBuilder()
    .setColor(COLORS.share)
    .setAuthor({
      name: sanitizeDiscordText(data.displayName),
      iconURL: data.avatarUrl || undefined,
    })
    .setTitle("Stream Shared!")
    .setDescription(`**${sanitizeDiscordText(data.displayName)}** shared the stream`)
    .setFooter({ text: `@${source} on TikTok LIVE` })
    .setTimestamp();
}

export function subscribeEmbed(data, source) {
  return new EmbedBuilder()
    .setColor(COLORS.subscribe)
    .setAuthor({
      name: sanitizeDiscordText(data.displayName),
      iconURL: data.avatarUrl || undefined,
    })
    .setTitle("New Subscriber!")
    .setDescription(
      data.subMonth
        ? `Subscribed for **${data.subMonth}** month(s)`
        : `**${sanitizeDiscordText(data.displayName)}** subscribed`,
    )
    .setFooter({ text: `@${source} on TikTok LIVE` })
    .setTimestamp();
}

export function questionEmbed(data, source) {
  return new EmbedBuilder()
    .setColor(COLORS.question)
    .setAuthor({
      name: sanitizeDiscordText(data.displayName),
      iconURL: data.avatarUrl || undefined,
    })
    .setTitle("Question")
    .setDescription(sanitizeDiscordText(data.question))
    .setFooter({ text: `@${source} on TikTok LIVE` })
    .setTimestamp();
}

export function envelopeEmbed(data, source) {
  return new EmbedBuilder()
    .setColor(COLORS.envelope)
    .setTitle("Treasure Chest!")
    .setDescription(`**${sanitizeDiscordText(data.senderName)}** sent a treasure chest worth **${data.diamondCount}** diamonds`)
    .setFooter({ text: `@${source} on TikTok LIVE` })
    .setTimestamp();
}

export function memberEmbed(data, source) {
  return new EmbedBuilder()
    .setColor(COLORS.member)
    .setAuthor({
      name: sanitizeDiscordText(data.displayName),
      iconURL: data.avatarUrl || undefined,
    })
    .setDescription(`Joined the stream (${data.viewerCount} viewers)`)
    .setFooter({ text: `@${source} on TikTok LIVE` })
    .setTimestamp();
}

export function streamStartEmbed(data) {
  return new EmbedBuilder()
    .setColor(COLORS.streamStart)
    .setTitle("Stream Started!")
    .setDescription(`**@${data.username}** is now LIVE on TikTok`)
    .addFields({ name: "Room ID", value: data.roomId ?? "Unknown", inline: true })
    .setURL(`https://www.tiktok.com/@${encodeURIComponent(data.username)}/live`)
    .setTimestamp();
}

export function streamEndEmbed(data) {
  return new EmbedBuilder()
    .setColor(COLORS.streamEnd)
    .setTitle("Stream Ended")
    .setDescription(`**@${data.username}**'s LIVE has ended`)
    .setTimestamp();
}

export function battleEmbed(data, source) {
  return new EmbedBuilder()
    .setColor(COLORS.battle)
    .setTitle("Battle Started!")
    .setDescription(`A battle has started on **@${source}**'s stream`)
    .setFooter({ text: `@${source} on TikTok LIVE` })
    .setTimestamp();
}

export const EMBED_BUILDERS = {
  "tiktok:chat": chatEmbed,
  "tiktok:gift": giftEmbed,
  "tiktok:follow": followEmbed,
  "tiktok:like": likeEmbed,
  "tiktok:share": shareEmbed,
  "tiktok:subscribe": subscribeEmbed,
  "tiktok:question": questionEmbed,
  "tiktok:envelope": envelopeEmbed,
  "tiktok:member": memberEmbed,
  "tiktok:battle_start": battleEmbed,
};
