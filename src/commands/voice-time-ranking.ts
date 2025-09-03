import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
  type Guild,
} from "discord.js";
import { readLeaderboard } from "../db.js";
import { formatHMS, displayName } from "./my-voice-time.js";

export const data = new SlashCommandBuilder()
  .setName("voice-time-ranking")
  .setDescription("Show the guild voice-time leaderboard")
  .addIntegerOption((o) =>
    o
      .setName("limit")
      .setDescription("How many rows (default 10, max 50)")
      .setMinValue(1)
      .setMaxValue(50)
  )
  .setDMPermission(false);

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.inGuild())
    return interaction.reply({ content: "Guild only", ephemeral: true });
  const limit = interaction.options.getInteger("limit") ?? 10;
  const rows = await readLeaderboard(interaction.guildId!, limit);
  const labels = await Promise.allSettled(
    rows.map(
      async (r) =>
        `${await displayName(interaction.guild!, r.user_id)} — ${formatHMS(
          r.total_seconds
        )}`
    )
  );
  const lines = labels.map(
    (res, i) =>
      `${i + 1}) ${res.status === "fulfilled" ? res.value : "<unknown>"}`
  );
  const content = lines.length ? lines.join("\n") : "No data yet.";
  await interaction.reply({ content, ephemeral: true });
}
