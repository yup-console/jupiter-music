const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
  name: 'shuffle',
  aliases: ['sh'],
  category: 'Music',
  description: 'Shuffles The queue!',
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

    if (player.queue.length < 3) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> There must be at least 3 songs in the queue to shuffle.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    player.queue.shuffle();

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> The queue has been **shuffled**!`)
    );

    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
  },
};