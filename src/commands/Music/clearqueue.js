const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
    name: 'clearqueue',
    aliases: ['clearq', 'cq'],
    category: 'Music',
    description: 'Clear Music Queue',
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
        
        if (!player.queue) {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song/s currently playing within this guild.`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }
        
        if (!player.queue[0]) {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Queue is already empty!`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }
        
        await player.queue.clear();
        
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Queue has been **cleared**!`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
};