export function sanitizeDiscordText(value) {
  return String(value)
    .replaceAll("@everyone", "@​everyone")
    .replaceAll("@here", "@​here")
    .replace(/<@([!&]?\d+)>/g, "<@​$1>")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeUsername(value) {
  const trimmed = value.trim();
  const match = trimmed.match(/tiktok\.com\/@([^/?#]+)/i);
  return (match?.[1] ?? trimmed.replace(/^@/, "")).toLowerCase();
}

export function displayName(data) {
  return sanitizeDiscordText(
    data?.user?.nickname ||
      data?.user?.uniqueId ||
      data?.nickname ||
      data?.uniqueId ||
      "TikTok user",
  );
}
