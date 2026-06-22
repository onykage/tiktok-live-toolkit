import { EVENT_TYPES } from "./event-bus.js";

function extractUser(data) {
  const user = data?.user ?? data;
  return {
    userId: String(user?.userId ?? user?.id ?? ""),
    username: user?.uniqueId ?? user?.displayId ?? "",
    displayName: user?.nickname ?? user?.uniqueId ?? "Unknown",
    avatarUrl: user?.profilePictureUrl ?? user?.avatarThumb?.urlList?.[0] ?? "",
    verified: Boolean(user?.verified),
    fansClub: user?.fansClub ?? null,
  };
}

function extractBadges(data) {
  const user = data?.user ?? data;
  const badges = [];
  if (user?.verified) badges.push("verified");
  if (user?.fansClub?.data?.level) badges.push(`fan_level_${user.fansClub.data.level}`);
  if (user?.topGifterNo) badges.push(`top_gifter_${user.topGifterNo}`);
  return badges;
}

export function normalizeChat(raw) {
  const user = extractUser(raw);
  return {
    ...user,
    comment: raw.comment ?? raw.content ?? "",
    emotes: raw.emotes ?? [],
    badges: extractBadges(raw),
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeGift(raw) {
  const user = extractUser(raw);
  return {
    ...user,
    giftId: raw.giftId ?? raw.gift?.gift_id ?? 0,
    giftName: raw.extendedGiftInfo?.name ?? raw.giftName ?? raw.gift?.describe ?? "Gift",
    repeatCount: raw.repeatCount ?? 1,
    diamondCount: raw.extendedGiftInfo?.diamond_count ?? raw.diamondCount ?? raw.gift?.diamond_count ?? 0,
    totalDiamonds: (raw.extendedGiftInfo?.diamond_count ?? raw.diamondCount ?? 0) * (raw.repeatCount ?? 1),
    isStreak: raw.repeatEnd !== true && raw.repeatEnd !== 1,
    streakEnd: raw.repeatEnd === true || raw.repeatEnd === 1,
    giftType: raw.gift?.type ?? raw.giftType ?? 0,
    giftImageUrl: raw.extendedGiftInfo?.image?.url_list?.[0] ?? raw.gift?.image?.url_list?.[0] ?? "",
    toUser: raw.toUser ? extractUser({ user: raw.toUser }) : null,
    badges: extractBadges(raw),
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeFollow(raw) {
  const user = extractUser(raw);
  return {
    ...user,
    followCount: raw.followCount ?? 0,
    badges: extractBadges(raw),
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeLike(raw) {
  const user = extractUser(raw);
  return {
    ...user,
    likeCount: raw.likeCount ?? raw.count ?? 1,
    totalLikes: raw.totalLikeCount ?? raw.total ?? 0,
    badges: extractBadges(raw),
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeShare(raw) {
  const user = extractUser(raw);
  return {
    ...user,
    shareTarget: raw.shareTarget ?? "",
    badges: extractBadges(raw),
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeMember(raw) {
  const user = extractUser(raw);
  return {
    ...user,
    actionType: raw.actionId ?? raw.action ?? 1,
    viewerCount: raw.memberCount ?? raw.currentCount ?? 0,
    badges: extractBadges(raw),
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeSubscribe(raw) {
  const user = extractUser(raw);
  return {
    ...user,
    subMonth: raw.subMonth ?? raw.displayDuration ?? 0,
    badges: extractBadges(raw),
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeSuperFan(raw) {
  return {
    content: raw.content?.defaultPattern ?? raw.commonBarrageContent?.defaultPattern ?? "",
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeQuestion(raw) {
  const details = raw.questionDetails ?? raw.details ?? raw;
  const user = extractUser(details);
  return {
    ...user,
    question: details.questionText ?? details.text ?? "",
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeEmote(raw) {
  const user = extractUser(raw);
  return {
    ...user,
    emoteId: raw.emoteList?.[0]?.emoteId ?? "",
    emotes: raw.emoteList ?? [],
    badges: extractBadges(raw),
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeEnvelope(raw) {
  const info = raw.envelopeInfo ?? raw;
  return {
    envelopeId: String(info.envelopeId ?? ""),
    diamondCount: info.diamondCount ?? 0,
    peopleCount: info.peopleCount ?? 0,
    senderName: info.sendUserName ?? "",
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeBattleStart(raw) {
  return {
    battleId: String(raw.battleId ?? ""),
    participants: raw.battleUsers ?? [],
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeBattleUpdate(raw) {
  return {
    battleId: String(raw.battleId ?? ""),
    groups: raw.battleGroups ?? raw.battleItems ?? [],
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeRoomStats(raw) {
  return {
    viewerCount: raw.viewerCount ?? 0,
    topGifters: (raw.ranksList ?? raw.topViewers ?? []).map((r) => ({
      userId: String(r.user?.userId ?? ""),
      username: r.user?.uniqueId ?? "",
      displayName: r.user?.nickname ?? "",
      coinCount: r.coinCount ?? r.score ?? 0,
    })),
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeGoalUpdate(raw) {
  return {
    description: raw.goal?.description ?? "",
    contributor: raw.contributorDisplayId ?? raw.contributor ?? "",
    contributeCount: raw.contributeCount ?? 0,
    targetCount: raw.goal?.targetCount ?? 0,
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizePoll(raw) {
  const info = raw.pollBasicInfo ?? raw;
  return {
    title: info.title ?? "",
    timeRemain: raw.timeRemain ?? 0,
    options: info.options ?? [],
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeShopPurchase(raw) {
  return {
    title: raw.shopData?.title ?? "",
    priceString: raw.shopData?.priceString ?? "",
    shopName: raw.shopData?.shopName ?? "",
    shopUrl: raw.shopData?.shopUrl ?? "",
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeRankUpdate(raw) {
  const updates = raw.updatesList ?? raw.updates ?? [];
  return {
    updates: updates.map((u) => ({
      rankType: u.rankType ?? 0,
      rank: u.ownerRank ?? u.rank ?? 0,
    })),
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizePin(raw) {
  return {
    operator: raw.operator ? extractUser({ user: raw.operator }) : null,
    pinnedMessage: raw.chatMessage ?? raw.giftMessage ?? raw.socialMessage ?? null,
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export function normalizeStreamEnd(raw) {
  return {
    action: raw.action ?? 0,
    reason: raw.action === 3 ? "suspended" : "ended",
  };
}

export function normalizeBarrage(raw) {
  return {
    content: raw.content?.defaultPattern ?? "",
    msgId: String(raw.msgId ?? raw.messageId ?? ""),
  };
}

export const NORMALIZERS = {
  [EVENT_TYPES.CHAT]: normalizeChat,
  [EVENT_TYPES.GIFT]: normalizeGift,
  [EVENT_TYPES.FOLLOW]: normalizeFollow,
  [EVENT_TYPES.LIKE]: normalizeLike,
  [EVENT_TYPES.SHARE]: normalizeShare,
  [EVENT_TYPES.MEMBER]: normalizeMember,
  [EVENT_TYPES.SUBSCRIBE]: normalizeSubscribe,
  [EVENT_TYPES.SUPER_FAN]: normalizeSuperFan,
  [EVENT_TYPES.QUESTION]: normalizeQuestion,
  [EVENT_TYPES.EMOTE]: normalizeEmote,
  [EVENT_TYPES.ENVELOPE]: normalizeEnvelope,
  [EVENT_TYPES.BATTLE_START]: normalizeBattleStart,
  [EVENT_TYPES.BATTLE_UPDATE]: normalizeBattleUpdate,
  [EVENT_TYPES.ROOM_STATS]: normalizeRoomStats,
  [EVENT_TYPES.GOAL_UPDATE]: normalizeGoalUpdate,
  [EVENT_TYPES.POLL]: normalizePoll,
  [EVENT_TYPES.SHOP_PURCHASE]: normalizeShopPurchase,
  [EVENT_TYPES.RANK_UPDATE]: normalizeRankUpdate,
  [EVENT_TYPES.PIN]: normalizePin,
  [EVENT_TYPES.STREAM_END]: normalizeStreamEnd,
  [EVENT_TYPES.BARRAGE]: normalizeBarrage,
};
