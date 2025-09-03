import type { Client, VoiceState } from "discord.js";

import { setVoiceState } from "./state.js";

export function registerVoiceEvents(client: Client): void {
  client.on(
    "voiceStateUpdate",
    (oldState: VoiceState, newState: VoiceState) => {
      const guildId = newState.guild.id;
      const userId = newState.id; // user id
      const oldChannelId = oldState.channelId;
      const newChannelId = newState.channelId;

      if (!oldChannelId && newChannelId) {
        // Join
        setVoiceState(guildId, userId, true, newChannelId);
        return;
      }
      if (oldChannelId && newChannelId && oldChannelId !== newChannelId) {
        // Move
        setVoiceState(guildId, userId, true, newChannelId);
        return;
      }
      if (oldChannelId && !newChannelId) {
        // Leave
        setVoiceState(guildId, userId, false, oldChannelId);
        return;
      }
    }
  );
}
