const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
  name: "pause",
  category: "Music",
  description: "Pause the currently playing music",
  args: false,
  usage: "",
  userPrams: [],
  cooldown: 5,
  botPrams: ["EmbedLinks"],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
      // Session Lock Check
      const playerForLock = client.manager.players.get(message.guild.id);
      if (playerForLock) {
        const lock = playerForLock.data.get('sessionLock');
        if (lock) {
          if (lock.expiresAt && Date.now() > lock.expiresAt) {
            playerForLock.data.delete('sessionLock');
          } else if (lock.userId !== message.author.id && !message.member.permissions.has('ManageGuild')) {
            const container = new (require('discord.js').ContainerBuilder)();
            container.addTextDisplayComponents(
              new (require('discord.js').TextDisplayBuilder)().setContent(`<:kross:1490047587401728182> The music session is currently locked by <@${lock.userId}>.`)
            );
            return message.reply({ components: [container], flags: require('discord.js').MessageFlags.IsComponentsV2 });
          }
        }
      }

    const player = client.manager.players.get(message.guild.id);

    if (!player || !player.queue.current) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song is currently playing in this guild.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    if (player.shoukaku.paused) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> The player is already paused.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    await player.pause(true);

    const song = player.queue.current;
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Paused **${song.title}**`),
      new TextDisplayBuilder().setContent(`-# Use \`resume\` to resume the music`)
    );

    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
  },
};