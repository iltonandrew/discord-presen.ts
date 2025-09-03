import "dotenv/config";

import { REST, Routes } from "discord.js";

import { data as leaderboardCmd } from "./commands/voice-time-ranking.js";
import { data as myVoiceCmd } from "./commands/my-voice-time.js";

const token = process.env.DISCORD_TOKEN!;
const clientId = process.env.CLIENT_ID!;
const devGuildId = process.env.DEV_GUILD_ID!;

const rest = new REST({ version: "10" }).setToken(token);

const body = [myVoiceCmd, leaderboardCmd].map((c) => c.toJSON());

async function main() {
  const mode = process.argv.includes("--global") ? "global" : "guild";
  if (mode === "guild") {
    if (!devGuildId)
      throw new Error("DEV_GUILD_ID is required for guild registration");
    const data = await rest.put(
      Routes.applicationGuildCommands(clientId, devGuildId),
      { body }
    );
    console.log(
      "Registered guild commands to",
      devGuildId,
      (data as any[]).length,
      "commands"
    );
  } else {
    const data = await rest.put(Routes.applicationCommands(clientId), { body });
    console.log(
      "Registered global commands",
      (data as any[]).length,
      "commands"
    );
  }
}

main().catch((err) => {
  console.error("Failed to register commands", err);
  process.exitCode = 1;
});
