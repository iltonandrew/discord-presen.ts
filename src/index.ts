import "dotenv/config";
import {
  Client,
  GatewayIntentBits,
  Partials,
  Events,
  Collection,
  type ChatInputCommandInteraction,
} from "discord.js";
import { ensureSchema } from "./db.js";
import { registerActivityEvents } from "./logic/activity.js";
import { registerVoiceEvents } from "./logic/voice.js";
import { startHeartbeat } from "./logic/heartbeat.js";
import * as MyVoice from "./commands/my-voice-time.js";
import * as Leaderboard from "./commands/voice-time-ranking.js";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildMessageTyping,
  ],
  partials: [
    Partials.Channel,
    Partials.Message,
    Partials.Reaction,
    Partials.GuildMember,
    Partials.User,
  ],
});

const commands = new Collection<string, any>();
commands.set(MyVoice.data.name, MyVoice);
commands.set(Leaderboard.data.name, Leaderboard);

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}`);
  await ensureSchema();
  startHeartbeat({
    intervalMs: 15_000,
    activeWindowSeconds: 120,
    auditSampling: false,
  });
});

registerActivityEvents(client);
registerVoiceEvents(client);

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const cmd = commands.get(interaction.commandName);
  if (!cmd)
    return interaction.reply({ content: "Unknown command", ephemeral: true });
  try {
    await cmd.execute(interaction as ChatInputCommandInteraction);
  } catch (err) {
    console.error("Command error", err);
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp({
        content: "Something went wrong.",
        ephemeral: true,
      });
    } else {
      await interaction.reply({
        content: "Something went wrong.",
        ephemeral: true,
      });
    }
  }
});

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error("Missing DISCORD_TOKEN");
  process.exit(1);
}
client.login(token);
