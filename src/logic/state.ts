export type LiveKey = `${string}:${string}`; // `${guildId}:${userId}`

export interface LiveEntry {
  guildId: string;
  userId: string;
  channelId: string;
  inVoice: boolean;
  lastActiveAt: number; // epoch seconds
}

export const live = new Map<LiveKey, LiveEntry>();

export function keyOf(guildId: string, userId: string): LiveKey {
  return `${guildId}:${userId}`;
}

export function ensureEntry(
  guildId: string,
  userId: string,
  defaults?: Partial<Pick<LiveEntry, "channelId" | "inVoice" | "lastActiveAt">>
): LiveEntry {
  const k = keyOf(guildId, userId);
  const existing = live.get(k);
  if (existing) return existing;
  const entry: LiveEntry = {
    guildId,
    userId,
    channelId: defaults?.channelId ?? "",
    inVoice: defaults?.inVoice ?? false,
    lastActiveAt: defaults?.lastActiveAt ?? Math.floor(Date.now() / 1000),
  };
  live.set(k, entry);
  return entry;
}

export function setActiveNow(guildId: string, userId: string): void {
  const entry = ensureEntry(guildId, userId);
  entry.lastActiveAt = Math.floor(Date.now() / 1000);
}

export function setVoiceState(
  guildId: string,
  userId: string,
  inVoice: boolean,
  channelId: string
): LiveEntry {
  const entry = ensureEntry(guildId, userId);
  entry.inVoice = inVoice;
  entry.channelId = channelId;
  // When they join voice, if they didn't have recent activity, initialize to now
  if (inVoice && entry.lastActiveAt < Math.floor(Date.now() / 1000) - 300) {
    entry.lastActiveAt = Math.floor(Date.now() / 1000);
  }
  return entry;
}

export let lastTickEpoch = Math.floor(Date.now() / 1000);
