## Discord Voice Presence Tracker (Node.js + TypeScript)

Tracks cumulative voice time per user across multiple guilds, counting only time when the user is in a voice channel and has been active in the last 120 seconds (message, interaction, reaction, or typing). Exposes two slash commands:

- **/my-voice-time**: Shows your cumulative voice time in the current guild.
- **/voice-time-ranking**: Shows the top N members ranked by total voice time.

### Features
- **Active window rule**: Only counts time if the member was active in the last 120s.
- **Heartbeat batching**: Aggregates every 15s and UPSERTs totals to Turso (libSQL).
- **Multi-guild**: Works across all guilds the bot is in.
- **No message content**: Uses metadata only; no privileged Message Content intent.

### Tech Stack
- Node.js (LTS, 18+)
- TypeScript
- discord.js v14
- Turso via `@libsql/client`
- pnpm

### Prerequisites
- Node.js 18+ and pnpm
- A Discord application with a bot token
- Turso database (URL + auth token)

### Environment
Create a `.env` from `.env.example` and set values:

```bash
cp .env.example .env
# Then edit .env and fill:
# DISCORD_TOKEN=...
# CLIENT_ID=...
# DEV_GUILD_ID=...
# TURSO_DATABASE_URL=libsql://<your-db>.turso.io
# TURSO_AUTH_TOKEN=<token>
```

### Install
```bash
pnpm install
```

### Register Slash Commands
- Guild (fast during dev):
```bash
pnpm register:dev
```
- Global (prod, may take time to propagate):
```bash
pnpm register:global
```

### Run (Development)
```bash
pnpm dev
```

### Run (Production)
```bash
pnpm build
pnpm start
```

### Required Discord Intents & Partials
- Intents: `Guilds`, `GuildVoiceStates`, `GuildMessages`, `GuildMessageReactions` (optional), `GuildMessageTyping` (optional)
- Partials: `Channel`, `Message`, `Reaction`, `GuildMember`, `User`

### Data Model (libSQL)
Tables are created at boot:
- `user_voice_totals(guild_id, user_id, total_seconds, updated_at)`
- `voice_session_events(id, guild_id, user_id, channel_id, event, at)` (optional auditing)

### Commands
- **/my-voice-time** → Ephemeral reply `DisplayName: 12h 34m 56s`
- **/voice-time-ranking [limit]** → Ephemeral leaderboard list

### Scripts
- `pnpm dev` — Start in watch mode
- `pnpm build` — Type-check and compile to `dist/`
- `pnpm start` — Run compiled app
- `pnpm register:dev` — Register commands to `DEV_GUILD_ID`
- `pnpm register:global` — Register global commands

### Notes
- The bot never reads audio; presence is inferred from voice state + recent activity.
- If the bot restarts, at most one 15s tick of time may be lost.

### License
No license specified. Consider adding one if you plan to open source.


