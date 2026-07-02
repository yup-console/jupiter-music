const {
    ContainerBuilder,
    TextDisplayBuilder,
    MessageFlags
} = require("discord.js");

module.exports = {
  voteOnly: true,
    name: 'loop',
    category: 'Music',
    aliases: ['repeat'],
    description: 'Toggle music loop or cycle through modes',
    args: false,
    usage: 'loop [track|queue|off]',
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
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song/s currently playing within this guild.`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        const container = new ContainerBuilder();

        // Agar user ne koi argument nahi diya, toh toggle logic chalega
        if (!args[0]) {
            const currentMode = player.loop || 'none';

            if (currentMode === 'none') {
                await player.setLoop('track');
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Loop mode set to: **Track**`)
                );
            } else if (currentMode === 'track') {
                await player.setLoop('queue');
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Loop mode set to: **Queue**`)
                );
            } else {
                await player.setLoop('none');
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Loop mode: **Disabled**`)
                );
            }

            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        // Agar user specific argument deta hai
        if (['q', 'queue', 'all'].includes(args[0].toLowerCase())) {
            await player.setLoop('queue');
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Loop mode set to: **Queue**`)
            );
        } else if (['track', 't', 'song', 'current'].includes(args[0].toLowerCase())) {
            await player.setLoop('track');
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Loop mode set to: **Track**`)
            );
        } else if (['off', 'c', 'clear', 'reset', 'none'].includes(args[0].toLowerCase())) {
            await player.setLoop('none');
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Loop mode: **Disabled**`)
            );
        } else {
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`## <:kross:1490047587401728182> Invalid loop mode!`),
                new TextDisplayBuilder().setContent(`**Available modes:**`),
                new TextDisplayBuilder().setContent(`• \`track\` - Loop current song`),
                new TextDisplayBuilder().setContent(`• \`queue\` - Loop entire queue`),
                new TextDisplayBuilder().setContent(`• \`off\` - Disable loop`)
            );
        }

        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
};