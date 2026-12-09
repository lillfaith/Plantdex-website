/**
 * THE COMMUNITY INVITE DESTINATION.
 *
 * One variable, `NEXT_PUBLIC_DISCORD_INVITE_URL`, validated to a Discord invite on one of two exact
 * forms (https://discord.gg/<code> or https://discord.com/invite/<code>). Unset or anything else means
 * the invite renders NOTHING: no fallback, no guess. Same shape as `support.ts` for the same reason.
 */

const CODE = /^[A-Za-z0-9-]{2,64}$/;

export function parseDiscordInvite(raw: string | undefined | null): string | null {
  const value = raw?.trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  if (url.search || url.hash) return null;
  const host = url.hostname.toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean);
  if (host === 'discord.gg' && parts.length === 1 && CODE.test(parts[0]!)) {
    return `https://discord.gg/${parts[0]}`;
  }
  if (host === 'discord.com' && parts.length === 2 && parts[0] === 'invite' && CODE.test(parts[1]!)) {
    return `https://discord.com/invite/${parts[1]}`;
  }
  return null;
}

export function discordInviteUrl(): string | null {
  return parseDiscordInvite(process.env.NEXT_PUBLIC_DISCORD_INVITE_URL);
}
