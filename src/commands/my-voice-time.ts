import type { ChatInputCommandInteraction, Guild } from "discord.js";

import { SlashCommandBuilder } from "discord.js";
import { readUserTotal } from "../db.js";

export const data = new SlashCommandBuilder()
  .setName("my-voice-time")
  .setDescription("Show your cumulative voice time in this guild")
  .setDMPermission(false);

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.inGuild())
    return interaction.reply({ content: "Guild only", ephemeral: true });
  const total = await readUserTotal(interaction.guildId!, interaction.user.id);
  const name = await displayName(interaction.guild!, interaction.user.id);
  await interaction.reply({
    content: `${name}: ${formatHMS(total)}`,
    ephemeral: true,
  });
}

export async function displayName(
  guild: Guild,
  userId: string
): Promise<string> {
  try {
    const member = await guild.members.fetch(userId);
    return member.displayName ?? `<@${userId}>`;
  } catch {
    return `<@${userId}>`;
  }
}

export function formatHMS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const parts = [] as string[];
  if (hours) parts.push(`${hours}h`);
  if (minutes || hours) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  return parts.join(" ");
}
