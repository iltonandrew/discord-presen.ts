import type {
  Client,
  Interaction,
  Message,
  MessageReaction,
  MessageReactionEventDetails,
  PartialMessage,
  PartialMessageReaction,
  PartialUser,
  Typing,
  User,
} from "discord.js";

import { setActiveNow } from "./state.js";

function guildAndUserFromMessage(
  msg: Message | PartialMessage
): { guildId: string; userId: string } | null {
  const guildId = msg.guildId ?? msg.guild?.id;
  const authorId = (msg.author ?? msg.member?.user)?.id;
  if (!guildId || !authorId) return null;
  return { guildId, userId: authorId };
}

export function registerActivityEvents(client: Client): void {
  client.on("messageCreate", (msg: Message | PartialMessage) => {
    const ids = guildAndUserFromMessage(msg);
    if (!ids) return;
    setActiveNow(ids.guildId, ids.userId);
  });

  client.on("interactionCreate", (interaction: Interaction) => {
    if (!interaction.inGuild()) return;
    setActiveNow(interaction.guildId, interaction.user.id);
  });

  client.on(
    "messageReactionAdd",
    (
      reaction: MessageReaction | PartialMessageReaction,
      user: User | PartialUser,
      _details: MessageReactionEventDetails
    ) => {
      const guildId = reaction.message.guildId ?? reaction.message.guild?.id;
      if (!guildId || !user?.id) return;
      setActiveNow(guildId, user.id);
    }
  );

  client.on("typingStart", (typing: Typing) => {
    const guildId = typing.guild?.id;
    const userId = typing.user?.id;
    if (!guildId || !userId) return;
    setActiveNow(guildId, userId);
  });
}
