const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
  name: 'skip',
  aliases: ['s'],
  category: 'Music',
  description: 'To skip the current playing song.',
  args: false,
  usage: '',
  userPrams: [],
  cooldown: 5,
  botPrams: ['EmbedLinks'],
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

    if (!player.queue.current) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song is currently playing in this guild.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    if (player.shoukaku.paused) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> The song is currently paused. Please unpause to skip.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    // ❌ Removed the 20 character limit and "....."
    // ✅ Now showing full title directly
    const title = player.queue.current.title;

    if (!args[0]) {
      await player.skip();
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Skipped the song: **${title}**`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    if (isNaN(args[0])) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Please provide a valid number of songs to skip.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    if (args[0] > player.queue.length) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> The number of songs to skip exceeds the queue length.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    player.queue.remove(0, parseInt(args[0]));
    player.skip();

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Skipped **${args[0]}** song(s) from the queue.`)
    );

    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
  },
};