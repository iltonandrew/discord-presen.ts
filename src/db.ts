import { createClient, type Client } from "@libsql/client";
import dotenv from "dotenv";

dotenv.config();

let cachedClient: Client | null = null;

export function db(): Client {
  if (cachedClient) return cachedClient;
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url) throw new Error("Missing TURSO_DATABASE_URL");
  if (!authToken) throw new Error("Missing TURSO_AUTH_TOKEN");
  cachedClient = createClient({ url, authToken });
  return cachedClient;
}

export async function ensureSchema(): Promise<void> {
  const client = db();
  const now = Math.floor(Date.now() / 1000);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS user_voice_totals (
      guild_id      TEXT NOT NULL,
      user_id       TEXT NOT NULL,
      total_seconds INTEGER NOT NULL DEFAULT 0,
      updated_at    INTEGER NOT NULL,
      PRIMARY KEY (guild_id, user_id)
    );
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS voice_session_events (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id   TEXT NOT NULL,
      user_id    TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      event      TEXT NOT NULL,
      at         INTEGER NOT NULL
    );
  `);

  // Touch to ensure DB is reachable
  await client.execute({
    sql: `INSERT INTO user_voice_totals (guild_id, user_id, total_seconds, updated_at)
          VALUES (?1, ?2, 0, ?3)
          ON CONFLICT(guild_id, user_id) DO NOTHING;`,
    args: ["__bootstrap__", "__bootstrap__", now],
  });
}

export async function upsertVoiceDelta(
  guildId: string,
  userId: string,
  deltaSeconds: number,
  nowEpoch: number
): Promise<void> {
  const client = db();
  if (deltaSeconds <= 0) return;
  await client.execute({
    sql: `INSERT INTO user_voice_totals (guild_id, user_id, total_seconds, updated_at)
          VALUES (?1, ?2, ?3, ?4)
          ON CONFLICT(guild_id, user_id) DO UPDATE SET
            total_seconds = user_voice_totals.total_seconds + excluded.total_seconds,
            updated_at = excluded.updated_at;`,
    args: [guildId, userId, deltaSeconds, nowEpoch],
  });
}

export async function readUserTotal(
  guildId: string,
  userId: string
): Promise<number> {
  const client = db();
  const res = await client.execute({
    sql: `SELECT COALESCE(total_seconds, 0) as total FROM user_voice_totals WHERE guild_id = ?1 AND user_id = ?2;`,
    args: [guildId, userId],
  });
  const row = res.rows[0] as any;
  return row?.total ? Number(row.total) : 0;
}

export interface LeaderRow {
  user_id: string;
  total_seconds: number;
}

export async function readLeaderboard(
  guildId: string,
  limit: number
): Promise<LeaderRow[]> {
  const client = db();
  const res = await client.execute({
    sql: `SELECT user_id, total_seconds FROM user_voice_totals WHERE guild_id = ?1 ORDER BY total_seconds DESC LIMIT ?2;`,
    args: [guildId, limit],
  });
  return res.rows.map((r: any) => ({
    user_id: String(r.user_id),
    total_seconds: Number(r.total_seconds),
  }));
}

export async function auditTick(
  guildId: string,
  userId: string,
  channelId: string,
  nowEpoch: number
): Promise<void> {
  const client = db();
  await client.execute({
    sql: `INSERT INTO voice_session_events (guild_id, user_id, channel_id, event, at) VALUES (?1, ?2, ?3, 'tick', ?4);`,
    args: [guildId, userId, channelId, nowEpoch],
  });
}
