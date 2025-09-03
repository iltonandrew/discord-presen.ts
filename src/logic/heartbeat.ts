import { LiveEntry, lastTickEpoch, live } from "./state.js";
import { auditTick, upsertVoiceDelta } from "../db.js";

export interface HeartbeatOptions {
  intervalMs?: number;
  activeWindowSeconds?: number; // default 120
  auditSampling?: boolean;
}

let timer: NodeJS.Timeout | null = null;
let lastTick = lastTickEpoch;

export function startHeartbeat(options: HeartbeatOptions = {}): void {
  const intervalMs = options.intervalMs ?? 15_000;
  const activeWindow = options.activeWindowSeconds ?? 120;
  const audit = options.auditSampling ?? false;
  if (timer) clearInterval(timer);
  timer = setInterval(async () => {
    const now = Math.floor(Date.now() / 1000);
    const delta = now - lastTick;
    lastTick = now;
    const actions: Promise<any>[] = [];
    for (const entry of live.values()) {
      if (!entry.inVoice) continue;
      if (entry.lastActiveAt < now - activeWindow) continue;
      actions.push(handleEntryTick(entry, delta, now, audit));
    }
    if (actions.length) await Promise.allSettled(actions);
  }, intervalMs);
}

async function handleEntryTick(
  entry: LiveEntry,
  delta: number,
  now: number,
  audit: boolean
): Promise<void> {
  await upsertVoiceDelta(entry.guildId, entry.userId, delta, now);
  if (audit) {
    await auditTick(entry.guildId, entry.userId, entry.channelId, now);
  }
}
